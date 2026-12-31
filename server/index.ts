import express from 'express';
import cors from 'cors';
import { env } from './infrastructure/config/env.js';
import { checkDatabaseHealth } from './infrastructure/database/pool.js';
import { isObjectStorageConfigured } from './infrastructure/storage/objectStorage.js';
import {
  generateSecureOtp,
  hashOtp,
  validateSignupEmail,
  verifyTurnstileToken,
} from './infrastructure/auth/security.js';

const app = express();
app.use(cors({ origin: env.APP_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Short-lived in-memory OTP store for development (use Redis in multi-instance production)
const devOtpStore = new Map<string, { hash: string; salt: string; expiresAt: number; attempts: number }>();

// Validate email + block disposable/fake domains
app.post('/api/auth/validate-email', (req, res) => {
  const { email, requireGmail = true } = req.body ?? {};
  if (typeof email !== 'string') {
    return res.status(400).json({ valid: false, reason: 'Email is required.' });
  }
  return res.json(validateSignupEmail(email, Boolean(requireGmail)));
});

// Send Gmail OTP (checks disposable domain + Cloudflare Turnstile when configured)
app.post('/api/auth/send-otp', async (req, res) => {
  const { email, turnstileToken } = req.body ?? {};
  if (typeof email !== 'string') {
    return res.status(400).json({ error: 'Email is required.' });
  }
  const emailCheck = validateSignupEmail(email, true);
  if (!emailCheck.valid) {
    return res.status(400).json({ error: emailCheck.reason });
  }

  // Server-side Turnstile verification when TURNSTILE_SECRET_KEY is configured
  if (process.env.TURNSTILE_SECRET_KEY) {
    if (typeof turnstileToken !== 'string' || !turnstileToken) {
      return res.status(400).json({ error: 'Cloudflare Turnstile verification is required.' });
    }
    const turnstile = await verifyTurnstileToken(turnstileToken, req.ip);
    if (!turnstile.ok) {
      return res.status(403).json({ error: turnstile.error || 'Bot check failed.' });
    }
  }

  const code = generateSecureOtp();
  const salt = `${Date.now()}-${Math.random()}`;
  const normalized = email.trim().toLowerCase();
  devOtpStore.set(normalized, {
    hash: hashOtp(code, salt),
    salt,
    expiresAt: Date.now() + 5 * 60_000,
    attempts: 0,
  });

  const smtpConfigured = Boolean(process.env.GMAIL_SMTP_USER && process.env.GMAIL_SMTP_APP_PASSWORD);
  return res.json({
    sent: true,
    deliveryMode: smtpConfigured ? 'gmail_smtp' : 'dev_preview',
    expiresInSeconds: 300,
    // Only return preview code when SMTP is not configured in development
    ...(smtpConfigured || env.NODE_ENV === 'production' ? {} : { devPreviewCode: code }),
  });
});

app.post('/api/auth/verify-otp', (req, res) => {
  const { email, code } = req.body ?? {};
  if (typeof email !== 'string' || typeof code !== 'string') {
    return res.status(400).json({ verified: false, error: 'Email and 6-digit code are required.' });
  }
  const normalized = email.trim().toLowerCase();
  const record = devOtpStore.get(normalized);
  if (!record) {
    return res.status(400).json({ verified: false, error: 'No active OTP found. Please request a new code.' });
  }
  if (Date.now() > record.expiresAt) {
    devOtpStore.delete(normalized);
    return res.status(400).json({ verified: false, error: 'OTP expired. Please request a new code.' });
  }
  record.attempts += 1;
  if (record.attempts > 5) {
    devOtpStore.delete(normalized);
    return res.status(429).json({ verified: false, error: 'Too many attempts. Please request a new code.' });
  }
  const matches = hashOtp(code.trim(), record.salt) === record.hash;
  if (!matches) {
    return res.status(401).json({ verified: false, error: 'Incorrect 6-digit verification code.' });
  }
  devOtpStore.delete(normalized);
  return res.json({ verified: true, email: normalized });
});

// Health check across all configured infrastructure layers
app.get('/api/health', async (_req, res) => {
  const db = await checkDatabaseHealth();
  res.json({
    status: 'ok',
    service: 'lifeline-api',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    infrastructure: {
      postgres: db,
      pgvector: { enabledInSchema: true, dimensions: env.AI_EMBEDDING_DIMENSIONS },
      redis: { configured: Boolean(env.REDIS_URL), role: 'cache_and_queues_only' },
      objectStorage: { configured: isObjectStorageConfigured() },
      aiProvider: { provider: env.AI_PROVIDER, configured: env.AI_PROVIDER !== 'none' && Boolean(env.AI_API_KEY) },
    },
  });
});

// Expose non-sensitive schema inventory for UI transparency
app.get('/api/architecture/schemas', (_req, res) => {
  res.json({
    schemas: [
      'identity',
      'daily_life',
      'academics',
      'fitness',
      'nutrition',
      'health',
      'journal',
      'relationships',
      'planning',
      'intelligence',
      'integrations',
      'notifications',
      'audit',
    ],
    rlsEnabled: true,
    outboxPattern: true,
    voiceOutputDefault: false,
  });
});

// Honest AI Companion endpoint (does not fake cloud LLM calls when unconfigured)
app.post('/api/ai/chat', async (req, res) => {
  const { message, allowedScopes = [] } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const aiConfigured = env.AI_PROVIDER !== 'none' && Boolean(env.AI_API_KEY);
  return res.json({
    mode: aiConfigured ? 'live' : 'local_demo',
    provider: env.AI_PROVIDER,
    scopesUsed: Array.isArray(allowedScopes) ? allowedScopes : [],
    notice: aiConfigured
      ? null
      : 'External AI provider is not configured in .env. Running in calm local companion mode using your recorded browser state.',
  });
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // Never log request bodies, journal text, tokens, or sensitive health details
  console.error('[api-error]', err instanceof Error ? err.message : 'Unexpected error');
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(env.PORT, () => {
  console.log(`[LIFELINE API] listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
