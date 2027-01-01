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

    if (mode === 'login' && state.preferences.security.mfaEnabled) {
      setStep('mfa');
      return;
    }

    completeAuth(email, mode === 'signup' ? name : undefined, mode === 'signup');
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
                      placeholder="e.g., Arjun Rao"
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

                {panelMode === 'login' && (
                  <button
                    type="button"
                    onClick={() => completeAuth('demo@lifeline.local', 'Demo User')}
                    className="w-full lifeline-btn-ghost py-3 text-xs text-white/75 hover:text-white"
                  >
                    Continue as Demo User
                  </button>
                )}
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
                    disabled={cooldown > 0}
                    onClick={() => void sendOtp()}
                    className="text-cyan disabled:opacity-40"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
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
