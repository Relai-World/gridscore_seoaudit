/**
 * Helper to call Supabase Edge Functions.
 * Uses the VITE_SUPABASE_URL to construct the Edge Function URL.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

/**
 * Get the base URL for a Supabase Edge Function.
 */
export function getEdgeFunctionUrl(functionName: string): string {
  return `${SUPABASE_URL}/functions/v1/${functionName}`;
}

/**
 * Call a Supabase Edge Function with JSON body.
 */
export async function callEdgeFunction<T = any>(
  functionName: string,
  body: Record<string, unknown>,
  options?: {
    method?: string;
    headers?: Record<string, string>;
  },
): Promise<T> {
  const url = getEdgeFunctionUrl(functionName);
  const method = options?.method || 'POST';

  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      ...(options?.headers || {}),
    },
    body: method !== 'GET' ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(errorData.error || errorData.message || `Edge function error: ${response.status}`);
  }

  return response.json();
}

/**
 * Call a Supabase Edge Function with GET and query params.
 */
export async function callEdgeFunctionGet<T = any>(
  functionName: string,
  params?: Record<string, string>,
  extraHeaders?: Record<string, string>,
): Promise<T> {
  const url = new URL(getEdgeFunctionUrl(functionName));
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      ...(extraHeaders || {}),
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(errorData.error || errorData.message || `Edge function error: ${response.status}`);
  }

  return response.json();
}
