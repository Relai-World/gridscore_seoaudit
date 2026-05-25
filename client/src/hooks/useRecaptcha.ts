import { useCallback, useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    grecaptcha: {
      ready: (callback: () => void) => void;
      render: (container: string | HTMLElement, options: any) => number;
      getResponse: (widgetId?: number) => string;
      reset: (widgetId?: number) => void;
    };
  }
}

// On localhost, skip reCAPTCHA so developers can test forms without domain errors.
const IS_LOCALHOST =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export function useRecaptcha() {
  const scriptLoaded = useRef(false);
  const widgetId = useRef<number | null>(null);
  const [isRecaptchaVerified, setIsRecaptchaVerified] = useState(IS_LOCALHOST);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(IS_LOCALHOST ? 'localhost-bypass' : null);
  const siteKey = IS_LOCALHOST ? null : import.meta.env.VITE_RECAPTCHA_SITE_KEY;

  const loadRecaptchaScript = useCallback(() => {
    if (!siteKey) return Promise.resolve();
    if (scriptLoaded.current) return Promise.resolve();

    return new Promise<void>((resolve, reject) => {
      if (window.grecaptcha?.render) {
        scriptLoaded.current = true;
        resolve();
        return;
      }

      const existing = document.querySelector('script[src*="recaptcha/api.js"][src*="render=explicit"]');
      if (existing) {
        scriptLoaded.current = true;
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://www.recaptcha.net/recaptcha/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => { scriptLoaded.current = true; resolve(); };
      script.onerror = () => {
        // fallback to google.com
        const fallback = document.createElement('script');
        fallback.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
        fallback.async = true;
        fallback.defer = true;
        fallback.onload = () => { scriptLoaded.current = true; resolve(); };
        fallback.onerror = () => reject(new Error('Failed to load reCAPTCHA'));
        document.head.appendChild(fallback);
      };
      document.head.appendChild(script);
    });
  }, [siteKey]);

  /**
   * Render (or re-render) the reCAPTCHA widget inside the given container.
   * Handles the re-open case: if the container is empty the widget was removed
   * from the DOM (Dialog closed), so we clear the stale widgetId and render fresh.
   */
  const renderRecaptcha = useCallback(async (containerId: string) => {
    if (!siteKey) return;

    const container = document.getElementById(containerId);
    if (!container) {
      console.error(`[reCAPTCHA] Container not found: ${containerId}`);
      return;
    }

    try {
      await loadRecaptchaScript();

      if (!window.grecaptcha) {
        console.error('[reCAPTCHA] grecaptcha not available after script load');
        return;
      }

      // If we have a stale widget ID but the container is now empty (dialog was
      // closed and re-opened → DOM was torn down), force a fresh render.
      if (widgetId.current !== null) {
        if (container.children.length === 0) {
          // Container is empty — widget was removed with the Dialog DOM. Re-render.
          widgetId.current = null;
          // Reset verification state so the new unchecked widget is not pre-approved.
          setRecaptchaToken(null);
          setIsRecaptchaVerified(false);
        } else {
          // Widget still exists in DOM — just reset it.
          window.grecaptcha.reset(widgetId.current);
          setRecaptchaToken(null);
          setIsRecaptchaVerified(false);
          return;
        }
      }

      window.grecaptcha.ready(() => {
        const el = document.getElementById(containerId);
        if (!el) return;

        try {
          widgetId.current = window.grecaptcha.render(el, {
            sitekey: siteKey,
            callback: (token: string) => {
              setRecaptchaToken(token);
              setIsRecaptchaVerified(true);
            },
            'expired-callback': () => {
              setRecaptchaToken(null);
              setIsRecaptchaVerified(false);
            },
            'error-callback': () => {
              setRecaptchaToken(null);
              setIsRecaptchaVerified(false);
            },
          });
        } catch (err) {
          console.error('[reCAPTCHA] Render failed:', err);
        }
      });
    } catch (err) {
      console.error('[reCAPTCHA] Script load failed:', err);
    }
  }, [siteKey, loadRecaptchaScript]);

  /** Call this when the form/modal closes to clean up widget state. */
  const destroyWidget = useCallback(() => {
    widgetId.current = null;
    setRecaptchaToken(null);
    setIsRecaptchaVerified(false);
  }, []);

  const resetRecaptcha = useCallback(() => {
    if (widgetId.current !== null && window.grecaptcha) {
      window.grecaptcha.reset(widgetId.current);
      setRecaptchaToken(null);
      setIsRecaptchaVerified(false);
    }
  }, []);

  const getRecaptchaResponse = useCallback(() => {
    if (widgetId.current !== null && window.grecaptcha) {
      return window.grecaptcha.getResponse(widgetId.current);
    }
    return null;
  }, []);

  // Backup verification poll — catches cases where the callback doesn't fire
  useEffect(() => {
    if (!siteKey || isRecaptchaVerified) return;
    const interval = setInterval(() => {
      if (widgetId.current === null || !window.grecaptcha) return;
      try {
        const token = window.grecaptcha.getResponse(widgetId.current);
        if (token) {
          setRecaptchaToken(token);
          setIsRecaptchaVerified(true);
        }
      } catch {
        // widget removed from DOM; stop polling
        widgetId.current = null;
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [siteKey, isRecaptchaVerified]);

  // Pre-load script on mount so it's ready when the modal opens
  useEffect(() => {
    if (siteKey) loadRecaptchaScript().catch(() => {});
  }, [loadRecaptchaScript, siteKey]);

  // Cleanup on unmount
  useEffect(() => {
    return () => { widgetId.current = null; };
  }, []);

  return {
    renderRecaptcha,
    resetRecaptcha,
    destroyWidget,
    getRecaptchaResponse,
    isRecaptchaVerified,
    recaptchaToken,
    isConfigured: !!siteKey,
  };
}
