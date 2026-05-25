import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse, corsHeaders } from '../_shared/cors.ts';
import { getSupabaseClient } from '../_shared/supabase.ts';

const PAYU_MERCHANT_KEY = Deno.env.get('PAYU_MERCHANT_KEY') || '';
const PAYU_SALT = Deno.env.get('PAYU_SALT') || '';
const PAYU_BASE_URL = Deno.env.get('PAYU_BASE_URL') || 'https://secure.payu.in';
const PAYU_CALLBACK_BASE_URL = Deno.env.get('PAYU_CALLBACK_BASE_URL') || '';
const WEBINAR_AMOUNT = 99.00;
const WEBINAR_PRODUCT_INFO = 'Real Estate Webinar Registration - Relai.world';

// Get the Edge Function URL for callbacks
function getCallbackBaseUrl(): string {
  if (PAYU_CALLBACK_BASE_URL) return PAYU_CALLBACK_BASE_URL.replace(/\/$/, '');
  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  return `${supabaseUrl}/functions/v1/payment`;
}

async function sha512(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-512', data);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function generatePayuHash(params: Record<string, string>): Promise<string> {
  const hashString = `${params.key}|${params.txnid}|${params.amount}|${params.productinfo}|${params.firstname}|${params.email}|${params.udf1 || ''}|${params.udf2 || ''}|${params.udf3 || ''}|${params.udf4 || ''}|${params.udf5 || ''}||||||${PAYU_SALT}`;
  return sha512(hashString);
}

async function generateResponseHash(params: Record<string, string>): Promise<string> {
  const hashString = `${PAYU_SALT}|${params.status}||||||${params.udf5 || ''}|${params.udf4 || ''}|${params.udf3 || ''}|${params.udf2 || ''}|${params.udf1 || ''}|${params.email}|${params.firstname}|${params.productinfo}|${params.amount}|${params.txnid}|${params.key}`;
  return sha512(hashString);
}

