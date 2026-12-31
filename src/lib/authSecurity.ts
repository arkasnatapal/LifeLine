/**
 * Real-world email validation & disposable/fake domain blocking.
 * Shared logic mirrors backend `server/infrastructure/auth/security.ts`.
 */

export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'sharklasers.com',
  'grr.la',
  '10minutemail.com',
  '10minutemail.net',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  'throwaway.email',
  'yopmail.com',
  'yopmail.fr',
  'trashmail.com',
  'trashmail.net',
  'getnada.com',
  'maildrop.cc',
  'dispostable.com',
  'fakeinbox.com',
  'mintemail.com',
  'mohmal.com',
  'emailondeck.com',
  'burnermail.io',
  'mailnesia.com',
  'spamgourmet.com',
  'mytemp.email',
  'tempr.email',
  'discard.email',
  'example.com',
  'example.org',
  'test.com',
  'fake.com',
  'abc.com',
  'xyz.com',
  'asdf.com',
  'qwerty.com',
  'mail.test',
  'invalid.com',
]);

const GMAIL_DOMAINS = new Set(['gmail.com', 'googlemail.com']);

const TRUSTED_TYPO_SUGGESTIONS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'outlok.com': 'outlook.com',
};

export interface EmailValidationResult {
  valid: boolean;
  isGmail: boolean;
  reason?: string;
  suggestion?: string;
}

export function validateEmailAddress(
  raw: string,
  options: { requireGmail?: boolean } = {}
): EmailValidationResult {
  const email = raw.trim().toLowerCase();
  if (!email) {
    return { valid: false, isGmail: false, reason: 'Please enter an email address.' };
  }

  const basicRegex = /^[a-z0-9._%+-]+@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/;
  const match = email.match(basicRegex);
  if (!match) {
    return { valid: false, isGmail: false, reason: 'Enter a valid email address format.' };
  }

  const [localPart, domain] = email.split('@');
  if (localPart.length < 2 || localPart.startsWith('.') || localPart.endsWith('.') || localPart.includes('..')) {
    return { valid: false, isGmail: false, reason: 'Email username looks invalid.' };
  }

  if (TRUSTED_TYPO_SUGGESTIONS[domain]) {
    return {
      valid: false,
      isGmail: false,
      reason: `Did you mean @${TRUSTED_TYPO_SUGGESTIONS[domain]}?`,
      suggestion: `${localPart}@${TRUSTED_TYPO_SUGGESTIONS[domain]}`,
    };
  }

  const tld = domain.split('.').pop() ?? '';
  if (tld.length < 2 || tld.length > 10 || /^\d+$/.test(tld)) {
    return { valid: false, isGmail: false, reason: 'Email domain extension is invalid.' };
  }

  // Block known disposable / fake domains and suspicious patterns
  if (
    DISPOSABLE_EMAIL_DOMAINS.has(domain) ||
    domain.includes('tempmail') ||
    domain.includes('temp-mail') ||
    domain.includes('throwaway') ||
    domain.includes('mailinator') ||
    domain.includes('guerrilla') ||
    domain.includes('10min') ||
    domain.includes('disposable') ||
    domain.includes('fakeemail')
  ) {
    return {
      valid: false,
      isGmail: false,
      reason: 'Temporary, fake, or disposable email domains are blocked.',
    };
  }

  const isGmail = GMAIL_DOMAINS.has(domain);
  if (options.requireGmail && !isGmail) {
    return {
      valid: false,
      isGmail: false,
      reason: 'Gmail OTP authentication requires a verified @gmail.com address.',
    };
  }

  return { valid: true, isGmail };
}

/**
 * Generates a human-friendly Base32 secret for optional TOTP MFA setup.
 */
export function generateMfaSecret(length = 24): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

export function generateRecoveryCodes(count = 6): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const partA = Math.random().toString(36).slice(2, 6).toUpperCase();
    const partB = Math.random().toString(36).slice(2, 6).toUpperCase();
    codes.push(`${partA}-${partB}`);
  }
  return codes;
}

export function generateSixDigitOtp(): string {
  const arr = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}
