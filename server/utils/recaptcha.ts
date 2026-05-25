interface RecaptchaVerificationResult {
  success: boolean;
  score?: number;
  action?: string;
  error?: string;
}

/**
 * Verify a reCAPTCHA v2 token with Google's API
 * @param token The reCAPTCHA token to verify
 * @param expectedAction The expected action that generated the token (optional for v2)
 * @param minScore Minimum score threshold (not used for v2, kept for compatibility)
 * @returns Promise<RecaptchaVerificationResult>
 */
export async function verifyRecaptchaToken(
  token: string,
  expectedAction?: string,
  minScore: number = 0.5
): Promise<RecaptchaVerificationResult> {
  const secretKey = process.env.RECAPTCHA_SECRET_KEY;
  
  
  if (!secretKey) {
    console.warn('reCAPTCHA secret key not configured');
    return { success: false, error: 'reCAPTCHA not configured' };
  }

  if (!token) {
    return { success: false, error: 'reCAPTCHA token missing' };
  }

  try {
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        secret: secretKey,
        response: token,
      }),
    });

    const data: any = await response.json();

    if (!data.success) {
      return { 
        success: false, 
        error: `reCAPTCHA verification failed: ${data['error-codes']?.join(', ') || 'Unknown error'}` 
      };
    }

    // Note: v2 doesn't have action or score, but we keep the parameters for compatibility
    // v2 verification is simply success/failure based

    return { 
      success: true, 
      score: data.score,
      action: data.action 
    };
  } catch (error) {
    console.error('reCAPTCHA verification error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Verification failed' 
    };
  }
}

/**
 * Middleware to verify reCAPTCHA tokens in request body
 * Adds verification result to req.recaptcha
 */
export function recaptchaMiddleware(expectedAction?: string, minScore?: number) {
  return async (req: any, res: any, next: any) => {
    const token = req.body.recaptchaToken;
    
    if (token) {
      const verification = await verifyRecaptchaToken(token, expectedAction, minScore);
      (req as any).recaptcha = verification;
    } else {
      (req as any).recaptcha = { success: false, error: 'No reCAPTCHA token provided' };
    }
    
    next();
  };
}