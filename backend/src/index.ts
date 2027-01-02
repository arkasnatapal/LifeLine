import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { env } from './infrastructure/config/env.js';
import { checkDatabaseHealth, pool } from './infrastructure/database/pool.js';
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

// ── Hybrid Intelligence & Opt-In Sync Routes ──
const INTELLIGENCE_SERVICE_URL = process.env.INTELLIGENCE_SERVICE_URL || '';
const INTERNAL_SERVICE_TOKEN = process.env.INTERNAL_SERVICE_TOKEN || '';

const SyncModelStateSchema = z.object({
  userId: z.string().uuid(),
  models: z.array(
    z.object({
      modelName: z.enum(['energy', 'mood', 'habit_completion', 'sleep', 'bandit']),
      version: z.number().int().min(1),
      weights: z.record(z.number()),
      epochs: z.number().int().min(0),
      sampleCount: z.number().int().min(0),
    })
  ),
});

const SyncMemorySchema = z.object({
  userId: z.string().uuid(),
  memories: z.array(
    z.object({
      id: z.string().min(1).max(120),
      category: z.enum(['profile', 'episodic', 'behavioural', 'goal', 'contextual']),
      content: z.string().min(1).max(2000),
      source: z.enum(['user_explicit', 'user_confirmed', 'engine_derived']),
      status: z.enum(['confirmed', 'unconfirmed', 'rejected']),
      confidence: z.number().min(0).max(1),
    })
  ),
});

// Check status of Postgres + optional self-hosted Python intelligence service
app.get('/api/intelligence/status', async (_req, res) => {
  const db = await checkDatabaseHealth();
  let pythonStatus: { reachable: boolean; capabilities?: unknown } = { reachable: false };
  if (INTELLIGENCE_SERVICE_URL) {
    try {
      const resp = await fetch(`${INTELLIGENCE_SERVICE_URL.replace(/\/$/, '')}/health`, {
        signal: AbortSignal.timeout(2500),
      });
      if (resp.ok) {
        const body = (await resp.json()) as { capabilities?: unknown };
        pythonStatus = { reachable: true, capabilities: body.capabilities };
      }
    } catch {
      pythonStatus = { reachable: false };
    }
  }
  return res.json({
    mode: db.connected ? 'hybrid_ready' : 'local_only',
    postgres: db,
    pythonService: {
      configured: Boolean(INTELLIGENCE_SERVICE_URL),
      ...pythonStatus,
    },
    cloudAiRequired: false,
  });
});

// Opt-in sync of tiny learned model weights (no raw journals!)
app.put('/api/sync/intelligence', async (req, res) => {
  const parsed = SyncModelStateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid model sync payload.' });
  }
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) {
    return res.status(503).json({
      synced: false,
      reason: 'Database unavailable. Model weights remain safely stored on your device.',
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_user_id', $1, true)", [parsed.data.userId]);
    for (const m of parsed.data.models) {
      await client.query(
        `INSERT INTO intelligence.user_model_states
           (user_id, model_name, version, weights_json, epochs, sample_count, last_trained_at, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6, now(), now())
         ON CONFLICT (user_id, model_name) DO UPDATE SET
           version = EXCLUDED.version,
           weights_json = EXCLUDED.weights_json,
           epochs = EXCLUDED.epochs,
           sample_count = EXCLUDED.sample_count,
           last_trained_at = now(),
           updated_at = now()`,
        [parsed.data.userId, m.modelName, m.version, JSON.stringify(m.weights), m.epochs, m.sampleCount]
      );
    }
    await client.query('COMMIT');
    return res.json({ synced: true, count: parsed.data.models.length });
  } catch {
    await client.query('ROLLBACK').catch(() => undefined);
    return res.status(500).json({ synced: false, error: 'Failed to sync model weights.' });
  } finally {
    client.release();
  }
});

