import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { env } from './infrastructure/config/env.js';
import { checkDatabaseHealth, pool } from './infrastructure/database/pool.js';
import { isObjectStorageConfigured } from './infrastructure/storage/objectStorage.js';
import {
  generateSecureOtp,
  hashOtp,
  validateSignupEmail,
  verifyTotpCode,
  verifyTurnstileToken,
} from './infrastructure/auth/security.js';

const app = express();
const allowedOrigins = new Set(
  [
    ...env.APP_URL.split(',').map((s) => s.trim().replace(/\/+$/, '')),
    'https://lifeline-syp6.onrender.com',
  ].filter(Boolean)
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Short-lived in-memory OTP store (for pending signups, NO DB row is created until OTP is verified!)
const devOtpStore = new Map<string, { hash: string; salt: string; expiresAt: number; attempts: number }>();
const pendingSignups = new Map<
  string,
  {
    displayName: string;
    passwordHash: string;
    otpHash: string;
    salt: string;
    expiresAt: number;
    attempts: number;
  }
>();

async function sendGmailOtpEmail(toEmail: string, code: string): Promise<'gmail_smtp' | 'dev_preview'> {
  const smtpUser = process.env.GMAIL_SMTP_USER?.trim();
  const smtpPass = process.env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s+/g, '').trim();
  const fromName = process.env.GMAIL_FROM_NAME?.trim() || 'LIFELINE Security';
  if (!smtpUser || !smtpPass) {
    return 'dev_preview';
  }
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: smtpUser, pass: smtpPass },
  });
  await transporter.sendMail({
    from: `"${fromName}" <${smtpUser}>`,
    to: toEmail,
    subject: `${code} is your LIFELINE verification code`,
    text: `Your LIFELINE 6-digit verification code is: ${code}\n\nThis code expires in 5 minutes. If you didn't request this, you can safely ignore this email.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;background:#05080f;color:#e6f1ff;padding:28px;border-radius:16px;max-width:480px;margin:0 auto;">
        <div style="font-size:12px;letter-spacing:0.18em;color:#22d3ee;text-transform:uppercase;font-weight:700;">LIFELINE</div>
        <h2 style="margin:10px 0 6px;font-size:20px;color:#ffffff;">Verify your email</h2>
        <p style="margin:0 0 18px;font-size:14px;color:#a0b2c6;line-height:1.5;">
          Enter this 6-digit code to complete your account verification. It expires in <strong>5 minutes</strong>.
        </p>
        <div style="font-family:monospace;font-size:32px;font-weight:800;letter-spacing:0.25em;color:#22d3ee;background:#0b1322;border:1px solid #1e2f4a;border-radius:12px;padding:16px;text-align:center;">
          ${code}
        </div>
        <p style="margin:18px 0 0;font-size:12px;color:#6b7f95;">
          If you didn't request this code, no account has been created and you can ignore this email.
        </p>
      </div>
    `,
  });
  return 'gmail_smtp';
}

async function sendWelcomeEmail(toEmail: string, displayName: string): Promise<void> {
  const smtpUser = process.env.GMAIL_SMTP_USER?.trim();
  const smtpPass = process.env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s+/g, '').trim();
  const fromName = process.env.GMAIL_FROM_NAME?.trim() || 'LIFELINE';
  if (!smtpUser || !smtpPass) return;

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: smtpUser, pass: smtpPass },
    });
    await transporter.sendMail({
      from: `"${fromName}" <${smtpUser}>`,
      to: toEmail,
      subject: `Welcome to LIFELINE, ${displayName}!`,
      text:
        `Hi ${displayName},\n\n` +
        `Welcome to LIFELINE — your private, personal life OS.\n\n` +
        `Pro tip to get the best experience: log your day for 7 continuous days (sleep, study/work, workouts, meals, mood & energy). ` +
        `After 7 days, your personal LIFELINE brain will start recognizing your true rhythm, peak focus hours, and energy patterns.\n\n` +
        `Glad to have you here!\n— The LIFELINE Team`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;background:#05080f;color:#e6f1ff;padding:30px;border-radius:16px;max-width:520px;margin:0 auto;">
          <div style="font-size:12px;letter-spacing:0.18em;color:#22d3ee;text-transform:uppercase;font-weight:700;">LIFELINE</div>
          <h2 style="margin:12px 0 8px;font-size:22px;color:#ffffff;">Welcome, ${displayName} ✨</h2>
          <p style="margin:0 0 16px;font-size:14px;color:#b8c7d9;line-height:1.6;">
            Your private account is live and synced. Everything you log stays under your control — built to help you see how your days connect.
          </p>
          <div style="background:#0b1322;border:1px solid #1e2f4a;border-radius:12px;padding:16px;margin:18px 0;">
            <div style="font-size:12px;font-weight:700;color:#22d3ee;text-transform:uppercase;letter-spacing:0.08em;">7-Day Calibration Tip</div>
            <p style="margin:6px 0 0;font-size:14px;color:#e6f1ff;line-height:1.5;">
              Log your day for <strong>7 continuous days</strong> (sleep, study, mood, energy, meals &amp; workouts) so LIFELINE can accurately recognize your personal rhythm and peak focus hours.
            </p>
          </div>
          <p style="margin:18px 0 0;font-size:12px;color:#6b7f95;">
            You're receiving this once because you just signed into your new LIFELINE account.
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error('[welcome-email-error]', err instanceof Error ? err.message : 'Failed to send welcome email');
  }
}

