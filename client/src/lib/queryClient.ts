import { QueryClient } from "@tanstack/react-query";
import { apiRateLimiter } from "@/utils/rateLimiter";
import { ErrorHandler } from "@/utils/errorHandler";
import { generateBrowserFingerprint, trackDataAccess, addRequestFingerprint } from "./antiScraping";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;

    // Handle rate limiting (e.g. from external APIs) — log once, then throw
    if (res.status === 429 || text.includes("Rate limit exceeded")) {
      try {
        const errorData = JSON.parse(text);
        ErrorHandler.handleRateLimit(errorData);
        throw errorData;
      } catch (parseError) {
        const rateLimitError = {
          error: "Rate limit exceeded. Access temporarily blocked.",
          retryAfter: 60
        };
        ErrorHandler.handleRateLimit(rateLimitError);
        throw rateLimitError;
      }
    }

    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest<T = any>(
  url: string,
  method: string = 'GET',
  data?: unknown | undefined,
): Promise<T> {
  // Relaxed client-side limiter (app is Supabase-only; this only affects legacy apiRequest calls)
  const requestKey = `${method}:${url}`;
  if (!apiRateLimiter.canMakeRequest(requestKey)) {
    const retryAfter = apiRateLimiter.getRetryAfter(requestKey);
    const rateLimitError = {
      error: "Rate limit exceeded. Access temporarily blocked.",
      retryAfter
    };
    ErrorHandler.handleRateLimit(rateLimitError);
    throw rateLimitError;
  }

  // Add anti-scraping headers and tracking
  const baseHeaders = data ? { "Content-Type": "application/json" } : {};
  const protectedHeaders = addRequestFingerprint(baseHeaders);
  
  // Add browser fingerprint for enhanced security
  protectedHeaders['X-Browser-Fingerprint'] = generateBrowserFingerprint();
  
  // Track data access for property-related endpoints
  if (url.includes('/api/') && (url.includes('properties') || url.includes('property'))) {
    trackDataAccess(url, 'property');
  }

  const res = await fetch(url, {
    method,
    headers: protectedHeaders,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  }).catch((fetchError) => {
    console.error('Fetch error for URL:', url, fetchError);
    throw new Error(`Network error: ${fetchError.message}`);
  });

  await throwIfResNotOk(res);
  return res.json();
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // No default queryFn — every useQuery must provide queryFn (Supabase/direct fetch).
      // Avoids client-side rate limiter and accidental fetch(queryKey[0]).
      queryFn: undefined,
      refetchInterval: false,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
      retry: (failureCount, error) => {
        // Don't retry on rate limit errors
        if (error && typeof error === 'object' && 'error' in error && 
            String(error.error).includes('Rate limit exceeded')) {
          return false;
        }
        // Don't retry on network errors to prevent endless loops
        if (error && String(error).includes('Network error')) {
          return false;
        }
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      retry: (failureCount, error) => {
        // Don't retry on rate limit errors
        if (error && typeof error === 'object' && 'error' in error && 
            String(error.error).includes('Rate limit exceeded')) {
          return false;
        }
        return failureCount < 1;
      },
    },
  },
});
