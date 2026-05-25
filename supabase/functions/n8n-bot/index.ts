import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';

const N8N_WEBHOOK_URL = Deno.env.get('N8N_WEBHOOK_URL') || '';

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const { message, sessionId } = await req.json();

    if (!message || typeof message !== 'string') {
      return errorResponse('Message is required and must be a string', 400);
    }

    if (!N8N_WEBHOOK_URL) {
      return errorResponse('AI Assistant is not properly configured', 500);
    }

    // Build webhook URL with query parameters (GET approach as per original)
    let webhookUrl = `${N8N_WEBHOOK_URL}?message=${encodeURIComponent(message)}`;
    if (sessionId) {
      webhookUrl += `&sessionId=${encodeURIComponent(sessionId)}`;
    }
    webhookUrl += `&context=property_search&agent=Public%20User`;

    const response = await fetch(webhookUrl, {
      headers: { 'User-Agent': 'Relai-AI-Assistant/1.0' },
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('N8N webhook error:', response.status, errorData);

      if (response.status === 404) {
        return errorResponse('The AI assistant is currently in maintenance mode', 503);
      }
      return errorResponse('There was an issue processing your request', response.status);
    }

    const data = await response.json().catch(() => response.text());

    let responseMessage = '';
    if (typeof data === 'string') {
      responseMessage = data;
    } else if (typeof data === 'object' && data !== null) {
      responseMessage = data.output || data.message || data.text || data.response || data.result || data.answer || JSON.stringify(data);
    } else {
      responseMessage = String(data);
    }

    return jsonResponse({ success: true, response: responseMessage });
  } catch (err: any) {
    console.error('n8n-bot error:', err);
    return errorResponse('An unexpected error occurred');
  }
});