function parseDeviceFromUa(uaRaw: string | undefined): { name: string; platform: 'web' | 'android' | 'ios' | 'desktop'; kind: 'mobile' | 'desktop' } {
  const ua = uaRaw || '';
  const browser = /Edg/i.test(ua) ? 'Edge' : /Chrome/i.test(ua) ? 'Chrome' : /Firefox/i.test(ua) ? 'Firefox' : /Safari/i.test(ua) ? 'Safari' : 'Browser';
  let os = 'Device';
  let platform: 'web' | 'android' | 'ios' | 'desktop' = 'web';
  let kind: 'mobile' | 'desktop' = 'desktop';
  if (/iPhone|iPad|iPod/i.test(ua)) {
    os = 'iOS';
    platform = 'ios';
    kind = 'mobile';
  } else if (/Android/i.test(ua)) {
    os = 'Android';
    platform = 'android';
    kind = 'mobile';
  } else if (/Windows/i.test(ua)) {
    os = 'Windows';
  } else if (/Mac OS X|Macintosh/i.test(ua)) {
    os = 'macOS';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }
  return { name: `${browser} on ${os}`, platform, kind };
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function getBearerUser(req: express.Request): { userId: string; tokenHash: string } | null {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!bearer) return null;
  try {
    const decoded = jwt.verify(bearer, env.JWT_SECRET) as { sub?: string };
    if (!decoded.sub) return null;
    return { userId: decoded.sub, tokenHash: hashToken(bearer) };
  } catch {
    return null;
  }
}

// ── Step 1 of Signup: Hold details temporarily in memory & send Gmail OTP ──
// Nothing is saved in Neon Postgres until OTP is verified!
app.post('/api/auth/signup/start', async (req, res) => {
  const { name, email, password, turnstileToken, isResend = false } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Name, Gmail, and password are required.' });
  }
  const emailCheck = validateSignupEmail(email, true);
  if (!emailCheck.valid) {
    return res.status(400).json({ error: emailCheck.reason });
  }
  const normalized = email.trim().toLowerCase();
  const displayName = typeof name === 'string' && name.trim().length >= 2 ? name.trim() : '';

  if (!isResend && !displayName) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (!isResend && password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  const existingPending = pendingSignups.get(normalized);
  if (isResend && !existingPending) {
    return res.status(400).json({ error: 'Signup session expired. Please start signup again.' });
  }

  // Reject duplicate accounts immediately
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) {
    return res.status(503).json({ error: 'Database unavailable. Please try again shortly.' });
  }
  const existingUser = await pool.query<{ id: string }>(
    'SELECT id FROM identity.users WHERE email = $1 LIMIT 1',
    [normalized]
  );
  if (existingUser.rowCount && existingUser.rowCount > 0) {
    return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
  }

  // Turnstile check on initial signup request
  if (process.env.TURNSTILE_SECRET_KEY && !(isResend && existingPending)) {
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
  const passwordHash =
    isResend && existingPending ? existingPending.passwordHash : await bcrypt.hash(password, 10);

  pendingSignups.set(normalized, {
    displayName: isResend && existingPending ? existingPending.displayName : displayName,
    passwordHash,
    otpHash: hashOtp(code, salt),
    salt,
    expiresAt: Date.now() + 5 * 60_000,
    attempts: 0,
  });

  try {
    const deliveryMode = await sendGmailOtpEmail(normalized, code);
    return res.json({
      sent: true,
      deliveryMode,
      expiresInSeconds: 300,
      ...(deliveryMode === 'dev_preview' && env.NODE_ENV !== 'production' ? { devPreviewCode: code } : {}),
    });
  } catch (err) {
    console.error('[smtp-error]', err instanceof Error ? err.message : 'Gmail SMTP send failed');
    return res.status(502).json({
      error: 'Failed to send Gmail OTP. Check GMAIL_SMTP_USER and GMAIL_SMTP_APP_PASSWORD in backend/.env.',
    });
  }
});