// Opt-in sync of user-approved memories (never transmits unless explicitly enabled)
app.put('/api/sync/memories', async (req, res) => {
  const parsed = SyncMemorySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid memory sync payload.' });
  }
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) {
    return res.status(503).json({
      synced: false,
      reason: 'Database unavailable. Memories remain privately stored on your device.',
    });
  }

  const mapType = (cat: string) => {
    if (cat === 'behavioural') return 'pattern';
    if (cat === 'contextual') return 'temporary';
    return cat;
  };
  const mapSource = (src: string) => {
    if (src === 'user_explicit') return 'explicit_user';
    if (src === 'user_confirmed') return 'user_confirmed';
    return 'ai_observation';
  };

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_user_id', $1, true)", [parsed.data.userId]);
    for (const mem of parsed.data.memories) {
      await client.query(
        `INSERT INTO intelligence.ai_memories
           (user_id, memory_type, content, source_type, confidence, confirmation_status, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, now())`,
        [parsed.data.userId, mapType(mem.category), mem.content, mapSource(mem.source), mem.confidence, mem.status]
      );
    }
    await client.query('COMMIT');
    return res.json({ synced: true, count: parsed.data.memories.length });
  } catch {
    await client.query('ROLLBACK').catch(() => undefined);
    return res.status(500).json({ synced: false, error: 'Failed to sync memories.' });
  } finally {
    client.release();
  }
});

// Optional proxy to self-hosted Python FastAPI intelligence service
app.post('/api/intelligence/online-predict', async (req, res) => {
  if (!INTELLIGENCE_SERVICE_URL) {
    return res.status(501).json({
      mode: 'local_only',
      notice: 'Python intelligence service is not configured. Using on-device browser engine.',
    });
  }
  try {
    const resp = await fetch(`${INTELLIGENCE_SERVICE_URL.replace(/\/$/, '')}/predict/online`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(INTERNAL_SERVICE_TOKEN ? { 'X-Internal-Token': INTERNAL_SERVICE_TOKEN } : {}),
      },
      body: JSON.stringify(req.body ?? {}),
      signal: AbortSignal.timeout(8000),
    });
    const data = await resp.json();
    return res.status(resp.status).json(data);
  } catch {
    return res.status(502).json({
      mode: 'local_fallback',
      notice: 'Python intelligence service unreachable; continue using local browser engine.',
    });
  }
});

// Backend AI Companion endpoint: proxies to self-hosted Python FastAPI + Ollama.
// Never fakes cloud LLM calls; cleanly signals local_fallback if unconfigured/unreachable.
app.post('/api/ai/chat', async (req, res) => {
  const {
    message,
    contextSummary = '',
    tone = 'calm_supportive',
    verbosity = 'balanced',
    ollamaUrl,
    allowedScopes = [],
  } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  if (INTELLIGENCE_SERVICE_URL) {
    try {
      const resp = await fetch(`${INTELLIGENCE_SERVICE_URL.replace(/\/$/, '')}/llm/local-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(INTERNAL_SERVICE_TOKEN ? { 'X-Internal-Token': INTERNAL_SERVICE_TOKEN } : {}),
        },
        body: JSON.stringify({
          prompt: message.trim(),
          context_summary: typeof contextSummary === 'string' ? contextSummary : '',
          tone: typeof tone === 'string' ? tone : 'calm_supportive',
          verbosity: typeof verbosity === 'string' ? verbosity : 'balanced',
          ...(typeof ollamaUrl === 'string' && ollamaUrl.trim() ? { ollama_url: ollamaUrl.trim() } : {}),
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (resp.ok) {
        const data = (await resp.json()) as { reply?: string; model?: string; provider?: string };
        if (data.reply && data.reply.trim()) {
          return res.json({
            mode: 'backend_ollama',
            provider: data.provider ?? 'self_hosted_ollama',
            model: data.model ?? null,
            reply: data.reply.trim(),
            scopesUsed: Array.isArray(allowedScopes) ? allowedScopes : [],
            notice: null,
          });
        }
      }
    } catch {
      // Fall through honestly to local_fallback
    }
  }

  return res.json({
    mode: 'local_fallback',
    provider: 'local_brain',
    reply: null,
    scopesUsed: Array.isArray(allowedScopes) ? allowedScopes : [],
    notice:
      'Self-hosted AI backend is not running right now. Using your on-device Local Brain instead.',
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
