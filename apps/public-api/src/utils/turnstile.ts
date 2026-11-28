export type TurnstileResult = { ok: true } | { ok: false; status: 403 | 503; message: string };

export interface TurnstileOptions {
  environment?: string;
  remoteIp?: string;
}

/**
 * Verifies a Cloudflare Turnstile token against siteverify.
 * Fails closed when TURNSTILE_SECRET_KEY is missing in production.
 */
export async function verifyTurnstile(
  secretKey: string | undefined,
  token: string | null | undefined,
  options?: TurnstileOptions
): Promise<TurnstileResult> {
  if (!secretKey) {
    if (options?.environment === 'production') {
      return { ok: false, status: 503, message: 'Security verification misconfigured' };
    }
    return { ok: true };
  }
  if (!token) {
    return { ok: false, status: 403, message: 'Missing turnstile token' };
  }

  const formData = new FormData();
  formData.append('secret', secretKey);
  formData.append('response', token);
  if (options?.remoteIp) {
    formData.append('remoteip', options.remoteIp);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  let outcome: any;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    outcome = await res.json();
  } catch (e: any) {
    clearTimeout(timeout);
    if (e?.name === 'AbortError') {
      console.error('[Turnstile] siteverify timed out');
      return { ok: false, status: 503, message: 'Security check timed out. Please try again.' };
    }
    throw e;
  }
  clearTimeout(timeout);

  if (!outcome.success) {
    return { ok: false, status: 403, message: 'Turnstile verification failed' };
  }
  return { ok: true };
}