// ── Step 2 of Signup: ONLY after OTP matches, create the real account in Neon Postgres ──
app.post('/api/auth/signup/verify', async (req, res) => {
  const { email, code } = req.body ?? {};
  if (typeof email !== 'string' || typeof code !== 'string') {
    return res.status(400).json({ verified: false, error: 'Email and 6-digit code are required.' });
  }
  const normalized = email.trim().toLowerCase();
  const pending = pendingSignups.get(normalized);
  if (!pending) {
    return res.status(400).json({
      verified: false,
      error: 'No pending signup found or it expired. Please create your account from the beginning.',
    });
  }
  if (Date.now() > pending.expiresAt) {
    pendingSignups.delete(normalized);
    return res.status(400).json({
      verified: false,
      error: 'Verification code expired. Please sign up again from the beginning.',
    });
  }
  pending.attempts += 1;
  if (pending.attempts > 5) {
    pendingSignups.delete(normalized);
    return res.status(429).json({
      verified: false,
      error: 'Too many invalid attempts. Please sign up again from the beginning.',
    });
  }
  if (hashOtp(code.trim(), pending.salt) !== pending.otpHash) {
    return res.status(401).json({ verified: false, error: 'Incorrect 6-digit verification code.' });
  }

  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) {
    return res.status(503).json({ verified: false, error: 'Database unavailable.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const userRes = await client.query<{ id: string }>(
      `INSERT INTO identity.users (email, password_hash, email_verified, status)
       VALUES ($1, $2, TRUE, 'active')
       RETURNING id`,
      [normalized, pending.passwordHash]
    );
    const userId = userRes.rows[0].id;
    await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userId]);
    await client.query(
      `INSERT INTO identity.user_profiles (user_id, display_name)
       VALUES ($1, $2)`,
      [userId, pending.displayName]
    );
    await client.query(
      `INSERT INTO identity.user_preferences (user_id, metadata)
       VALUES ($1, '{"onboardingCompleted": false}'::jsonb)`,
      [userId]
    );
    await client.query(
      `INSERT INTO identity.user_goals_profile (user_id)
       VALUES ($1)`,
      [userId]
    );
    await client.query('COMMIT');
    pendingSignups.delete(normalized);
    return res.json({ verified: true, accountCreated: true, email: normalized });
  } catch (err: unknown) {
    await client.query('ROLLBACK').catch(() => undefined);
    const pgCode = (err as { code?: string })?.code;
    if (pgCode === '23505') {
      pendingSignups.delete(normalized);
      return res.status(409).json({ verified: false, error: 'An account with this email already exists. Please sign in.' });
    }
    return res.status(500).json({ verified: false, error: 'Could not create account.' });
  } finally {
    client.release();
  }
});

// ── Real Login against Neon Postgres (never signs in non-existent accounts!) ──
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const normalized = email.trim().toLowerCase();
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) {
    return res.status(503).json({ error: 'Database unavailable. Please try again shortly.' });
  }

  try {
    const userRes = await pool.query<{
      id: string;
      email: string;
      password_hash: string;
      email_verified: boolean;
      last_login_at: string | null;
    }>(
      `SELECT id, email, password_hash, email_verified, last_login_at
       FROM identity.users
       WHERE email = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [normalized]
    );
    if (!userRes.rowCount || userRes.rowCount === 0) {
      return res.status(401).json({ error: 'No account found for this email. Please sign up first.' });
    }
    const user = userRes.rows[0];
    if (!user.email_verified) {
      return res.status(403).json({ error: 'Email not verified. Please sign up again and complete Gmail verification.' });
    }
    const passwordOk = await bcrypt.compare(password, user.password_hash);
    if (!passwordOk) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_user_id', $1, false)`, [user.id]);
      await client.query(`UPDATE identity.users SET last_login_at = now(), updated_at = now() WHERE id = $1`, [user.id]);
      const profRes = await client.query<{ display_name: string; avatar_url: string | null; timezone: string }>(
        `SELECT display_name, avatar_url, timezone FROM identity.user_profiles WHERE user_id = $1`,
        [user.id]
      );
      const prefRes = await client.query<{
        theme: string;
        reduced_motion: boolean;
        ai_tone: string;
        ai_orb_visible: boolean;
        metadata: Record<string, unknown>;
      }>(
        `SELECT theme, reduced_motion, ai_tone, ai_orb_visible, metadata FROM identity.user_preferences WHERE user_id = $1`,
        [user.id]
      );
      const goalRes = await client.query<{
        primary_focus: string | null;
        daily_study_target: number;
        daily_water_ml: number;
      }>(
        `SELECT primary_focus, daily_study_target, daily_water_ml FROM identity.user_goals_profile WHERE user_id = $1`,
        [user.id]
      );

      const meta = (prefRes.rows[0]?.metadata ?? {}) as Record<string, unknown>;
      const securityMeta = (meta.security ?? {}) as {
        mfaEnabled?: boolean;
        mfaSecret?: string | null;
        recoveryCodes?: string[];
      };

      // If MFA is enabled for this account, require 6-digit TOTP or recovery code before issuing JWT
      if (securityMeta.mfaEnabled && securityMeta.mfaSecret) {
        return res.json({
          ok: true,
          mfaRequired: true,
          email: user.email,
        });
      }

      const isFirstLogin = user.last_login_at === null;
      const token = jwt.sign({ sub: user.id, email: user.email }, env.JWT_SECRET, { expiresIn: '7d' });
      const devInfo = parseDeviceFromUa(req.headers['user-agent']);

      // Persist real active device & session in Neon Postgres
      const devRes = await client.query<{ id: string }>(
        `INSERT INTO identity.devices (user_id, device_name, platform, last_seen_at)
         VALUES ($1, $2, $3, now())
         RETURNING id`,
        [user.id, devInfo.name, devInfo.platform]
      );
      await client.query(
        `INSERT INTO identity.user_sessions (user_id, device_id, refresh_token_hash, user_agent, expires_at)
         VALUES ($1, $2, $3, $4, now() + interval '7 days')`,
        [user.id, devRes.rows[0].id, hashToken(token), String(req.headers['user-agent'] || '').slice(0, 300)]
      );

      // Send one-time welcome email on the user's very first login
      const displayName = profRes.rows[0]?.display_name ?? 'User';
      if (isFirstLogin) {
        void sendWelcomeEmail(user.email, displayName);
      }

      return res.json({
        ok: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          displayName,
          avatarUrl: profRes.rows[0]?.avatar_url ?? null,
          timezone: profRes.rows[0]?.timezone ?? 'UTC',
          onboardingCompleted: Boolean(meta.onboardingCompleted),
          preferences: {
            theme: prefRes.rows[0]?.theme === 'light' ? 'light' : 'dark',
            reducedMotion: Boolean(prefRes.rows[0]?.reduced_motion),
            aiTone: prefRes.rows[0]?.ai_tone ?? 'calm_supportive',
            aiOrbVisible: prefRes.rows[0]?.ai_orb_visible ?? true,
            primaryFocus: goalRes.rows[0]?.primary_focus ?? 'Build consistent daily habits',
            dailyStudyTargetMin: goalRes.rows[0]?.daily_study_target ?? 180,
            dailyWaterTargetMl: goalRes.rows[0]?.daily_water_ml ?? 2500,
            ...meta,
          },
        },
      });
    } finally {
      client.release();
    }
  } catch {
    return res.status(500).json({ error: 'Login failed due to a server error.' });
  }
});

