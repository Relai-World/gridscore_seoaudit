import { createClient } from '@supabase/supabase-js';

// Frontend Supabase client for direct read-only access (anon key).
// Make sure to set these in your environment:
// VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase client: VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not set. ' +
      'Direct Supabase queries will fail until these are configured.',
  );
}

// Custom fetch to redirect PostgREST REST API requests to our local express backend proxy
const customFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const urlStr = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : input.url);
  
  if (urlStr.includes('/rest/v1/')) {
    const relativePath = urlStr.substring(urlStr.indexOf('/rest/v1/'));
    const proxyUrl = `/api/supabase-proxy${relativePath}`;
    console.log(`[Supabase Client Proxy] Redirecting query: ${urlStr} -> ${proxyUrl}`);
    return fetch(proxyUrl, init);
  }
  
  return fetch(input, init);
};

export const supabaseClient = createClient(supabaseUrl || '', supabaseAnonKey || '', {
  auth: {
    persistSession: false,
  },
  global: {
    fetch: customFetch
  }
});


