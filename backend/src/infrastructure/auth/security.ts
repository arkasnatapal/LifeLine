import crypto from 'crypto';

export const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  'sharklasers.com',
  '10minutemail.com',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  'throwaway.email',
  'yopmail.com',
  'trashmail.com',
  'getnada.com',
  'maildrop.cc',
  'dispostable.com',
  'fakeinbox.com',
  'mintemail.com',
  'mohmal.com',
  'emailondeck.com',
  'burnermail.io',
  'example.com',
  'test.com',
  'fake.com',
  'abc.com',
  'xyz.com',
  'invalid.com',
]);

export function validateSignupEmail(emailRaw: string, requireGmail = true): { valid: boolean; reason?: string } {
  const email = emailRaw.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/.test(email)) {
    return { valid: false, reason: 'Invalid email format.' };
  }
  const domain = email.split('@')[1] ?? '';
  if (
    DISPOSABLE_DOMAINS.has(domain) ||
    domain.includes('tempmail') ||
    domain.includes('throwaway') ||
    domain.includes('disposable') ||
    domain.includes('mailinator')
  ) {
    return { valid: false, reason: 'Disposable or fake email domains are not allowed.' };
  }
  if (requireGmail && domain !== 'gmail.com' && domain !== 'googlemail.com') {
    return { valid: false, reason: 'Gmail OTP authentication requires a @gmail.com address.' };
  }
  return { valid: true };
}

/**
 * Verifies a Cloudflare Turnstile token server-side via Cloudflare's official siteverify API.
 */
export async function verifyTurnstileToken(token: string, remoteIp?: string): Promise<{ ok: boolean; mode: 'live' | 'unconfigured'; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { ok: false, mode: 'unconfigured', error: 'TURNSTILE_SECRET_KEY is not configured in server .env.' };
  }
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteIp) body.set('remoteip', remoteIp);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    });
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    return {
      ok: Boolean(data.success),
      mode: 'live',
      error: data.success ? undefined : (data['error-codes']?.join(', ') || 'Turnstile verification failed'),
    };
  } catch (err) {
    return { ok: false, mode: 'live', error: err instanceof Error ? err.message : 'Turnstile request failed' };
  }
}

export function hashOtp(code: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(code).digest('hex');
}

export function generateSecureOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}