// ── Step 2 of Login when MFA is enabled (TOTP or one-time recovery code) ──
app.post('/api/auth/login/mfa', async (req, res) => {
  const { email, password, code } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || typeof code !== 'string') {
    return res.status(400).json({ error: 'Email, password, and 6-digit MFA code are required.' });
  }
  const normalized = email.trim().toLowerCase();
  const cleanedCode = code.trim().toUpperCase();
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) {
    return res.status(503).json({ error: 'Database unavailable.' });
  }

  try {
    const userRes = await pool.query<{
      id: string;
      email: string;
      password_hash: string;
      email_verified: boolean;
      last_login_at: string | null;
    }>(
      `SELECT id, email, password_hash, email_verified, last_login_at
       FROM identity.users
       WHERE email = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [normalized]
    );
    if (!userRes.rowCount || userRes.rowCount === 0) {
      return res.status(401).json({ error: 'No account found for this email.' });
    }
    const user = userRes.rows[0];
    const passwordOk = await bcrypt.compare(password, user.password_hash);
    if (!passwordOk) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_user_id', $1, false)`, [user.id]);
      const prefRes = await client.query<{
        theme: string;
        reduced_motion: boolean;
        ai_tone: string;
        ai_orb_visible: boolean;
        metadata: Record<string, unknown>;
      }>(
        `SELECT theme, reduced_motion, ai_tone, ai_orb_visible, metadata FROM identity.user_preferences WHERE user_id = $1`,
        [user.id]
      );
      const meta = (prefRes.rows[0]?.metadata ?? {}) as Record<string, unknown>;
      const sec = (meta.security ?? {}) as {
        mfaEnabled?: boolean;
        mfaSecret?: string | null;
        recoveryCodes?: string[];
      };

      if (!sec.mfaEnabled || !sec.mfaSecret) {
        return res.status(400).json({ error: 'MFA is not enabled for this account.' });
      }

      const totpOk = verifyTotpCode(sec.mfaSecret, cleanedCode);
      const recoveryCodes = Array.isArray(sec.recoveryCodes) ? sec.recoveryCodes : [];
      const recoveryIdx = recoveryCodes.findIndex((r) => r.toUpperCase() === cleanedCode);

      if (!totpOk && recoveryIdx === -1) {
        return res.status(401).json({ error: 'Invalid 6-digit authenticator code or recovery code.' });
      }

      // Consume recovery code if used
      if (!totpOk && recoveryIdx !== -1) {
        const nextCodes = recoveryCodes.filter((_, idx) => idx !== recoveryIdx);
        const nextMeta = { ...meta, security: { ...sec, recoveryCodes: nextCodes } };
        await client.query(
          `UPDATE identity.user_preferences SET metadata = $2::jsonb, updated_at = now() WHERE user_id = $1`,
          [user.id, JSON.stringify(nextMeta)]
        );
      }

      const isFirstLogin = user.last_login_at === null;
      await client.query(`UPDATE identity.users SET last_login_at = now(), updated_at = now() WHERE id = $1`, [user.id]);
      const profRes = await client.query<{ display_name: string; avatar_url: string | null; timezone: string }>(
        `SELECT display_name, avatar_url, timezone FROM identity.user_profiles WHERE user_id = $1`,
        [user.id]
      );
      const goalRes = await client.query<{
        primary_focus: string | null;
        daily_study_target: number;
        daily_water_ml: number;
      }>(
        `SELECT primary_focus, daily_study_target, daily_water_ml FROM identity.user_goals_profile WHERE user_id = $1`,
        [user.id]
      );

      const token = jwt.sign({ sub: user.id, email: user.email }, env.JWT_SECRET, { expiresIn: '7d' });
      const devInfo = parseDeviceFromUa(req.headers['user-agent']);
      const devRes = await client.query<{ id: string }>(
        `INSERT INTO identity.devices (user_id, device_name, platform, last_seen_at)
         VALUES ($1, $2, $3, now())
         RETURNING id`,
        [user.id, devInfo.name, devInfo.platform]
      );
      await client.query(
        `INSERT INTO identity.user_sessions (user_id, device_id, refresh_token_hash, user_agent, expires_at)
         VALUES ($1, $2, $3, $4, now() + interval '7 days')`,
        [user.id, devRes.rows[0].id, hashToken(token), String(req.headers['user-agent'] || '').slice(0, 300)]
      );

      const displayName = profRes.rows[0]?.display_name ?? 'User';
      if (isFirstLogin) {
        void sendWelcomeEmail(user.email, displayName);
      }

      return res.json({
        ok: true,
        token,
        recoveryCodeUsed: !totpOk && recoveryIdx !== -1,
        user: {
          id: user.id,
          email: user.email,
          displayName,
          avatarUrl: profRes.rows[0]?.avatar_url ?? null,
          timezone: profRes.rows[0]?.timezone ?? 'UTC',
          onboardingCompleted: Boolean(meta.onboardingCompleted),
          preferences: {
            theme: prefRes.rows[0]?.theme === 'light' ? 'light' : 'dark',
            reducedMotion: Boolean(prefRes.rows[0]?.reduced_motion),
            aiTone: prefRes.rows[0]?.ai_tone ?? 'calm_supportive',
            aiOrbVisible: prefRes.rows[0]?.ai_orb_visible ?? true,
            primaryFocus: goalRes.rows[0]?.primary_focus ?? 'Build consistent daily habits',
            dailyStudyTargetMin: goalRes.rows[0]?.daily_study_target ?? 180,
            dailyWaterTargetMl: goalRes.rows[0]?.daily_water_ml ?? 2500,
            ...meta,
          },
        },
      });
    } finally {
      client.release();
    }
  } catch {
    return res.status(500).json({ error: 'MFA verification failed.' });
  }
});

