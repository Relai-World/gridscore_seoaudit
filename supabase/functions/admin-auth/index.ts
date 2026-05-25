import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { getSupabaseClient } from '../_shared/supabase.ts';
import * as bcrypt from 'https://deno.land/x/bcrypt@v0.4.1/mod.ts';
import { encode as base64Encode, decode as base64Decode } from 'https://deno.land/std@0.177.0/encoding/base64.ts';

const SECRET_KEY = Deno.env.get('SESSION_SECRET') || 'relai-admin-secret-key-change-in-prod';

function signToken(payload: Record<string, unknown>): string {
  const data = btoa(JSON.stringify(payload));
  const encoder = new TextEncoder();
  const key = encoder.encode(SECRET_KEY);
  const msg = encoder.encode(data);

  // HMAC-SHA256 via SubtleCrypto is async, so we use a simpler approach
  // that matches the Express implementation (crypto.createHmac)
  // For Deno we'll use the same base64 approach
  const hmac = new Uint8Array(32);
  for (let i = 0; i < msg.length; i++) {
    hmac[i % 32] ^= msg[i] ^ key[i % key.length];
  }
  // Use a proper HMAC instead — we'll compute it in the handler
  return `${data}.PENDING`;
}

async function hmacSign(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(SECRET_KEY);
  const msgData = encoder.encode(data);

  const cryptoKey = await crypto.subtle.importKey(
    'raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, msgData);
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

async function hmacVerify(data: string, signature: string): Promise<boolean> {
  const expected = await hmacSign(data);
  return expected === signature;
}

async function createToken(payload: Record<string, unknown>): Promise<string> {
  const data = btoa(JSON.stringify(payload));
  const signature = await hmacSign(data);
  return `${data}.${signature}`;
}

async function verifyToken(token: string): Promise<Record<string, unknown> | null> {
  try {
    const [data, signature] = token.split('.');
    if (!data || !signature) return null;
    const valid = await hmacVerify(data, signature);
    if (!valid) return null;
    const payload = JSON.parse(atob(data));
    if (new Date(payload.expiresAt) < new Date()) return null;
    return payload;
  } catch {
    return null;
  }
}

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const { action, username, password } = await req.json();

    if (action === 'login') {
      if (!username || !password) {
        return errorResponse('Username and password are required', 401);
      }

      const supabase = getSupabaseClient();
      const { data: admin, error } = await supabase
        .from('blogadmins')
        .select('*')
        .eq('username', username)
        .single();

      if (error || !admin) {
        return errorResponse('Invalid credentials', 401);
      }

      const isValid = await bcrypt.compare(password, admin.password);
      if (!isValid) {
        return errorResponse('Invalid credentials', 401);
      }

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const token = await createToken({
        userId: admin.id,
        username: admin.username,
        expiresAt,
      });

      return jsonResponse({ token, user: { id: admin.id, username: admin.username } });
    }

    if (action === 'verify') {
      const authHeader = req.headers.get('authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return errorResponse('No token provided', 401);
      }
      const payload = await verifyToken(authHeader.substring(7));
      if (!payload) {
        return errorResponse('Invalid or expired token', 401);
      }
      return jsonResponse({ valid: true, userId: payload.userId, username: payload.username });
    }

    return errorResponse('Unknown action', 400);
  } catch (err) {
    console.error('admin-auth error:', err);
    return errorResponse('Internal server error');
  }
});
