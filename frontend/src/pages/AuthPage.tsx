import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { apiUrl } from '@/lib/api';
import { generateSixDigitOtp, validateEmailAddress } from '@/lib/authSecurity';
import { TurnstileWidget } from '@/components/TurnstileWidget';
import { AuthCinemaCanvas } from '@/components/AuthCinemaCanvas';

type AuthStep = 'credentials' | 'otp' | 'mfa';

const TURNSTILE_CONFIGURED = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY);
const STAGE_EASE = [0.76, 0, 0.24, 1] as const;

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { state, setAppView, completeAuth, notify } = useLifeline();

  const [step, setStep] = useState<AuthStep>('credentials');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [expectedOtp, setExpectedOtp] = useState('');
  const [devPreviewCode, setDevPreviewCode] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isSignup = mode === 'signup';
  const emailCheck = validateEmailAddress(email, { requireGmail: true });

  useEffect(() => {
    setStep('credentials');
    setError(null);
    setOtpInput('');
    setMfaCode('');
  }, [mode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const switchMode = (target: 'login' | 'signup') => {
    if (target === mode) return;
    setAppView(target);
  };

  const sendOtp = async (isResend = false) => {
    setError(null);
    const check = validateEmailAddress(email, { requireGmail: true });
    if (!check.valid) {
      setError(check.reason ?? 'Please enter a valid @gmail.com address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    // ── LOGIN: Strictly verify account & password against Neon Postgres ──
    if (mode === 'login') {
      setLoading(true);
      try {
        const res = await fetch(apiUrl('/api/auth/login'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          mfaRequired?: boolean;
          token?: string;
          error?: string;
          user?: {
            email: string;
            displayName: string;
            avatarUrl?: string | null;
            onboardingCompleted?: boolean;
            preferences?: Record<string, unknown>;
          };
        };
        if (!res.ok || !data.ok) {
          setError(data.error || 'No account found or incorrect password.');
          setLoading(false);
          return;
        }
        if (data.mfaRequired) {
          setMfaCode('');
          setStep('mfa');
          setLoading(false);
          notify('Enter your 6-digit authenticator code', 'info');
          return;
        }
        if (!data.user) {
          setError('Unexpected server response.');
          setLoading(false);
          return;
        }
        setLoading(false);
        completeAuth(data.user.email, data.user.displayName, {
          token: data.token,
          onboardingCompleted: Boolean(data.user.onboardingCompleted),
          avatarUrl: data.user.avatarUrl ?? null,
          preferences: data.user.preferences,
        });
      } catch {
        setError('Cannot reach the server. Please make sure the backend is running.');
        setLoading(false);
      }
      return;
    }

    // ── SIGNUP: Hold temporarily on server & send Gmail OTP (NO DB row until verified!) ──
    if (!isResend && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isResend && TURNSTILE_CONFIGURED && !turnstileToken) {
      setError('Please complete the Cloudflare Turnstile verification first.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/signup/start'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          turnstileToken,
          isResend,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        devPreviewCode?: string;
        deliveryMode?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Could not start signup.');
        setLoading(false);
        return;
      }
      setDevPreviewCode(data.devPreviewCode ?? null);
      setExpectedOtp(data.devPreviewCode ?? '');
      setOtpInput('');
      setStep('otp');
      setCooldown(45);
      notify(
        data.deliveryMode === 'gmail_smtp'
          ? isResend
            ? 'New 6-digit verification code sent to your Gmail!'
            : '6-digit verification code sent to your Gmail!'
          : 'Dev preview code generated (Gmail SMTP not configured)',
        data.deliveryMode === 'gmail_smtp' ? 'success' : 'info'
      );
      setLoading(false);
    } catch {
      setError('Cannot reach the server. Please make sure the backend is running.');
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = otpInput.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setError('Enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/signup/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: cleaned }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        verified?: boolean;
        accountCreated?: boolean;
        error?: string;
      };
      if (!res.ok || !data.verified) {
        setError(data.error || 'Incorrect verification code.');
        setLoading(false);
        return;
      }
      // Account is NOW created in Neon Postgres -> redirect to Login page!
      setLoading(false);
      setOtpInput('');
      setExpectedOtp('');
      setDevPreviewCode(null);
      setPassword('');
      setStep('credentials');
      notify('Account created & verified! Please sign in.', 'success');
      setAppView('login');
    } catch {
      setError('Cannot reach the server to verify your code. Please try again.');
      setLoading(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = mfaCode.trim().toUpperCase();
    if (!/^\d{6}$/.test(cleaned) && cleaned.length < 6) {
      setError('Enter a valid 6-digit authenticator code or one of your recovery codes.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/login/mfa'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password, code: cleaned }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        recoveryCodeUsed?: boolean;
        error?: string;
        user?: {
          email: string;
          displayName: string;
          avatarUrl?: string | null;
          onboardingCompleted?: boolean;
          preferences?: Record<string, unknown>;
        };
      };
      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || 'Invalid authenticator or recovery code.');
        setLoading(false);
        return;
      }
      setLoading(false);
      if (data.recoveryCodeUsed) {
        notify('Signed in with recovery code (now consumed)', 'info');
      }
      completeAuth(data.user.email, data.user.displayName, {
        token: data.token,
        onboardingCompleted: Boolean(data.user.onboardingCompleted),
        avatarUrl: data.user.avatarUrl ?? null,
        preferences: data.user.preferences,
      });
    } catch {
      setError('Cannot reach the server to verify MFA. Please try again.');
      setLoading(false);
    }
  };

  const renderFormContent = (panelMode: 'login' | 'signup') => {
    const isActivePanel = panelMode === mode;
    const title =
      step === 'otp' && isActivePanel
        ? 'Verify code'
        : step === 'mfa' && isActivePanel
          ? 'Two-factor check'
          : panelMode === 'signup'
            ? 'Create account'
            : 'Sign in';

    return (
      <div className="w-full max-w-[400px] mx-auto space-y-6 py-10">
        <div className="space-y-2">
          <h1 className="font-hero font-extrabold text-[clamp(2rem,3vw,2.6rem)] leading-[1.06] tracking-tight text-white">
            {title}
          </h1>
          <p className="text-sm text-white/55">
            {step === 'otp' && isActivePanel
              ? `Enter the 6-digit code sent to ${email}`
              : step === 'mfa' && isActivePanel
                ? 'Enter your authenticator or recovery code.'
                : panelMode === 'signup'
                  ? 'Start with your Gmail address.'
                  : 'Enter your details to continue.'}
          </p>
        </div>

        <div className="space-y-5">
          {isActivePanel && error && (
            <div className="p-3.5 rounded-2xl bg-rose/10 border border-rose/30 flex items-start gap-2.5 text-xs text-rose">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {(!isActivePanel || step === 'credentials') && (
              <motion.form
                key={`${panelMode}-credentials`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendOtp();
                }}
                className="space-y-4"
              >
                {panelMode === 'signup' && (
                  <div>
                    <label className="text-xs text-white/70 block mb-1.5">Full Name</label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Your name"
                      className="lifeline-input"
                    />
                  </div>
                )}

                <div>
                  <label className="text-xs text-white/70 block mb-1.5">Gmail Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      className="lifeline-input pl-10"
                    />
                  </div>
                  {isActivePanel && email && (
                    <div className="mt-1.5 flex items-center justify-between text-[11px]">
                      {emailCheck.valid ? (
                        <span className="text-mint inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Valid Gmail
                        </span>
                      ) : (
                        <span className="text-rose">{emailCheck.reason}</span>
                      )}
                      {emailCheck.suggestion && (
                        <button
                          type="button"
                          onClick={() => setEmail(emailCheck.suggestion!)}
                          className="text-cyan hover:underline"
                        >
                          Use {emailCheck.suggestion}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs text-white/70 block mb-1.5">Password</label>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="lifeline-input"
                  />
                </div>

                {isActivePanel && (
                  <TurnstileWidget
                    onVerify={(tok) => setTurnstileToken(tok)}
                    onExpire={() => setTurnstileToken('')}
                  />
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full lifeline-btn-primary py-3.5 mt-1"
                >
                  {loading ? 'Sending code…' : 'Continue'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.form>
            )}

            {isActivePanel && step === 'otp' && (
              <motion.form
                key={`${panelMode}-otp`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                onSubmit={handleVerifyOtp}
                className="space-y-4"
              >
                {devPreviewCode && (
                  <div className="p-3.5 rounded-2xl bg-cyan/10 border border-cyan/25 text-xs">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-cyan mb-1">
                      Dev preview code
                    </div>
                    <div className="font-mono font-bold text-white tracking-[0.22em]">
                      {devPreviewCode}
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs text-white/70 block mb-1.5">6-Digit OTP</label>
                  <input
                    autoFocus
                    required
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="lifeline-input text-center font-mono text-2xl tracking-[0.45em]"
                  />
                </div>

                <button type="submit" className="w-full lifeline-btn-primary py-3.5">
                  Verify &amp; Continue <ShieldCheck className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-between text-xs text-white/55">
                  <button
                    type="button"
                    onClick={() => setStep('credentials')}
                    className="hover:text-white transition-colors"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={() => void sendOtp(true)}
                    className="text-cyan disabled:opacity-40"
                  >
                    {loading ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                  </button>
                </div>
              </motion.form>
            )}

            {isActivePanel && step === 'mfa' && (
              <motion.form
                key={`${panelMode}-mfa`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                onSubmit={handleVerifyMfa}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 text-xs text-violet">
                  <KeyRound className="w-4 h-4" />
                  <span>Enter the 6-digit code from your authenticator app or a recovery code.</span>
                </div>
                <input
                  autoFocus
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="000000 or XXXX-XXXX"
                  className="lifeline-input text-center font-mono text-lg tracking-[0.2em]"
                />
                <button type="submit" className="w-full lifeline-btn-primary py-3.5">
                  Verify &amp; Sign In
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="pt-4 border-t border-white/10 text-xs text-white/55">
            {panelMode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-white font-semibold hover:text-cyan transition-colors"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="text-white font-semibold hover:text-cyan transition-colors"
                >
                  Sign up
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="force-dark min-h-screen w-full bg-[#05060c] text-white relative overflow-hidden">
      {/* Floating pill navbar matching LandingPage (no auth buttons during auth phase) */}
      <header className="fixed top-3 inset-x-3 z-50 mx-auto max-w-5xl flex items-center justify-center rounded-full border border-white/15 bg-black/50 backdrop-blur-xl px-5 py-2.5">
        <button
          onClick={() => setAppView('landing')}
          className="font-hero font-bold tracking-widest text-white hover:opacity-85 transition-opacity"
        >
          LIFELINE
        </button>
      </header>

      {/* DESKTOP: 150vw Panoramic Sliding Stage */}
      <div className="hidden lg:block w-screen h-screen overflow-hidden">
        <motion.div
          animate={{ x: isSignup ? '-50vw' : '0vw' }}
          transition={{ duration: 1.0, ease: STAGE_EASE }}
          className="flex w-[150vw] h-full will-change-transform"
        >
          {/* Left Panel: Sign In Form */}
          <section
            aria-hidden={isSignup}
            className={`w-[50vw] h-full shrink-0 overflow-y-auto flex items-center justify-center px-12 xl:px-20 bg-[#05060c] transition-opacity duration-500 ${
              isSignup ? 'opacity-20 pointer-events-none' : 'opacity-100'
            }`}
          >
            {renderFormContent('login')}
          </section>

          {/* Center Panel: Clean Atmospheric Lighting & Typography */}
          <section className="w-[50vw] h-full shrink-0 relative border-x border-white/[0.08]">
            <AuthCinemaCanvas mode={mode} />
          </section>

          {/* Right Panel: Sign Up Form */}
          <section
            aria-hidden={!isSignup}
            className={`w-[50vw] h-full shrink-0 overflow-y-auto flex items-center justify-center px-12 xl:px-20 bg-[#05060c] transition-opacity duration-500 ${
              !isSignup ? 'opacity-20 pointer-events-none' : 'opacity-100'
            }`}
          >
            {renderFormContent('signup')}
          </section>
        </motion.div>
      </div>

      {/* MOBILE & TABLET */}
      <div className="lg:hidden min-h-screen flex flex-col">
        <div className="h-[260px] sm:h-[300px] w-full shrink-0 border-b border-white/[0.08]">
          <AuthCinemaCanvas mode={mode} />
        </div>
        <div className="flex-1 px-6 pb-12 bg-[#05060c]">
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: isSignup ? 28 : -28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isSignup ? -28 : 28 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderFormContent(mode)}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