// ── Real Active Devices & Session Revocation (Neon Postgres) ──
app.get('/api/auth/devices', async (req, res) => {
  const auth = getBearerUser(req);
  if (!auth) return res.status(401).json({ error: 'Authentication required.' });
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) return res.status(503).json({ sessions: [] });

  const client = await pool.connect();
  try {
    await client.query(`SELECT set_config('app.current_user_id', $1, false)`, [auth.userId]);
    const rows = await client.query<{
      session_id: string;
      device_name: string | null;
      platform: string | null;
      refresh_token_hash: string;
      created_at: string;
      last_seen_at: string | null;
    }>(
      `SELECT s.id AS session_id, d.device_name, d.platform, s.refresh_token_hash, s.created_at, d.last_seen_at
       FROM identity.user_sessions s
       LEFT JOIN identity.devices d ON d.id = s.device_id
       WHERE s.user_id = $1 AND s.revoked_at IS NULL AND s.expires_at > now()
       ORDER BY s.created_at DESC
       LIMIT 20`,
      [auth.userId]
    );
    return res.json({
      sessions: rows.rows.map((r) => ({
        id: r.session_id,
        name: r.device_name || 'Web Browser',
        kind: r.platform === 'ios' || r.platform === 'android' ? 'mobile' : 'desktop',
        lastActive: r.last_seen_at || r.created_at,
        isCurrent: r.refresh_token_hash === auth.tokenHash,
      })),
    });
  } finally {
    client.release();
  }
});

app.delete('/api/auth/devices/:sessionId', async (req, res) => {
  const auth = getBearerUser(req);
  if (!auth) return res.status(401).json({ error: 'Authentication required.' });
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) return res.status(503).json({ error: 'Database unavailable.' });

  const client = await pool.connect();
  try {
    await client.query(`SELECT set_config('app.current_user_id', $1, false)`, [auth.userId]);
    await client.query(
      `UPDATE identity.user_sessions SET revoked_at = now()
       WHERE id = $1 AND user_id = $2`,
      [req.params.sessionId, auth.userId]
    );
    return res.json({ revoked: true });
  } finally {
    client.release();
  }
});

