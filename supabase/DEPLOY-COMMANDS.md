# Supabase Edge Functions – Deploy Commands

Run these from the **project root** (where `supabase/` lives).

---

## 1. Link your Supabase project (one-time)

Get your project ref from: https://supabase.com/dashboard → your project → Settings → General → **Reference ID**.

```bash
cd "/Users/bhanu/Desktop/SOLVING CLUB PROJECTS/Relai World/Relai-Final-Website-forked/Relai-Final-Website"
supabase link --project-ref YOUR_PROJECT_REF
```

When prompted, enter your database password if asked.

---

## 2. Set Edge Function secrets

Replace the placeholder values with your real keys. You can set them one by one or from your `.env` (do **not** commit `.env`).

**Option A – Set each secret manually:**

```bash
# Admin auth
supabase secrets set SESSION_SECRET="your_session_secret_here"

# Supabase service role (for admin-blog writes) – get from Dashboard → Settings → API
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your_service_role_key_here"

# Zoho
supabase secrets set ZOHO_CLIENT_ID="your_zoho_client_id"
supabase secrets set ZOHO_CLIENT_SECRET="your_zoho_client_secret"
supabase secrets set ZOHO_REFRESH_TOKEN="your_zoho_refresh_token"
supabase secrets set ZOHO_ACCESS_TOKEN="your_zoho_access_token"
supabase secrets set RECAPTCHA_SECRET_KEY="your_recaptcha_secret_key"

# Google Calendar
supabase secrets set GOOGLE_CLIENT_ID="your_google_client_id"
supabase secrets set GOOGLE_CLIENT_SECRET="your_google_client_secret"
supabase secrets set GOOGLE_REFRESH_TOKEN="your_google_refresh_token"
supabase secrets set GOOGLE_CALENDAR_ID="connect@relai.world"

# PayU – use your real PayU callback URL (must point to the payment Edge Function)
supabase secrets set PAYU_MERCHANT_KEY="your_payu_merchant_key"
supabase secrets set PAYU_SALT="your_payu_salt"
supabase secrets set PAYU_CALLBACK_BASE_URL="https://YOUR_PROJECT_REF.supabase.co/functions/v1/payment"

# N8N
supabase secrets set N8N_WEBHOOK_URL="https://your-n8n-instance.com/webhook/..."

# OpenAI
supabase secrets set OPENAI_API_KEY="sk-..."
```

**Option B – Set from .env (if you have a `.env` with these names):**

```bash
supabase secrets set --env-file .env
```

Only keys that Supabase expects (e.g. `SESSION_SECRET`, `ZOHO_*`, etc.) will be used; other keys in `.env` are ignored.

---

## 3. Deploy all Edge Functions

```bash
supabase functions deploy
```

To deploy a single function:

```bash
supabase functions deploy admin-auth
supabase functions deploy admin-blog
supabase functions deploy calendar
supabase functions deploy n8n-bot
supabase functions deploy payment
supabase functions deploy property-chatbot
supabase functions deploy zoho-submit
```

---

## 4. Test locally (optional)

```bash
supabase functions serve
```

Then call e.g. `http://localhost:54321/functions/v1/admin-auth` with the same payloads your client sends. Set env vars in a `.env.local` or export them before `serve`.

---

## 5. Client environment

Ensure your **client** `.env` has:

- `VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co`
- `VITE_SUPABASE_ANON_KEY=your_anon_key`

The client uses these to call the Edge Functions at `https://YOUR_PROJECT_REF.supabase.co/functions/v1/<function-name>`.

---

## Quick copy-paste (after linking)

```bash
# From project root
cd "/Users/bhanu/Desktop/SOLVING CLUB PROJECTS/Relai World/Relai-Final-Website-forked/Relai-Final-Website"

# Link (replace YOUR_PROJECT_REF)
supabase link --project-ref YOUR_PROJECT_REF

# Set secrets (edit values first), then:
supabase secrets set SESSION_SECRET="..."
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="..."
# … add the rest as in section 2 …

# Deploy all functions
supabase functions deploy
```
