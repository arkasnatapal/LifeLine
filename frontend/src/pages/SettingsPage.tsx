import { useState } from 'react';
import { Check, KeyRound, LogOut, RotateCcw, Shield, Sparkles, Volume2 } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import type { AccentPalette, UserPreferences } from '@/types/lifeline';
import { generateMfaSecret, generateRecoveryCodes } from '@/lib/authSecurity';
import { PageHero } from '@/components/VibeHero';

const PALETTES: Array<{
  id: AccentPalette;
  label: string;
  darkSwatch: string;
  lightSwatch: string;
  darkRing: string;
  lightRing: string;
}> = [
  {
    id: 'cyan',
    label: 'Ocean',
    darkSwatch: 'linear-gradient(135deg, #67e8f9 0%, #22d3ee 50%, #0ea5e9 100%)',
    lightSwatch: 'linear-gradient(135deg, #0e7490 0%, #0284c7 55%, #0f766e 100%)',
    darkRing: '#22d3ee',
    lightRing: '#0e7490',
  },
  {
    id: 'violet',
    label: 'Iris',
    darkSwatch: 'linear-gradient(135deg, #e9d5ff 0%, #c084fc 50%, #8b5cf6 100%)',
    lightSwatch: 'linear-gradient(135deg, #6d28d9 0%, #7c3aed 55%, #a21caf 100%)',
    darkRing: '#c084fc',
    lightRing: '#6d28d9',
  },
  {
    id: 'emerald',
    label: 'Sage',
    darkSwatch: 'linear-gradient(135deg, #a7f3d0 0%, #34d399 50%, #14b8a6 100%)',
    lightSwatch: 'linear-gradient(135deg, #047857 0%, #059669 55%, #0f766e 100%)',
    darkRing: '#34d399',
    lightRing: '#047857',
  },
  {
    id: 'amber',
    label: 'Amber',
    darkSwatch: 'linear-gradient(135deg, #fde68a 0%, #fbbf24 50%, #f97316 100%)',
    lightSwatch: 'linear-gradient(135deg, #b45309 0%, #d97706 55%, #c2410c 100%)',
    darkRing: '#fbbf24',
    lightRing: '#b45309',
  },
  {
    id: 'rose',
    label: 'Rose',
    darkSwatch: 'linear-gradient(135deg, #fecdd3 0%, #fb7185 50%, #ec4899 100%)',
    lightSwatch: 'linear-gradient(135deg, #be123c 0%, #e11d48 55%, #be185d 100%)',
    darkRing: '#fb7185',
    lightRing: '#be123c',
  },
  {
    id: 'indigo',
    label: 'Cobalt',
    darkSwatch: 'linear-gradient(135deg, #c7d2fe 0%, #818cf8 50%, #3b82f6 100%)',
    lightSwatch: 'linear-gradient(135deg, #4338ca 0%, #4f46e5 55%, #1d4ed8 100%)',
    darkRing: '#818cf8',
    lightRing: '#4338ca',
  },
];

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-[var(--border-subtle)] last:border-b-0">
      <div>
        <div className="text-sm font-semibold">{label}</div>
        <div className="text-xs text-[var(--text-muted)] mt-0.5">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-12 h-6 rounded-full transition-all p-0.5 shrink-0 ${
          checked
            ? 'bg-cyan shadow-[0_0_12px_rgb(var(--accent-cyan)/0.38)]'
            : 'bg-white/15 border border-[var(--border-subtle)]'
        }`}
      >
        <div
          className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const {
    state,
    setAppView,
    updatePreferences,
    updateConsent,
    updateVoice,
    speakText,
    resetDemoData,
    enableMfa,
    disableMfa,
    signOut,
  } = useLifeline();

  const [mfaDraftSecret, setMfaDraftSecret] = useState<string | null>(null);
  const [mfaDraftCodes, setMfaDraftCodes] = useState<string[]>([]);
  const [mfaVerifyInput, setMfaVerifyInput] = useState('');

  const startMfaSetup = () => {
    setMfaDraftSecret(generateMfaSecret(24));
    setMfaDraftCodes(generateRecoveryCodes(6));
    setMfaVerifyInput('');
  };

  const confirmMfaSetup = () => {
    if (!mfaDraftSecret || !/^\d{6}$/.test(mfaVerifyInput.trim())) return;
    enableMfa(mfaDraftSecret, mfaDraftCodes);
    setMfaDraftSecret(null);
    setMfaDraftCodes([]);
    setMfaVerifyInput('');
  };

  const consentLabels: Array<{ key: keyof UserPreferences['consents']; label: string }> = [
    { key: 'aiAccessActivities', label: 'Activities & Timeline' },
    { key: 'aiAccessAcademics', label: 'Academics & Study Sessions' },
    { key: 'aiAccessFitness', label: 'Fitness & Workouts' },
    { key: 'aiAccessNutrition', label: 'Nutrition & Hydration' },
    { key: 'aiAccessHealth', label: 'Health, Sleep & Mood' },
    { key: 'aiAccessJournal', label: 'Personal Journal (private by default)' },
    { key: 'aiAccessRelationships', label: 'Relationships (private by default)' },
  ];

  return (
    <div className="w-full space-y-6">
      <PageHero
        eyebrow="Control · Your Secrets Stay Yours"
        lead="Preferences &"
        accent="vault."
        description="You choose what gets tracked, remembered, spoken, and shared with your companion."
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <div className="min-w-0 space-y-5">
      {/* Profile & Appearance */}
      <section className="lifeline-glass p-6 md:p-7 space-y-4">
        <h3 className="font-hero font-bold text-lg">
          Profile &amp; <span className="font-editorial text-[1.12em]">appearance</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1.5">Display Name</label>
            <input
              value={state.preferences.displayName}
              onChange={(e) => updatePreferences({ displayName: e.target.value })}
              className="lifeline-input"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] block mb-1.5">Daily Focus</label>
            <input
              value={state.preferences.primaryFocus}
              onChange={(e) => updatePreferences({ primaryFocus: e.target.value })}
              className="lifeline-input"
            />
          </div>
        </div>
        <ToggleRow
          label="Dark Mode"
          description="Obsidian atmospheric minimalism (turn off for light theme)."
          checked={state.preferences.theme === 'dark'}
          onChange={(v) => updatePreferences({ theme: v ? 'dark' : 'light' })}
        />

        {/* Color Theme Palette */}
        <div className="py-4 border-b border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold">Color Palette</div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                Pick an accent theme tuned for both dark and light modes.
              </div>
            </div>
            <span className="text-[11px] font-semibold capitalize text-cyan px-2.5 py-0.5 rounded-full bg-cyan/10 border border-cyan/25">
              {PALETTES.find((p) => p.id === (state.preferences.accentPalette ?? 'cyan'))?.label ?? 'Ocean'}
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="Color palette"
            className="grid grid-cols-3 sm:grid-cols-6 gap-2.5"
          >
            {PALETTES.map((p) => {
              const active = (state.preferences.accentPalette ?? 'cyan') === p.id;
              const isLight = state.preferences.theme === 'light';
              const swatch = isLight ? p.lightSwatch : p.darkSwatch;
              const ring = isLight ? p.lightRing : p.darkRing;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updatePreferences({ accentPalette: p.id })}
                  className={`group flex flex-col items-center gap-2 rounded-2xl p-3 border transition-all ${
                    active
                      ? 'bg-cyan/10 border-cyan/50 shadow-[0_8px_22px_-12px_rgb(var(--accent-cyan)/0.55)]'
                      : 'bg-white/[0.03] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-white/[0.06]'
                  }`}
                >
                  <span
                    className="relative flex h-9 w-9 items-center justify-center rounded-full transition-transform group-hover:scale-110"
                    style={{
                      background: swatch,
                      boxShadow: active ? `0 0 0 2px var(--bg-surface), 0 0 0 4px ${ring}` : 'inset 0 1px 0 rgba(255,255,255,0.4)',
                    }}
                  >
                    {active && (
                      <Check
                        className="h-4 w-4 stroke-[3]"
                        style={{ color: isLight ? '#ffffff' : '#090b12' }}
                      />
                    )}
                  </span>
                  <span className={`text-[11px] font-medium ${active ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-secondary)]'}`}>
                    {p.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <ToggleRow
          label="Reduced Motion"
          description="Minimizes animations for accessibility and battery savings."
          checked={state.preferences.reducedMotion}
          onChange={(v) => updatePreferences({ reducedMotion: v })}
        />
        <ToggleRow
          label="Floating AI Orb"
          description="Show subtle quick-access companion orb in the corner."
          checked={state.preferences.aiOrbVisible}
          onChange={(v) => updatePreferences({ aiOrbVisible: v })}
        />
      </section>

      {/* Voice & Audio (Optional by Design) */}
      <section className="lifeline-card p-6 md:p-7 space-y-2">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-hero font-bold text-lg">
            Voice &amp; <span className="font-editorial text-[1.12em]">audio</span>
          </h3>
          <button
            type="button"
            onClick={() => speakText('Hello from LIFELINE. Text mode is always available.')}
            disabled={!state.voice.voiceOutputEnabled}
            className="lifeline-btn-ghost py-1.5 px-3 text-xs disabled:opacity-40"
          >
            <Volume2 className="w-3.5 h-3.5 text-cyan" /> Test Voice
          </button>
        </div>
        <ToggleRow
          label="Voice Output"
          description="Master switch for spoken AI replies. Defaults to OFF."
          checked={state.voice.voiceOutputEnabled}
          onChange={(v) => updateVoice({ voiceOutputEnabled: v })}
        />
        <ToggleRow
          label="Automatically Speak AI Responses"
          description="Read replies aloud only when Voice Output is ON."
          checked={state.voice.autoSpeakResponses}
          onChange={(v) => updateVoice({ autoSpeakResponses: v })}
        />
        <ToggleRow
          label="Speak Notifications"
          description="Optional spoken reminders when the app is open."
          checked={state.voice.speakNotifications}
          onChange={(v) => updateVoice({ speakNotifications: v })}
        />
        <ToggleRow
          label="Retain Raw Audio Recordings"
          description="Off by default. When disabled, audio is discarded after transcription."
          checked={state.voice.retainRawAudio}
          onChange={(v) => updateVoice({ retainRawAudio: v })}
        />
        <div className="pt-4 flex items-center gap-4">
          <span className="text-xs text-[var(--text-secondary)]">Speaking Speed</span>
          <input
            type="range"
            min={0.7}
            max={1.5}
            step={0.05}
            value={state.voice.speakingRate}
            onChange={(e) => updateVoice({ speakingRate: Number(e.target.value) })}
            className="flex-1 accent-[#00F0FF]"
          />
          <span className="font-mono text-xs tabular-nums">{state.voice.speakingRate.toFixed(2)}×</span>
        </div>
      </section>

      {/* Security & Optional MFA (Default OFF) */}
      <section className="lifeline-card p-6 md:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-cyan" />
            <h3 className="font-hero font-bold text-lg">
              Multi-factor <span className="font-editorial text-[1.12em]">auth</span>
            </h3>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider ${
              state.preferences.security.mfaEnabled
                ? 'bg-mint/15 text-mint border border-mint/25'
                : 'bg-white/[0.05] text-[var(--text-muted)] border border-[var(--border-subtle)]'
            }`}
          >
            {state.preferences.security.mfaEnabled ? 'MFA Enabled' : 'MFA OFF (Default)'}
          </span>
        </div>

        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Authenticator-app MFA is optional and turned off by default. Enable it anytime to add a 6-digit challenge after Gmail OTP sign-in.
        </p>

        {!state.preferences.security.mfaEnabled && !mfaDraftSecret && (
          <button type="button" onClick={startMfaSetup} className="lifeline-btn-primary text-xs">
            Enable Optional MFA
          </button>
        )}

        {mfaDraftSecret && (
          <div className="p-5 rounded-3xl bg-white/[0.03] border border-cyan/30 space-y-3.5">
            <div className="text-xs font-semibold">1. Add this setup key to your authenticator app:</div>
            <div className="font-mono text-sm tracking-wider text-cyan break-all bg-[var(--surface-highlight)] p-3 rounded-2xl border border-[var(--border-subtle)]">
              {mfaDraftSecret}
            </div>
            <div className="text-xs font-semibold">2. Save your backup recovery codes:</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
              {mfaDraftCodes.map((c) => (
                <span key={c} className="px-3 py-2 rounded-xl bg-[var(--surface-highlight)] border border-[var(--border-subtle)] text-center">
                  {c}
                </span>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <input
                maxLength={6}
                value={mfaVerifyInput}
                onChange={(e) => setMfaVerifyInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit app code"
                className="lifeline-input flex-1 font-mono"
              />
              <button
                type="button"
                disabled={mfaVerifyInput.length !== 6}
                onClick={confirmMfaSetup}
                className="lifeline-btn-primary disabled:opacity-40"
              >
                Confirm &amp; Enable
              </button>
              <button type="button" onClick={() => setMfaDraftSecret(null)} className="lifeline-btn-ghost">
                Cancel
              </button>
            </div>
          </div>
        )}

        {state.preferences.security.mfaEnabled && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
            <div className="text-xs text-[var(--text-secondary)]">
              {state.preferences.security.recoveryCodes.length} recovery codes stored locally.
            </div>
            <button type="button" onClick={disableMfa} className="lifeline-btn-ghost text-xs">
              Disable MFA
            </button>
          </div>
        )}
      </section>
        </div>
        <div className="min-w-0 space-y-5">
      {/* AI Privacy & Context Permissions */}
      <section className="lifeline-card p-6 md:p-7 space-y-2">
        <div className="flex items-center gap-2.5 mb-1">
          <Shield className="w-4 h-4 text-mint" />
          <h3 className="font-hero font-bold text-lg">
            AI context <span className="font-editorial text-[1.12em]">permissions</span>
          </h3>
        </div>
        <p className="text-xs text-[var(--text-muted)] pb-2">
          Control exactly which modules the AI Companion is allowed to reference.
        </p>
        {consentLabels.map((item) => (
          <ToggleRow
            key={item.key}
            label={item.label}
            description={state.preferences.consents[item.key] ? 'Accessible to AI Companion' : 'Blocked from AI context'}
            checked={state.preferences.consents[item.key]}
            onChange={(v) => updateConsent(item.key, v)}
          />
        ))}
      </section>

      {/* Data Management & Session */}
      <section className="lifeline-card p-6 md:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-hero font-bold text-lg">Data Management &amp; Session</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Restore seeded demo data or sign out back to the landing page.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setAppView('onboarding')}
            className="lifeline-btn-ghost text-xs"
          >
            <Sparkles className="w-4 h-4 text-cyan" /> Replay Onboarding
          </button>
          <button
            onClick={resetDemoData}
            className="lifeline-btn-ghost text-xs"
          >
            <RotateCcw className="w-4 h-4" /> Reset Demo Data
          </button>
          <button
            onClick={signOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border border-rose/35 text-rose hover:bg-rose/10 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </section>
        </div>
      </div>
    </div>
  );
}
