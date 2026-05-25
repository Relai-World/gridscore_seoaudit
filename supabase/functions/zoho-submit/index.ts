import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';

const ZOHO_CLIENT_ID = Deno.env.get('ZOHO_CLIENT_ID') || '';
const ZOHO_CLIENT_SECRET = Deno.env.get('ZOHO_CLIENT_SECRET') || '';
const ZOHO_REFRESH_TOKEN = Deno.env.get('ZOHO_REFRESH_TOKEN') || '';
const RECAPTCHA_SECRET_KEY = Deno.env.get('RECAPTCHA_SECRET_KEY') || '';

let cachedAccessToken = Deno.env.get('ZOHO_ACCESS_TOKEN') || '';
let tokenExpiresAt = 0;

async function getAccessToken(): Promise<string> {
  if (cachedAccessToken && Date.now() < tokenExpiresAt) return cachedAccessToken;

  const params = new URLSearchParams({
    refresh_token: ZOHO_REFRESH_TOKEN,
    client_id: ZOHO_CLIENT_ID,
    client_secret: ZOHO_CLIENT_SECRET,
    grant_type: 'refresh_token',
  });

  const res = await fetch('https://accounts.zoho.in/oauth/v2/token', {
    method: 'POST',
    body: params,
  });

  const data = await res.json();
  if (data.access_token) {
    cachedAccessToken = data.access_token;
    tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000 - 60000;
    return cachedAccessToken;
  }

  throw new Error('Failed to refresh Zoho access token: ' + JSON.stringify(data));
}

async function verifyRecaptcha(token: string): Promise<boolean> {
  if (!RECAPTCHA_SECRET_KEY || !token) return true; // Skip if not configured
  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `secret=${RECAPTCHA_SECRET_KEY}&response=${token}`,
    });
    const data = await res.json();
    return data.success;
  } catch {
    return true; // Allow if verification service is down
  }
}

function mapFormDataToZohoLead(formData: Record<string, any>, formType: string): Record<string, any> {
  return {
    First_Name: formData.firstName || formData.name?.split(' ')[0] || '',
    Last_Name: formData.lastName || formData.name?.split(' ').slice(1).join(' ') || formData.name || 'Not Provided',
    Email: formData.email || '',
    Phone: formData.phone || formData.mobile || '',
    Lead_Source: `Website - ${formType}`,
    Description: formData.message || formData.notes || formData.description || '',
    City: formData.city || formData.location || '',
    Company: formData.company || 'Individual',
    // Custom fields
    Budget: formData.budget || '',
    Property_Type: formData.propertyType || '',
    Preferred_Location: formData.preferredLocation || formData.location || '',
  };
}

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const { formData, formType } = await req.json();

    if (!formData || !formType) {
      return errorResponse('Form data and form type are required', 400);
    }

    // Verify reCAPTCHA if token provided
    if (formData.recaptchaToken) {
      const valid = await verifyRecaptcha(formData.recaptchaToken);
      if (!valid) {
        return errorResponse('Security verification failed', 400);
      }
    }

    // Get fresh access token
    const accessToken = await getAccessToken();

    // Map form data to Zoho lead format
    const leadData = mapFormDataToZohoLead(formData, formType);

    // Create lead in Zoho CRM
    const zohoRes = await fetch('https://www.zohoapis.in/crm/v2/Leads', {
      method: 'POST',
      headers: {
        'Authorization': `Zoho-oauthtoken ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ data: [leadData] }),
    });

    const zohoResult = await zohoRes.json();

    return jsonResponse({
      success: true,
      message: 'Form submission processed successfully',
      zohoResponse: zohoResult,
    });
  } catch (err: any) {
    console.error('zoho-submit error:', err);
    return errorResponse(err.message || 'Failed to process form submission');
  }
});