function generateTxnId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return ('REL' + timestamp + random).slice(0, 25);
}

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const url = new URL(req.url);
  const supabase = getSupabaseClient();

  try {
    let action = url.searchParams.get('action') || '';
    let body: Record<string, any> = {};

    if (req.method === 'POST') {
      const contentType = req.headers.get('content-type') || '';
      if (contentType.includes('application/x-www-form-urlencoded')) {
        const formData = await req.formData();
        body = Object.fromEntries(formData.entries());
      } else {
        body = await req.json();
      }
      action = body.action || action;
    }

    // INITIATE PAYMENT
    if (action === 'initiate') {
      const { name, email, phone } = body;
      if (!name?.trim() || !email?.trim() || !phone?.trim()) {
        return errorResponse('Missing required fields: name, email, phone', 400);
      }
      if (!PAYU_MERCHANT_KEY || !PAYU_SALT) {
        return errorResponse('Payment gateway not configured', 500);
      }

      const txnid = generateTxnId();
      const callbackBase = getCallbackBaseUrl();

      const payuParams: Record<string, string> = {
        key: PAYU_MERCHANT_KEY,
        txnid,
        amount: WEBINAR_AMOUNT.toFixed(2),
        productinfo: WEBINAR_PRODUCT_INFO,
        firstname: name.trim().substring(0, 50),
        email: email.trim().toLowerCase(),
        phone: phone.replace(/\D/g, '').substring(0, 15),
        surl: `${callbackBase}?action=success`,
        furl: `${callbackBase}?action=failure`,
        udf1: '', udf2: '', udf3: '', udf4: '', udf5: '',
      };

      const hash = await generatePayuHash(payuParams);

      // Store transaction
      await supabase.from('payment_transactions').insert({
        txnid, amount: WEBINAR_AMOUNT, product_info: WEBINAR_PRODUCT_INFO,
        user_email: payuParams.email, user_name: payuParams.firstname,
        user_phone: payuParams.phone, payu_hash: hash, status: 'pending',
      });

      return jsonResponse({
        success: true,
        paymentUrl: `${PAYU_BASE_URL}/_payment`,
        formData: { ...payuParams, hash },
        method: 'POST',
        redirectUrl: `${callbackBase}?action=redirect&txnid=${txnid}`,
        useServerRedirect: true,
      });
    }

    // PAYMENT SUCCESS CALLBACK
    if (action === 'success') {
      const { txnid, amount, productinfo, firstname, email, status, hash, key, mihpayid, mode, bankRefNum } = body;
      if (!txnid) return new Response('', { status: 302, headers: { ...corsHeaders, 'Location': '/payment/failure?error=missing_txnid' } });

      const { data: stored } = await supabase.from('payment_transactions').select('*').eq('txnid', txnid).single();
      if (!stored) return new Response('', { status: 302, headers: { ...corsHeaders, 'Location': '/payment/failure?error=unknown_transaction' } });

      // Verify hash
      const expectedHash = await generateResponseHash(body);
      const isHashValid = hash && hash.toLowerCase() === expectedHash.toLowerCase();

      if (!isHashValid) {
        await supabase.from('payment_transactions').update({ status: 'failed' }).eq('txnid', txnid);
        return new Response('', { status: 302, headers: { ...corsHeaders, 'Location': '/payment/failure?error=hash_verification_failed' } });
      }

      if (status === 'success') {
        await supabase.from('payment_transactions').update({
          status: 'success', mihpayid: mihpayid || '', mode: mode || '', bank_ref_num: bankRefNum || '',
        }).eq('txnid', txnid);
        return new Response('', { status: 302, headers: { ...corsHeaders, 'Location': `/payment/success?txnid=${txnid}` } });
      }

      await supabase.from('payment_transactions').update({ status: 'failed' }).eq('txnid', txnid);
      return new Response('', { status: 302, headers: { ...corsHeaders, 'Location': `/payment/failure?txnid=${txnid}` } });
    }

    // PAYMENT FAILURE CALLBACK
    if (action === 'failure') {
      const txnid = body.txnid || url.searchParams.get('txnid');
      if (txnid) {
        await supabase.from('payment_transactions').update({ status: 'failed' }).eq('txnid', txnid);
        return new Response('', { status: 302, headers: { ...corsHeaders, 'Location': `/payment/failure?txnid=${txnid}` } });
      }
      return new Response('', { status: 302, headers: { ...corsHeaders, 'Location': '/payment/failure' } });
    }

    // PAYMENT STATUS
    if (action === 'status') {
      const txnid = url.searchParams.get('txnid') || body.txnid;
      if (!txnid) return errorResponse('Transaction ID required', 400);
      const { data: txn } = await supabase.from('payment_transactions').select('*').eq('txnid', txnid).single();
      if (!txn) return errorResponse('Transaction not found', 404);
      return jsonResponse({ success: true, txnid: txn.txnid, status: txn.status, amount: txn.amount });
    }

    // REDIRECT (auto-submitting form)
    if (action === 'redirect') {
      const txnid = url.searchParams.get('txnid') || body.txnid;
      if (!txnid) return errorResponse('Transaction ID required', 400);
      const { data: payment } = await supabase.from('payment_transactions').select('*').eq('txnid', txnid).single();
      if (!payment) return new Response('Payment not found', { status: 404, headers: corsHeaders });

      const callbackBase = getCallbackBaseUrl();
      const payuParams: Record<string, string> = {
        key: PAYU_MERCHANT_KEY, txnid: payment.txnid,
        amount: Number(payment.amount).toFixed(2), productinfo: payment.product_info,
        firstname: payment.user_name, email: payment.user_email, phone: payment.user_phone,
        surl: `${callbackBase}?action=success`, furl: `${callbackBase}?action=failure`,
        udf1: '', udf2: '', udf3: '', udf4: '', udf5: '',
      };
      const hash = await generatePayuHash(payuParams);

      const html = `<!DOCTYPE html><html><head><title>Redirecting to PayU...</title></head><body style="font-family:Arial;text-align:center;padding:50px;background:linear-gradient(135deg,#3350a3,#4a5fc4);color:white"><h2>Redirecting to PayU Payment Gateway...</h2><p>Please wait...</p><form id="f" method="POST" action="${PAYU_BASE_URL}/_payment">${Object.entries({ ...payuParams, hash }).map(([k, v]) => `<input type="hidden" name="${k}" value="${v}"/>`).join('')}</form><script>setTimeout(()=>document.getElementById('f').submit(),1500)</script></body></html>`;

      return new Response(html, { status: 200, headers: { ...corsHeaders, 'Content-Type': 'text/html' } });
    }

    return errorResponse('Unknown action', 400);
  } catch (err: any) {
    console.error('payment error:', err);
    return errorResponse(err.message || 'Internal server error');
  }
});
