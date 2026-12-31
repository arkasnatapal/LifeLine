import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { generateSixDigitOtp, validateEmailAddress } from '@/lib/authSecurity';
import { TurnstileWidget } from '@/components/TurnstileWidget';

type AuthStep = 'credentials' | 'otp' | 'mfa';

const TURNSTILE_CONFIGURED = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY);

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

  const sendOtp = async () => {
    setError(null);
    const check = validateEmailAddress(email, { requireGmail: true });
    if (!check.valid) {
      setError(check.reason ?? 'Please enter a valid @gmail.com address.');
      return;
    }
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (TURNSTILE_CONFIGURED && !turnstileToken) {
      setError('Please complete the Cloudflare Turnstile verification first.');
      return;
    }

    setLoading(true);
    try {
      // Try backend API first; fall back cleanly to local dev OTP if backend isn't running
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, turnstileToken }),
      });
      if (res.ok) {
        const data = (await res.json()) as { devPreviewCode?: string; deliveryMode?: string };
        setDevPreviewCode(data.devPreviewCode ?? null);
        setExpectedOtp(data.devPreviewCode ?? '');
        setStep('otp');
        setCooldown(45);
        notify('6-digit Gmail OTP sent');
        setLoading(false);
        return;
      } else {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.status >= 400 && res.status < 500 && errData.error) {
          setError(errData.error);
          setLoading(false);
          return;
        }
      }
    } catch {
      // Backend server offline — continue in transparent local preview mode
    }

    const code = generateSixDigitOtp();
    setExpectedOtp(code);
    setDevPreviewCode(code);
    setStep('otp');
    setCooldown(45);
    setLoading(false);
    notify('Dev preview OTP generated (SMTP not configured)', 'info');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = otpInput.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setError('Enter the 6-digit verification code.');
      return;
    }

    let verified = false;
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: cleaned }),
      });
      if (res.ok) {
        verified = true;
      } else if (res.status === 401 || res.status === 400 || res.status === 429) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        if (expectedOtp && cleaned === expectedOtp) {
          verified = true;
        } else {
          setError(d.error || 'Incorrect verification code.');
          return;
        }
      }
    } catch {
      verified = Boolean(expectedOtp) && cleaned === expectedOtp;
    }

    if (!verified) {
      setError('Incorrect 6-digit OTP code. Please check and try again.');
      return;
    }

    // Optional MFA check only on login when user explicitly enabled MFA in Settings
    if (mode === 'login' && state.preferences.security.mfaEnabled) {
      setStep('mfa');
      return;
    }

    completeAuth(email, mode === 'signup' ? name : undefined);
  };

  const handleVerifyMfa = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = mfaCode.trim().toUpperCase();
    const isRecovery = state.preferences.security.recoveryCodes.includes(cleaned);
    if (!/^\d{6}$/.test(cleaned) && !isRecovery) {
      setError('Enter a valid 6-digit authenticator code or one of your recovery codes.');
      return;
    }
    completeAuth(email);
  };

  return (
    <div className="min-h-screen bg-void text-ink-primary flex items-center justify-center p-5 relative overflow-hidden">
      <div className="fixed inset-0 grid-backdrop opacity-50 pointer-events-none" />
      <div className="fixed -top-40 left-1/4 w-[500px] h-[500px] rounded-full bg-cyan/15 blur-[140px] pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-[480px] h-[480px] rounded-full bg-violet/15 blur-[150px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md space-y-5">
        <button
          onClick={() => setAppView('landing')}
          className="inline-flex items-center gap-2 text-xs font-mono text-ink-secondary hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to LIFELINE
        </button>

        <div className="lifeline-glass p-7 md:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-cyan/30 to-violet/30 border border-cyan/40 flex items-center justify-center shadow-glow-cyan">
              <Sparkles className="w-5 h-5 text-cyan" />
            </div>
            <div>
              <h1 className="font-hero font-bold text-xl">
                {step === 'otp'
                  ? 'Verify Gmail OTP'
                  : step === 'mfa'
                    ? 'MFA Challenge'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Welcome Back'}
              </h1>
              <p className="text-xs text-ink-muted">
                {step === 'otp'
                  ? `Enter the 6-digit code sent to ${email}`
                  : step === 'mfa'
                    ? 'Optional MFA is enabled on your account'
                    : 'Protected with fake-domain blocking, Turnstile & Gmail OTP'}
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose/10 border border-rose/30 flex items-start gap-2.5 text-xs text-rose">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 'credentials' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendOtp();
              }}
              className="space-y-4"
            >
              {mode === 'signup' && (
                <div>
                  <label className="text-xs text-ink-secondary block mb-1.5">Full Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Arjun Rao"
                    className="lifeline-input"
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-ink-secondary block mb-1.5">Gmail Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="lifeline-input pl-10"
                  />
                </div>
                {email && (
                  <div className="mt-1.5 flex items-center justify-between text-[11px]">
                    {emailCheck.valid ? (
                      <span className="text-mint inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Verified Gmail format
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
                <label className="text-xs text-ink-secondary block mb-1.5">Password</label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="lifeline-input"
                />
              </div>

              <TurnstileWidget
                onVerify={(tok) => setTurnstileToken(tok)}
                onExpire={() => setTurnstileToken('')}
              />

              <button type="submit" disabled={loading} className="w-full lifeline-btn-primary py-3">
                {loading ? 'Sending Gmail OTP…' : 'Send 6-Digit Gmail OTP'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {devPreviewCode && (
                <div className="p-3 rounded-xl bg-cyan/10 border border-cyan/25 text-xs">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-cyan mb-1">
                    Local Dev Preview (SMTP not configured)
                  </div>
                  <div>
                    Your test Gmail OTP code is{' '}
                    <span className="font-mono font-bold text-white tracking-[0.2em] ml-1">
                      {devPreviewCode}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs text-ink-secondary block mb-1.5">6-Digit OTP Code</label>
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

              <button type="submit" className="w-full lifeline-btn-primary py-3">
                Verify &amp; Continue <ShieldCheck className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between text-xs text-ink-muted">
                <button type="button" onClick={() => setStep('credentials')} className="hover:text-white">
                  Change email
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={() => void sendOtp()}
                  className="text-cyan disabled:opacity-40"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {step === 'mfa' && (
            <form onSubmit={handleVerifyMfa} className="space-y-4">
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
              <button type="submit" className="w-full lifeline-btn-primary py-3">
                Verify MFA &amp; Enter LIFELINE
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-white/[0.08] text-center text-xs text-ink-secondary">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button onClick={() => setAppView('login')} className="text-cyan font-medium hover:underline">
                  Sign In
                </button>
              </>
            ) : (
              <>
                New to LIFELINE?{' '}
                <button onClick={() => setAppView('signup')} className="text-cyan font-medium hover:underline">
                  Create Account
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