app.post('/api/auth/devices/revoke-others', async (req, res) => {
  const auth = getBearerUser(req);
  if (!auth) return res.status(401).json({ error: 'Authentication required.' });
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) return res.status(503).json({ error: 'Database unavailable.' });

  const client = await pool.connect();
  try {
    await client.query(`SELECT set_config('app.current_user_id', $1, false)`, [auth.userId]);
    await client.query(
      `UPDATE identity.user_sessions SET revoked_at = now()
       WHERE user_id = $1 AND refresh_token_hash <> $2 AND revoked_at IS NULL`,
      [auth.userId, auth.tokenHash]
    );
    return res.json({ revokedOthers: true });
  } finally {
    client.release();
  }
});

// ── Change Password (verified against Neon Postgres) ──
app.post('/api/auth/change-password', async (req, res) => {
  const auth = getBearerUser(req);
  if (!auth) return res.status(401).json({ error: 'Authentication required.' });
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ error: 'Current password and a new password (min 8 characters) are required.' });
  }
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) return res.status(503).json({ error: 'Database unavailable.' });

  const client = await pool.connect();
  try {
    await client.query(`SELECT set_config('app.current_user_id', $1, false)`, [auth.userId]);
    const row = await client.query<{ password_hash: string }>(
      `SELECT password_hash FROM identity.users WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
      [auth.userId]
    );
    if (!row.rowCount) return res.status(404).json({ error: 'Account not found.' });
    const ok = await bcrypt.compare(currentPassword, row.rows[0].password_hash);
    if (!ok) return res.status(401).json({ error: 'Current password is incorrect.' });

    const nextHash = await bcrypt.hash(newPassword, 10);
    await client.query(
      `UPDATE identity.users SET password_hash = $2, updated_at = now() WHERE id = $1`,
      [auth.userId, nextHash]
    );
    return res.json({ updated: true });
  } finally {
    client.release();
  }
});

// ── Permanently Delete Account (cascades all user rows in Neon Postgres) ──
app.delete('/api/auth/account', async (req, res) => {
  const auth = getBearerUser(req);
  if (!auth) return res.status(401).json({ error: 'Authentication required.' });
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) return res.status(503).json({ error: 'Database unavailable.' });

  const client = await pool.connect();
  try {
    await client.query(`SELECT set_config('app.current_user_id', $1, false)`, [auth.userId]);
    await client.query(`DELETE FROM identity.users WHERE id = $1`, [auth.userId]);
    return res.json({ deleted: true });
  } catch {
    return res.status(500).json({ error: 'Failed to delete account.' });
  } finally {
    client.release();
  }
});

// ── Sync profile, onboarding & preferences into Neon Postgres ──
app.put('/api/profile/sync', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!bearer) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  let userId = '';
  try {
    const decoded = jwt.verify(bearer, env.JWT_SECRET) as { sub?: string };
    if (!decoded.sub) throw new Error('Invalid token');
    userId = decoded.sub;
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }

  const p = (req.body?.preferences ?? {}) as Record<string, unknown>;
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) {
    return res.status(503).json({ synced: false, error: 'Database unavailable.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userId]);

    await client.query(
      `INSERT INTO identity.user_profiles (user_id, display_name, avatar_url, timezone, updated_at)
       VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (user_id) DO UPDATE SET
         display_name = COALESCE(NULLIF($2, ''), identity.user_profiles.display_name),
         avatar_url = COALESCE($3, identity.user_profiles.avatar_url),
         timezone = COALESCE(NULLIF($4, ''), identity.user_profiles.timezone),
         updated_at = now()`,
      [
        userId,
        typeof p.displayName === 'string' ? p.displayName : 'User',
        typeof p.avatarUrl === 'string' ? p.avatarUrl : null,
        typeof p.timezone === 'string' ? p.timezone : 'UTC',
      ]
    );

    const {
      theme,
      reducedMotion,
      aiTone,
      aiOrbVisible,
      primaryFocus,
      dailyStudyTargetMin,
      dailyWaterTargetMl,
      displayName: _dn,
      email: _em,
      avatarUrl: _av,
      timezone: _tz,
      ...metadata
    } = p;

    await client.query(
      `INSERT INTO identity.user_preferences (user_id, theme, reduced_motion, ai_tone, ai_orb_visible, metadata, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, now())
       ON CONFLICT (user_id) DO UPDATE SET
         theme = EXCLUDED.theme,
         reduced_motion = EXCLUDED.reduced_motion,
         ai_tone = EXCLUDED.ai_tone,
         ai_orb_visible = EXCLUDED.ai_orb_visible,
         metadata = identity.user_preferences.metadata || EXCLUDED.metadata,
         updated_at = now()`,
      [
        userId,
        theme === 'light' ? 'light' : 'dark',
        Boolean(reducedMotion),
        ['calm_supportive', 'concise_direct', 'analytical', 'warm_conversational'].includes(String(aiTone))
          ? String(aiTone)
          : 'calm_supportive',
        aiOrbVisible === undefined ? true : Boolean(aiOrbVisible),
        JSON.stringify(metadata),
      ]
    );

    await client.query(
      `INSERT INTO identity.user_goals_profile (user_id, primary_focus, daily_study_target, daily_water_ml, updated_at)
       VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (user_id) DO UPDATE SET
         primary_focus = EXCLUDED.primary_focus,
         daily_study_target = EXCLUDED.daily_study_target,
         daily_water_ml = EXCLUDED.daily_water_ml,
         updated_at = now()`,
      [
        userId,
        typeof primaryFocus === 'string' ? primaryFocus : null,
        Number.isFinite(Number(dailyStudyTargetMin)) ? Math.max(0, Number(dailyStudyTargetMin)) : 180,
        Number.isFinite(Number(dailyWaterTargetMl)) ? Math.max(0, Number(dailyWaterTargetMl)) : 2500,
      ]
    );

    await client.query('COMMIT');
    return res.json({ synced: true });
  } catch {
    await client.query('ROLLBACK').catch(() => undefined);
    return res.status(500).json({ synced: false, error: 'Failed to sync profile.' });
  } finally {
    client.release();
  }
});

// Validate email + block disposable/fake domains
app.post('/api/auth/validate-email', (req, res) => {
  const { email, requireGmail = true } = req.body ?? {};
  if (typeof email !== 'string') {
    return res.status(400).json({ valid: false, reason: 'Email is required.' });
  }
  return res.json(validateSignupEmail(email, Boolean(requireGmail)));
});

// Send Gmail OTP (uses real Gmail SMTP via Nodemailer when configured)
app.post('/api/auth/send-otp', async (req, res) => {
  const { email, turnstileToken, isResend = false } = req.body ?? {};
  if (typeof email !== 'string') {
    return res.status(400).json({ error: 'Email is required.' });
  }
  const emailCheck = validateSignupEmail(email, true);
  if (!emailCheck.valid) {
    return res.status(400).json({ error: emailCheck.reason });
  }

  const normalized = email.trim().toLowerCase();
  const hasActiveOtp = devOtpStore.has(normalized);

  // Server-side Turnstile verification (skipped on resend when user already verified once)
  if (process.env.TURNSTILE_SECRET_KEY && !(isResend && hasActiveOtp)) {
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
  devOtpStore.set(normalized, {
    hash: hashOtp(code, salt),
    salt,
    expiresAt: Date.now() + 5 * 60_000,
    attempts: 0,
  });

  const smtpUser = process.env.GMAIL_SMTP_USER?.trim();
  const smtpPass = process.env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s+/g, '').trim();
  const fromName = process.env.GMAIL_FROM_NAME?.trim() || 'LIFELINE Security';
  const smtpConfigured = Boolean(smtpUser && smtpPass);

  if (smtpConfigured && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: `"${fromName}" <${smtpUser}>`,
        to: normalized,
        subject: `${code} is your LIFELINE verification code`,
        text: `Your LIFELINE 6-digit verification code is: ${code}\n\nThis code expires in 5 minutes. If you didn't request this, you can safely ignore this email.`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;background:#05080f;color:#e6f1ff;padding:28px;border-radius:16px;max-width:480px;margin:0 auto;">
            <div style="font-size:12px;letter-spacing:0.18em;color:#22d3ee;text-transform:uppercase;font-weight:700;">LIFELINE</div>
            <h2 style="margin:10px 0 6px;font-size:20px;color:#ffffff;">Your verification code</h2>
            <p style="margin:0 0 18px;font-size:14px;color:#a0b2c6;line-height:1.5;">
              Enter this 6-digit code to finish signing in. It expires in <strong>5 minutes</strong>.
            </p>
            <div style="font-family:monospace;font-size:32px;font-weight:800;letter-spacing:0.25em;color:#22d3ee;background:#0b1322;border:1px solid #1e2f4a;border-radius:12px;padding:16px;text-align:center;">
              ${code}
            </div>
            <p style="margin:18px 0 0;font-size:12px;color:#6b7f95;">
              If you didn't request this code, you can safely ignore this email.
            </p>
          </div>
        `,
      });
    } catch (err) {
      console.error('[smtp-error]', err instanceof Error ? err.message : 'Gmail SMTP send failed');
      return res.status(502).json({
        error: 'Failed to send Gmail OTP. Check GMAIL_SMTP_USER and GMAIL_SMTP_APP_PASSWORD in backend/.env.',
      });
    }
  }

  return res.json({
    sent: true,
    deliveryMode: smtpConfigured ? 'gmail_smtp' : 'dev_preview',
    expiresInSeconds: 300,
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

// ── Cloudinary Avatar Upload & Neon Postgres Sync ──
const optimizeCloudinaryUrl = (secureUrl: string) =>
  secureUrl.replace('/image/upload/', '/image/upload/w_400,h_400,c_fill,g_face,q_auto,f_auto/');

async function upsertAvatarInNeon(email: string, displayName: string, avatarUrl: string | null) {
  const normalized = email.trim().toLowerCase();
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) {
    return { synced: false, reason: 'Database unavailable.' };
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const userRes = await client.query<{ id: string }>(
      `INSERT INTO identity.users (email, password_hash, email_verified)
       VALUES ($1, $2, FALSE)
       ON CONFLICT (email) DO UPDATE SET updated_at = now()
       RETURNING id`,
      [normalized, 'avatar-sync-placeholder']
    );
    const userId = userRes.rows[0].id;
    await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userId]);
    await client.query(
      `INSERT INTO identity.user_profiles (user_id, display_name, avatar_url, updated_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (user_id) DO UPDATE SET
         avatar_url = EXCLUDED.avatar_url,
         display_name = COALESCE(NULLIF(EXCLUDED.display_name, ''), identity.user_profiles.display_name),
         updated_at = now()`,
      [userId, displayName.trim() || 'User', avatarUrl]
    );
    await client.query('COMMIT');
    return { synced: true, userId };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

app.post('/api/media/avatar', express.json({ limit: '8mb' }), async (req, res) => {
  const { email, displayName = 'User', imageDataUrl, avatarUrl } = req.body ?? {};
  if (typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ error: 'Valid email is required to sync avatar.' });
  }

  let finalUrl: string | null = typeof avatarUrl === 'string' && avatarUrl.trim() ? avatarUrl.trim() : null;
  let source: 'cloudinary' | 'url' | 'local' = finalUrl ? 'url' : 'local';

  // If raw image data is sent and backend Cloudinary is configured, upload securely server-side.
  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = env.CLOUDINARY_API_SECRET?.trim();
  const uploadPreset = env.CLOUDINARY_UPLOAD_PRESET?.trim();
  const folder = env.CLOUDINARY_FOLDER || 'lifeline/avatars';

  if (typeof imageDataUrl === 'string' && imageDataUrl.startsWith('data:image/')) {
    if (cloudName && apiKey && apiSecret) {
      // Signed upload (recommended: API secret never leaves the server)
      try {
        const timestamp = Math.floor(Date.now() / 1000);
        const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
        const signature = crypto
          .createHash('sha1')
          .update(`${paramsToSign}${apiSecret}`)
          .digest('hex');

        const formData = new FormData();
        formData.append('file', imageDataUrl);
        formData.append('api_key', apiKey);
        formData.append('timestamp', String(timestamp));
        formData.append('folder', folder);
        formData.append('signature', signature);

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
          { method: 'POST', body: formData }
        );
        if (!uploadRes.ok) {
          return res.status(502).json({ error: `Cloudinary signed upload failed (${uploadRes.status}).` });
        }
        const uploadData = (await uploadRes.json()) as { secure_url?: string };
        if (uploadData.secure_url) {
          finalUrl = optimizeCloudinaryUrl(uploadData.secure_url);
          source = 'cloudinary';
        }
      } catch {
        return res.status(502).json({ error: 'Failed to reach Cloudinary.' });
      }
    } else if (cloudName && uploadPreset) {
      // Optional unsigned preset fallback
      try {
        const formData = new FormData();
        formData.append('file', imageDataUrl);
        formData.append('upload_preset', uploadPreset);
        formData.append('folder', folder);

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
          { method: 'POST', body: formData }
        );
        if (!uploadRes.ok) {
          return res.status(502).json({ error: `Cloudinary upload failed (${uploadRes.status}).` });
        }
        const uploadData = (await uploadRes.json()) as { secure_url?: string };
        if (uploadData.secure_url) {
          finalUrl = optimizeCloudinaryUrl(uploadData.secure_url);
          source = 'cloudinary';
        }
      } catch {
        return res.status(502).json({ error: 'Failed to reach Cloudinary.' });
      }
    } else {
      finalUrl = imageDataUrl;
      source = 'local';
    }
  }

  try {
    const syncResult = await upsertAvatarInNeon(email, displayName, finalUrl);
    return res.json({
      url: finalUrl,
      source,
      syncedToNeon: syncResult.synced,
      cloudinaryMode:
        cloudName && apiKey && apiSecret
          ? 'signed'
          : cloudName && uploadPreset
            ? 'unsigned'
            : 'unconfigured',
    });
  } catch {
    return res.status(500).json({ error: 'Failed to save avatar URL to Neon database.' });
  }
});

app.get('/api/media/avatar', async (req, res) => {
  const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
  if (!email) return res.status(400).json({ error: 'email query parameter is required.' });
  const db = await checkDatabaseHealth();
  if (!db.connected || !pool) {
    return res.status(503).json({ avatarUrl: null, synced: false });
  }
  try {
    const result = await pool.query<{ avatar_url: string | null }>(
      `SELECT p.avatar_url
       FROM identity.users u
       LEFT JOIN identity.user_profiles p ON p.user_id = u.id
       WHERE u.email = $1
       LIMIT 1`,
      [email]
    );
    return res.json({ avatarUrl: result.rows[0]?.avatar_url ?? null, synced: true });
  } catch {
    return res.status(500).json({ avatarUrl: null, synced: false });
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

export default app;

// Only start the standalone HTTP listener outside Vercel serverless runtime
if (!process.env.VERCEL) {
  app.listen(env.PORT, () => {
    console.log(`[LIFELINE API] listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
}
