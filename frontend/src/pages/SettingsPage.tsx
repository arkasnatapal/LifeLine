import { useState } from 'react';
import { KeyRound, LogOut, RotateCcw, Shield, Volume2 } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import type { UserPreferences } from '@/types/lifeline';
import { generateMfaSecret, generateRecoveryCodes } from '@/lib/authSecurity';
import { PageHero } from '@/components/VibeHero';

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
        className={`w-12 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
          checked ? 'bg-cyan shadow-[0_0_14px_rgba(0,240,255,0.45)]' : 'bg-white/15'
        }`}
      >
        <div
          className={`w-5 h-5 rounded-full bg-void transition-transform ${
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
