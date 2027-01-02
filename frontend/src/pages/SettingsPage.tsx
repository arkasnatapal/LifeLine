import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Camera,
  Check,
  Cloud,
  Copy,
  CreditCard,
  Database,
  Download,
  Globe,
  KeyRound,
  Laptop,
  Link2,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Palette,
  RotateCcw,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Target,
  Trash2,
  Upload,
  User,
  Volume2,
} from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { apiUrl } from '@/lib/api';
import type {
  AccentPalette,
  AtmosphereStyle,
  BlurIntensity,
  CardStyle,
  CornerStyle,
  FontPair,
  LayoutStyle,
  LifelineState,
  UserPreferences,
} from '@/types/lifeline';
import { generateMfaSecret, generateRecoveryCodes } from '@/lib/authSecurity';
import { isCloudinaryConfigured, uploadProfileAvatar } from '@/lib/cloudinary';
import { getTranslations } from '@/lib/i18n';
import { VOICE_PROFILES } from '@/lib/voices';
import { VoiceAvatarSvg } from '@/components/VoiceAvatarSvg';
import { AI_ORB_POSITIONS, AI_ORB_SIZES, AI_ORB_STYLES, AiOrbPreview } from '@/components/AiOrb';
import {
  WEBLLM_MODELS,
  cancelWebLlmDownload,
  getWebLlmState,
  loadWebLlmModel,
  subscribeWebLlm,
  unloadWebLlmModel,
  type WebLlmState,
} from '@/lib/intelligence/webllm';
import {
  FREE_FEATURES,
  PRO_FEATURES,
  PRO_WEBLLM_MODEL_IDS,
  isProPlan,
} from '@/lib/subscription';
import { PageHero } from '@/components/VibeHero';
import '@/components/settings.css';

type SettingsTab =
  | 'general'
  | 'personalization'
  | 'targets'
  | 'voice'
  | 'security'
  | 'subscription'
  | 'data'
  | 'account';

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string; icon: typeof User }> = [
  { id: 'general', label: 'General', icon: User },
  { id: 'personalization', label: 'Personalization', icon: Palette },
  { id: 'targets', label: 'Goals & AI', icon: Target },
  { id: 'voice', label: 'Voice', icon: Volume2 },
  { id: 'security', label: 'Privacy & Security', icon: Shield },
  { id: 'subscription', label: 'Subscription', icon: CreditCard },
  { id: 'data', label: 'Data Management', icon: Database },
  { id: 'account', label: 'Auth & Sessions', icon: KeyRound },
];

const TAB_HINTS: Record<SettingsTab, string> = {
  general: 'Profile, region and basics',
  personalization: 'Theme, layout and background',
  targets: 'Daily goals and companion',
  voice: 'Voices and speech',
  security: 'Sign-in and devices',
  subscription: 'Plan and billing',
  data: 'Backup and storage',
  account: 'Sign out and delete',
};

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

const TARGET_PRESETS = [
  { label: 'Exam Week', desc: '6h study · 3L water', study: 360, water: 3000, kcal: 2150, protein: 100 },
  { label: 'Balanced', desc: '4h study · 2.8L water', study: 240, water: 2800, kcal: 2200, protein: 110 },
  { label: 'Lean / Cut', desc: '1850 kcal · 140g P', study: 210, water: 3200, kcal: 1850, protein: 140 },
  { label: 'Strength Gain', desc: '2800 kcal · 150g P', study: 180, water: 3500, kcal: 2800, protein: 150 },
];

const LAYOUT_DESIGNS: Array<{ id: LayoutStyle; label: string; desc: string }> = [
  { id: 'sidebar', label: 'Classic Sidebar', desc: 'Left glass rail + header' },
  { id: 'dock', label: 'Floating Dock', desc: 'Edge-to-edge + macOS dock' },
  { id: 'topbar', label: 'Top Command Bar', desc: 'Horizontal pill nav strip' },
  { id: 'rail', label: 'Compact Rail', desc: 'Slim icon-only workspace' },
];

const CARD_STYLES: Array<{ id: CardStyle; label: string; desc: string }> = [
  { id: 'glass', label: 'Liquid Glass', desc: 'Frosted blur & rim light' },
  { id: 'flat', label: 'Flat Crisp', desc: 'Minimal solid editorial' },
  { id: 'wire', label: 'Neon Wire', desc: 'Glowing blueprint outline' },
  { id: 'soft', label: 'Soft Elevated', desc: 'Deep cushioned shadow' },
];

const CORNER_STYLES: Array<{ id: CornerStyle; label: string }> = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'sharp', label: 'Sharp' },
  { id: 'pill', label: 'Ultra Soft' },
];

const ATMOSPHERE_STYLES: Array<{ id: AtmosphereStyle; label: string; desc: string; preview: string }> = [
  {
    id: 'aurora',
    label: 'Aurora',
    desc: 'Drifting mist',
    preview:
      'radial-gradient(circle at 20% 25%, rgb(var(--accent-cyan) / 0.55), transparent 62%), radial-gradient(circle at 82% 78%, rgb(var(--accent-sky) / 0.48), transparent 62%), var(--bg-main)',
  },
  {
    id: 'grid',
    label: 'Drafting Grid',
    desc: 'Blueprint lines',
    preview:
      'linear-gradient(to right, rgb(var(--accent-cyan) / 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--accent-cyan) / 0.25) 1px, transparent 1px), var(--bg-main)',
  },
  {
    id: 'dots',
    label: 'Dot Matrix',
    desc: 'Studio paper',
    preview: 'radial-gradient(rgb(var(--accent-cyan) / 0.6) 1.25px, transparent 1.25px), var(--bg-main)',
  },
  {
    id: 'stars',
    label: 'Starfield',
    desc: 'Night sky',
    preview:
      'radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1.2px 1.2px at 65% 22%, rgb(var(--accent-cyan)), transparent), radial-gradient(1.4px 1.4px at 45% 70%, #fff, transparent), radial-gradient(1.1px 1.1px at 80% 65%, rgb(var(--accent-sky)), transparent), radial-gradient(circle at 75% 18%, rgb(var(--accent-cyan) / 0.25), transparent 60%), #050814',
  },
  {
    id: 'mesh',
    label: 'Mesh Horizon',
    desc: 'Multi-glow blend',
    preview:
      'radial-gradient(circle at 12% 16%, rgb(var(--accent-cyan) / 0.58), transparent 55%), radial-gradient(circle at 88% 18%, rgb(var(--accent-sky) / 0.5), transparent 55%), radial-gradient(circle at 52% 95%, rgb(var(--accent-teal) / 0.48), transparent 60%), var(--bg-main)',
  },
  {
    id: 'waves',
    label: 'Radial Waves',
    desc: 'Pulse ripples',
    preview:
      'repeating-radial-gradient(circle at 80% 20%, transparent 0px, transparent 7px, rgb(var(--accent-cyan) / 0.35) 8px, transparent 9px), var(--bg-main)',
  },
  { id: 'pure', label: 'Pure Canvas', desc: 'Zero distraction', preview: 'var(--bg-main)' },
];

const BLUR_LEVELS: Array<{ id: BlurIntensity; label: string }> = [
  { id: 'low', label: 'Subtle' },
  { id: 'medium', label: 'Frosted' },
  { id: 'high', label: 'Heavy' },
];

const FONT_PAIRS: Array<{ id: FontPair; label: string; sample: string; cls: string }> = [
  { id: 'editorial', label: 'Editorial', sample: 'Aa', cls: "font-['Instrument_Serif',Georgia,serif] italic" },
  { id: 'modern', label: 'Modern', sample: 'Aa', cls: "font-['Plus_Jakarta_Sans',sans-serif] font-bold" },
  { id: 'mono', label: 'Terminal', sample: 'Aa', cls: "font-['JetBrains_Mono',monospace] font-bold" },
];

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

const VIBE_PRESETS: Array<{ name: string; desc: string; patch: Partial<UserPreferences> }> = [
  {
    name: 'Signature',
    desc: 'Glass · Aurora · Editorial',
    patch: {
      layoutStyle: 'sidebar',
      cardStyle: 'glass',
      cornerStyle: 'rounded',
      atmosphereStyle: 'aurora',
      blurIntensity: 'medium',
      fontPair: 'editorial',
      glowBorders: false,
      cursorGlow: true,
    },
  },
  {
    name: 'Cyber Blueprint',
    desc: 'Rail · Wire · Grid · Mono',
    patch: {
      layoutStyle: 'rail',
      cardStyle: 'wire',
      cornerStyle: 'sharp',
      atmosphereStyle: 'grid',
      blurIntensity: 'low',
      fontPair: 'mono',
      glowBorders: true,
      cursorGlow: true,
    },
  },
  {
    name: 'Zen Focus',
    desc: 'Dock · Flat · Pure · Modern',
    patch: {
      layoutStyle: 'dock',
      cardStyle: 'flat',
      cornerStyle: 'pill',
      atmosphereStyle: 'pure',
      blurIntensity: 'low',
      fontPair: 'modern',
      glowBorders: false,
      cursorGlow: false,
    },
  },
  {
    name: 'Starlight Studio',
    desc: 'Topbar · Soft · Stars',
    patch: {
      layoutStyle: 'topbar',
      cardStyle: 'soft',
      cornerStyle: 'rounded',
      atmosphereStyle: 'stars',
      blurIntensity: 'high',
      fontPair: 'editorial',
      glowBorders: true,
      cursorGlow: true,
    },
  },
];

function detectCurrentDevice(): { name: string; kind: 'desktop' | 'mobile' } {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
      ? 'Chrome'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'Browser';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Mac OS X/.test(ua)
      ? 'macOS'
      : /Android/.test(ua)
        ? 'Android'
        : /iPhone|iPad/.test(ua)
          ? 'iOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Device';
  const kind = /Android|iPhone|iPad|Mobile/.test(ua) ? 'mobile' : 'desktop';
  return { name: `${browser} on ${os}`, kind };
}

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
    importFullState,
    notify,
    enableMfa,
    disableMfa,
    signOut,
  } = useLifeline();

  const [tab, setTab] = useState<SettingsTab>('general');
  const [webLlm, setWebLlm] = useState<WebLlmState>(getWebLlmState);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passBusy, setPassBusy] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{ usedMb: number; quotaGb: number } | null>(null);
  const isPro = isProPlan(state.preferences);
  useEffect(() => subscribeWebLlm(setWebLlm), []);
  useEffect(() => {
    if (tab !== 'data' || typeof navigator === 'undefined' || !navigator.storage?.estimate) return;
    void navigator.storage.estimate().then((est) => {
      if (typeof est.usage === 'number' && typeof est.quota === 'number') {
        setStorageInfo({
          usedMb: Math.round((est.usage / (1024 * 1024)) * 10) / 10,
          quotaGb: Math.round((est.quota / (1024 * 1024 * 1024)) * 10) / 10,
        });
      }
    });
  }, [tab]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState(state.preferences.avatarUrl ?? '');
  const [mfaDraftSecret, setMfaDraftSecret] = useState<string | null>(null);
  const [mfaDraftCodes, setMfaDraftCodes] = useState<string[]>([]);
  const [mfaVerifyInput, setMfaVerifyInput] = useState('');
  const [otherSessions, setOtherSessions] = useState<
    Array<{ id: string; name: string; kind: 'mobile' | 'desktop'; lastActive: string; location: string }>
  >([]);

  // Load real active device sessions from Neon Postgres
  useEffect(() => {
    let token: string | null = null;
    try {
      token = localStorage.getItem('lifeline_jwt_v1');
    } catch {
      return;
    }
    if (!token) return;
    void fetch(apiUrl('/api/auth/devices'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sessions?: Array<{ id: string; name: string; kind: 'mobile' | 'desktop'; lastActive: string; isCurrent: boolean }> } | null) => {
        if (!data?.sessions) return;
        setOtherSessions(
          data.sessions
            .filter((s) => !s.isCurrent)
            .map((s) => ({
              id: s.id,
              name: s.name,
              kind: s.kind,
              lastActive: new Date(s.lastActive).toLocaleString(),
              location: 'Verified session',
            }))
        );
      })
      .catch(() => undefined);
  }, [tab]);

  const currentDevice = useMemo(() => detectCurrentDevice(), []);
  const cloudinaryReady = isCloudinaryConfigured();
  const isLight = state.preferences.theme === 'light';
  const t = getTranslations(state.preferences.language);

  const totpUri = mfaDraftSecret
    ? `otpauth://totp/LIFELINE:${encodeURIComponent(state.preferences.email)}?secret=${mfaDraftSecret}&issuer=LIFELINE&algorithm=SHA1&digits=6&period=30`
    : '';

  const timezoneOptions = useMemo(() => {
    const tz = state.preferences.timezone;
    return tz && !TIMEZONES.includes(tz) ? [tz, ...TIMEZONES] : TIMEZONES;
  }, [state.preferences.timezone]);

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    setAvatarUploading(true);
    try {
      const result = await uploadProfileAvatar(file, {
        email: state.preferences.email,
        displayName: state.preferences.displayName,
      });
      updatePreferences({ avatarUrl: result.url });
      setUrlDraft(result.url);
      notify(
        result.source === 'cloudinary'
          ? 'Profile photo uploaded to Cloudinary'
          : 'Profile photo saved locally (add Cloudinary env vars for cloud sync)',
        result.source === 'cloudinary' ? 'success' : 'info',
      );
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const applyAvatarUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('data:image/')) {
      setAvatarError('Enter a valid https:// image URL.');
      return;
    }
    setAvatarError(null);
    updatePreferences({ avatarUrl: trimmed });
    setShowUrlInput(false);
    notify('Profile photo updated');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifeline-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup JSON exported');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as LifelineState;
        importFullState(parsed);
      } catch {
        notify('Could not parse JSON backup file', 'warning');
      }
    };
    reader.readAsText(file);
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(
      () => notify(`${label} copied`),
      () => notify(`Could not copy ${label}`, 'warning'),
    );
  };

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

  const lastSignedInStr = state.preferences.security.lastSignedInAt
    ? new Date(state.preferences.security.lastSignedInAt).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Current session';

  return (
    <div className="st w-full space-y-6">
      <PageHero
        eyebrow="Control · Your Secrets Stay Yours"
        lead="Preferences &"
        accent="vault."
        description="You choose what gets tracked, remembered, spoken, and shared with your companion."
      />

      <div className="grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
      <nav aria-label="Settings categories" className="st-nav lg:sticky lg:top-20">
        {SETTINGS_TABS.map((item) => {
          const Icon = item.icon;
          const label = (t.settingsTabs as Record<string, string>)[item.id] ?? item.label;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
              aria-label={label}
              title={label}
              className="st-item"
            >
              <Icon className="h-[18px] w-[18px] lg:h-4 lg:w-4 shrink-0" />
              <span className="hidden lg:block">
                <span className="block whitespace-nowrap text-sm font-semibold">{label}</span>
                <span className="block text-xs text-[var(--text-muted)]">{TAB_HINTS[item.id]}</span>
              </span>
            </button>
          );
        })}
      </nav>
      <div className="lg:hidden flex items-center justify-between px-1 -mt-2 text-xs text-[var(--text-muted)]">
        <span className="font-semibold text-[var(--text-primary)]">{(t.settingsTabs as Record<string, string>)[tab] ?? SETTINGS_TABS.find((i) => i.id === tab)?.label}</span>
        <span>{TAB_HINTS[tab]}</span>
      </div>

      <motion.div
        key={tab}
        className="min-w-0"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
      >
        {/* ── TAB 1: GENERAL ── */}
        {tab === 'general' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <section className="lifeline-glass p-6 md:p-7 space-y-5">
              <h3 className="font-hero font-bold text-lg">
                Profile &amp; <span className="font-editorial text-[1.12em]">photo</span>
              </h3>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] space-y-3">
                <div className="flex items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0">
                    {state.preferences.avatarUrl ? (
                      <img
                        src={state.preferences.avatarUrl}
                        alt={state.preferences.displayName}
                        className="h-20 w-20 rounded-full object-cover border-2 border-cyan/45 shadow-[0_10px_28px_-12px_rgb(var(--accent-cyan)/0.55)]"
                      />
                    ) : (
                      <div className="h-20 w-20 rounded-full border-2 border-cyan/35 bg-cyan/15 flex items-center justify-center font-hero font-extrabold text-2xl text-cyan">
                        {state.preferences.displayName.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={avatarUploading}
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Upload profile photo"
                      style={{ background: 'var(--brand-btn-grad)', color: 'var(--brand-btn-fg)' }}
                      className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full shadow-md transition-transform hover:scale-105 disabled:opacity-60"
                    >
                      {avatarUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleAvatarFile}
                      className="hidden"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">Avatar</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                          cloudinaryReady
                            ? 'bg-mint/15 text-mint border-mint/25'
                            : 'bg-white/[0.05] text-[var(--text-muted)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <Cloud className="h-3 w-3" />
                        {cloudinaryReady ? 'Cloudinary ready' : 'Local preview'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                      {cloudinaryReady
                        ? 'Auto face-cropped via Cloudinary and synced to your sidebar.'
                        : 'Set VITE_CLOUDINARY_* in .env for cloud upload.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={avatarUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="lifeline-btn-primary py-1.5 px-3.5 text-xs disabled:opacity-60"
                  >
                    {avatarUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    {avatarUploading ? 'Uploading…' : 'Upload photo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUrlDraft(state.preferences.avatarUrl?.startsWith('http') ? state.preferences.avatarUrl : '');
                      setShowUrlInput((v) => !v);
                    }}
                    className="lifeline-btn-ghost py-1.5 px-3 text-xs"
                  >
                    <Link2 className="h-3.5 w-3.5" /> Paste URL
                  </button>
                  {state.preferences.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        updatePreferences({ avatarUrl: null });
                        setUrlDraft('');
                        notify('Profile photo removed', 'info');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border border-rose/30 text-rose hover:bg-rose/10 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>

                {showUrlInput && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[var(--border-subtle)]">
                    <input
                      type="url"
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      placeholder="https://res.cloudinary.com/..."
                      className="lifeline-input flex-1 text-xs py-2"
                    />
                    <button type="button" onClick={applyAvatarUrl} className="lifeline-btn-primary py-2 px-4 text-xs">
                      Save URL
                    </button>
                  </div>
                )}
                {avatarError && <p className="text-xs text-rose">{avatarError}</p>}
              </div>

              <div className="space-y-3.5">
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
                <div>
                  <label className="text-xs text-[var(--text-secondary)] block mb-1.5">Account Email</label>
                  <input value={state.preferences.email} readOnly className="lifeline-input opacity-65 cursor-default" />
                </div>
              </div>
            </section>

            <section className="lifeline-card p-6 md:p-7 space-y-5">
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-cyan" />
                <h3 className="font-hero font-bold text-lg">
                  Region &amp; <span className="font-editorial text-[1.12em]">defaults</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs text-[var(--text-secondary)] block mb-1.5">Timezone</label>
                  <select
                    value={state.preferences.timezone}
                    onChange={(e) => updatePreferences({ timezone: e.target.value })}
                    className="lifeline-input"
                  >
                    {timezoneOptions.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[var(--text-secondary)] block mb-1.5">Language</label>
                  <select
                    value={state.preferences.language ?? 'en'}
                    onChange={(e) =>
                      updatePreferences({ language: e.target.value as NonNullable<UserPreferences['language']> })
                    }
                    className="lifeline-input"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="ja">Japanese</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-cyan" />
                  <span>Format &amp; Readability</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Text Size</div>
                    <div className="flex p-1 rounded-xl bg-white/[0.04] border border-[var(--border-subtle)] gap-0.5">
                      {(['small', 'default', 'large'] as const).map((sz) => {
                        const active = (state.preferences.fontScale ?? 'default') === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => updatePreferences({ fontScale: sz })}
                            className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                              active ? 'bg-cyan/[0.15] text-cyan' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {sz === 'default' ? 'M' : sz === 'small' ? 'S' : 'L'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Clock</div>
                    <div className="flex p-1 rounded-xl bg-white/[0.04] border border-[var(--border-subtle)] gap-0.5">
                      {(['12h', '24h'] as const).map((fmt) => {
                        const active = (state.preferences.clockFormat ?? '12h') === fmt;
                        return (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => updatePreferences({ clockFormat: fmt })}
                            className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                              active ? 'bg-cyan/[0.15] text-cyan' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {fmt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Week Start</div>
                    <div className="flex p-1 rounded-xl bg-white/[0.04] border border-[var(--border-subtle)] gap-0.5">
                      {(['monday', 'sunday'] as const).map((d) => {
                        const active = (state.preferences.weekStartsOn ?? 'monday') === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => updatePreferences({ weekStartsOn: d })}
                            className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                              active ? 'bg-cyan/[0.15] text-cyan' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {d.slice(0, 3)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-1 border-t border-[var(--border-subtle)]">
                <ToggleRow
                  label="Compact Layout"
                  description="Tighter card corners and vertical spacing."
                  checked={Boolean(state.preferences.compactMode)}
                  onChange={(v) => updatePreferences({ compactMode: v })}
                />
                <ToggleRow
                  label="Reduced Motion"
                  description="Minimizes animations for accessibility and battery savings."
                  checked={state.preferences.reducedMotion}
                  onChange={(v) => updatePreferences({ reducedMotion: v })}
                />
              </div>

              <button
                type="button"
                onClick={() => setTab('personalization')}
                className="w-full lifeline-btn-ghost text-xs justify-between px-4 py-2.5"
              >
                <span className="inline-flex items-center gap-2">
                  <Palette className="h-3.5 w-3.5 text-cyan" />
                  Customize Theme, Color Palette &amp; Layout
                </span>
                <span className="text-cyan">→</span>
              </button>
            </section>
          </div>
        )}

        {/* ── TAB 2: PERSONALIZATION (Themes, Palettes, Layouts, Backgrounds, FX) ── */}
        {tab === 'personalization' && (
          <div className="space-y-5">
            {/* Theme Mode & 6-Color Palette */}
            <section className="lifeline-glass p-6 md:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-hero font-bold text-lg">
                    Theme &amp; <span className="font-editorial text-[1.12em]">palette</span>
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Pick dark or light mode and an accent color palette synced everywhere.
                  </p>
                </div>
                <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-[var(--border-subtle)] gap-1">
                  <button
                    type="button"
                    onClick={() => updatePreferences({ theme: 'dark' })}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                      !isLight ? 'lifeline-btn-primary py-1.5' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Dark
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePreferences({ theme: 'light' })}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                      isLight ? 'lifeline-btn-primary py-1.5' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Light
                  </button>
                </div>
              </div>

              <div role="radiogroup" aria-label="Color palette" className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {PALETTES.map((p) => {
                  const active = (state.preferences.accentPalette ?? 'cyan') === p.id;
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
                          ? 'bg-cyan/[0.12] border-cyan/50 shadow-[0_8px_22px_-12px_rgb(var(--accent-cyan)/0.55)]'
                          : 'bg-white/[0.03] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-white/[0.06]'
                      }`}
                    >
                      <span
                        className="relative flex h-9 w-9 items-center justify-center rounded-full transition-transform group-hover:scale-110"
                        style={{
                          background: swatch,
                          boxShadow: active
                            ? `0 0 0 2px var(--bg-surface), 0 0 0 4px ${ring}`
                            : 'inset 0 1px 0 rgba(255,255,255,0.4)',
                        }}
                      >
                        {active && (
                          <Check className="h-4 w-4 stroke-[3]" style={{ color: isLight ? '#ffffff' : '#090b12' }} />
                        )}
                      </span>
                      <span className={`text-[11px] font-medium ${active ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-secondary)]'}`}>
                        {p.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Quick Vibe Presets */}
            <section className="lifeline-card p-6 md:p-7 space-y-3.5">
              <div>
                <h3 className="font-hero font-bold text-lg">
                  Quick vibe <span className="font-editorial text-[1.12em]">presets</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Jump into a curated aesthetic in one click, then fine-tune anything below.
                </p>
              </div>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
                {VIBE_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      updatePreferences(preset.patch);
                      notify(`Applied "${preset.name}" vibe`);
                    }}
                    className="group rounded-2xl p-3.5 border border-[var(--border-subtle)] bg-white/[0.03] hover:border-cyan/45 hover:bg-cyan/[0.08] text-left transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold group-hover:text-cyan transition-colors">
                        {preset.name}
                      </span>
                      <Sparkles className="h-3.5 w-3.5 text-cyan opacity-70 group-hover:opacity-100" />
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-1">{preset.desc}</div>
                  </button>
                ))}
              </div>
            </section>

            {/* Navigation Layout Designs */}
            <section className="lifeline-glass p-6 md:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-hero font-bold text-lg">
                    Layout <span className="font-editorial text-[1.12em]">architecture</span>
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Transform how you navigate LIFELINE — switches instantly across the whole app.
                  </p>
                </div>
                <span className="rounded-full bg-cyan/10 border border-cyan/25 px-3 py-1 text-[11px] font-semibold text-cyan">
                  {LAYOUT_DESIGNS.find((l) => l.id === (state.preferences.layoutStyle ?? 'sidebar'))?.label}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {LAYOUT_DESIGNS.map((l) => {
                  const active = (state.preferences.layoutStyle ?? 'sidebar') === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => updatePreferences({ layoutStyle: l.id })}
                      className={`group flex flex-col gap-3 rounded-2xl p-3.5 border text-left transition-all ${
                        active
                          ? 'bg-cyan/[0.12] border-cyan/50 shadow-[0_10px_28px_-14px_rgb(var(--accent-cyan)/0.6)]'
                          : 'bg-white/[0.03] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="relative h-20 w-full rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] overflow-hidden p-1.5 flex gap-1.5">
                        {l.id === 'sidebar' && (
                          <>
                            <div className="w-1/4 h-full rounded-md bg-cyan/20 border border-cyan/30 flex flex-col gap-1 p-1">
                              <span className="h-1.5 w-full rounded-full bg-cyan/70" />
                              <span className="h-1 w-3/4 rounded-full bg-[var(--border-strong)]" />
                              <span className="h-1 w-2/3 rounded-full bg-[var(--border-strong)]" />
                            </div>
                            <div className="flex-1 flex flex-col gap-1.5">
                              <div className="h-2.5 w-full rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                              <div className="flex-1 grid grid-cols-2 gap-1">
                                <div className="rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                                <div className="rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                              </div>
                            </div>
                          </>
                        )}
                        {l.id === 'rail' && (
                          <>
                            <div className="w-3 h-full rounded-md bg-cyan/20 border border-cyan/30 flex flex-col items-center gap-1 py-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-cyan" />
                              <span className="h-1 w-1 rounded-full bg-[var(--border-strong)]" />
                              <span className="h-1 w-1 rounded-full bg-[var(--border-strong)]" />
                            </div>
                            <div className="flex-1 flex flex-col gap-1.5">
                              <div className="h-2.5 w-full rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                              <div className="flex-1 rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                            </div>
                          </>
                        )}
                        {l.id === 'topbar' && (
                          <div className="flex-1 flex flex-col gap-1.5">
                            <div className="h-2.5 w-full rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                            <div className="h-3 w-full rounded-full bg-cyan/20 border border-cyan/30 flex items-center gap-1 px-1.5">
                              <span className="h-1 w-4 rounded-full bg-cyan" />
                              <span className="h-1 w-3 rounded-full bg-[var(--border-strong)]" />
                              <span className="h-1 w-3 rounded-full bg-[var(--border-strong)]" />
                            </div>
                            <div className="flex-1 grid grid-cols-3 gap-1">
                              <div className="rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                              <div className="rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)] col-span-2" />
                            </div>
                          </div>
                        )}
                        {l.id === 'dock' && (
                          <div className="relative flex-1 flex flex-col gap-1.5">
                            <div className="h-2.5 w-full rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                            <div className="flex-1 grid grid-cols-2 gap-1 pb-3">
                              <div className="rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                              <div className="rounded bg-[var(--surface-highlight)] border border-[var(--border-subtle)]" />
                            </div>
                            <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 h-3 w-2/3 rounded-full bg-cyan/25 border border-cyan/45 flex items-center justify-center gap-1">
                              <span className="h-1 w-1 rounded-full bg-cyan" />
                              <span className="h-1 w-1 rounded-full bg-cyan/70" />
                              <span className="h-1 w-1 rounded-full bg-cyan/70" />
                            </div>
                          </div>
                        )}
                        {active && (
                          <span
                            className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                            style={{ background: 'var(--brand-btn-grad)', color: 'var(--brand-btn-fg)' }}
                          >
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <div>
                        <div className={`text-sm font-semibold ${active ? 'text-cyan' : ''}`}>{l.label}</div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{l.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Card Surface, Corners, Blur, Fonts & FX */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              <section className="lifeline-card p-6 md:p-7 space-y-4">
                <h3 className="font-hero font-bold text-lg">
                  Card <span className="font-editorial text-[1.12em]">surface</span>
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {CARD_STYLES.map((cs) => {
                    const active = (state.preferences.cardStyle ?? 'glass') === cs.id;
                    return (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => updatePreferences({ cardStyle: cs.id })}
                        className={`rounded-2xl p-3.5 border text-left transition-all ${
                          active
                            ? 'bg-cyan/[0.12] border-cyan/45'
                            : 'bg-white/[0.03] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className={`text-sm font-semibold ${active ? 'text-cyan' : ''}`}>{cs.label}</div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{cs.desc}</div>
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
                  <div className="text-sm font-semibold">Corner Geometry</div>
                  <div className="grid grid-cols-3 gap-2">
                    {CORNER_STYLES.map((c) => {
                      const active = (state.preferences.cornerStyle ?? 'rounded') === c.id;
                      const radius = c.id === 'sharp' ? '4px' : c.id === 'pill' ? '22px' : '12px';
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => updatePreferences({ cornerStyle: c.id })}
                          className={`flex flex-col items-center gap-2 p-3 border transition-all ${
                            active
                              ? 'bg-cyan/[0.12] border-cyan/45 text-cyan font-semibold'
                              : 'bg-white/[0.03] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                          style={{ borderRadius: radius }}
                        >
                          <span
                            className="h-5 w-8 border-2"
                            style={{
                              borderRadius: radius,
                              borderColor: active ? 'rgb(var(--accent-cyan))' : 'var(--border-strong)',
                            }}
                          />
                          <span className="text-[11px]">{c.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              <section className="lifeline-card p-6 md:p-7 space-y-5">
                <div className="space-y-3">
                  <h3 className="font-hero font-bold text-lg">
                    Glass &amp; <span className="font-editorial text-[1.12em]">typography</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-[var(--text-muted)]">Glass Frost</div>
                      <div className="flex p-1 rounded-xl bg-white/[0.04] border border-[var(--border-subtle)] gap-1">
                        {BLUR_LEVELS.map((b) => {
                          const active = (state.preferences.blurIntensity ?? 'medium') === b.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => updatePreferences({ blurIntensity: b.id })}
                              className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                                active ? 'bg-cyan/[0.15] text-cyan' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {b.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-[var(--text-muted)]">Heading Font</div>
                      <div className="flex p-1 rounded-xl bg-white/[0.04] border border-[var(--border-subtle)] gap-1">
                        {FONT_PAIRS.map((f) => {
                          const active = (state.preferences.fontPair ?? 'editorial') === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => updatePreferences({ fontPair: f.id })}
                              className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors inline-flex items-center justify-center gap-1 ${
                                active ? 'bg-cyan/[0.15] text-cyan' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <span className={f.cls}>{f.sample}</span>
                              <span>{f.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="pt-2 border-t border-[var(--border-subtle)]">
                  <ToggleRow
                    label="Cursor Spotlight"
                    description="Soft accent glow that follows your mouse across the workspace."
                    checked={Boolean(state.preferences.cursorGlow)}
                    onChange={(v) => updatePreferences({ cursorGlow: v })}
                  />
                  <ToggleRow
                    label="Ambient Border Glow"
                    description="Adds a subtle colored rim glow around all cards."
                    checked={Boolean(state.preferences.glowBorders)}
                    onChange={(v) => updatePreferences({ glowBorders: v })}
                  />
                </div>
              </section>
            </div>

            {/* Background Atmospheres */}
            <section className="lifeline-glass p-6 md:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-hero font-bold text-lg">
                    Background <span className="font-editorial text-[1.12em]">atmosphere</span>
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Pick the living canvas behind your workspace — adapts automatically to your palette.
                  </p>
                </div>
                <span className="rounded-full bg-cyan/10 border border-cyan/25 px-3 py-1 text-[11px] font-semibold text-cyan">
                  {ATMOSPHERE_STYLES.find((a) => a.id === (state.preferences.atmosphereStyle ?? 'aurora'))?.label}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ATMOSPHERE_STYLES.map((a) => {
                  const active = (state.preferences.atmosphereStyle ?? 'aurora') === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => updatePreferences({ atmosphereStyle: a.id })}
                      className={`group flex flex-col gap-2 rounded-2xl p-2 border text-left transition-all ${
                        active
                          ? 'bg-cyan/[0.12] border-cyan/50 shadow-[0_8px_22px_-12px_rgb(var(--accent-cyan)/0.55)]'
                          : 'bg-white/[0.03] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className="relative block h-14 w-full rounded-xl border border-[var(--border-subtle)] overflow-hidden"
                        style={{
                          background: a.preview,
                          backgroundSize: a.id === 'grid' ? '12px 12px' : a.id === 'dots' ? '10px 10px' : undefined,
                        }}
                      >
                        {active && (
                          <span
                            className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                            style={{ background: 'var(--brand-btn-grad)', color: 'var(--brand-btn-fg)' }}
                          >
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                      </span>
                      <span className="px-0.5">
                        <span className={`block text-[11px] font-semibold truncate ${active ? 'text-cyan' : ''}`}>
                          {a.label}
                        </span>
                        <span className="block text-[10px] text-[var(--text-muted)] truncate">{a.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Floating AI Orb & Popup Connection */}
            <section className="lifeline-glass p-6 md:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-hero font-extrabold text-lg">
                    Floating <span className="font-editorial text-[1.12em]">AI orb</span>
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Customize the orb style, screen corner, size, and connect live Brain Pulse popups to spring straight out of it.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <ToggleRow
                  label="Show Floating AI Orb"
                  description="Display the quick-access companion orb across the app."
                  checked={state.preferences.aiOrbVisible}
                  onChange={(v) => updatePreferences({ aiOrbVisible: v })}
                />
                <ToggleRow
                  label="Connect Popup to AI Orb"
                  description="Anchor Brain Pulse updates to the orb corner so they animate right out of it."
                  checked={state.preferences.aiOrbConnectPopup ?? true}
                  onChange={(v) => updatePreferences({ aiOrbConnectPopup: v })}
                />
              </div>

              {state.preferences.aiOrbVisible && (
                <div className="space-y-5 pt-2 border-t border-[var(--border-subtle)]">
                  {/* Style Picker */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">Orb Style</div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {AI_ORB_STYLES.map((orb) => {
                        const active = (state.preferences.aiOrbStyle ?? 'classic') === orb.id;
                        return (
                          <button
                            key={orb.id}
                            type="button"
                            onClick={() => updatePreferences({ aiOrbStyle: orb.id })}
                            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border transition-all overflow-hidden ${
                              active
                                ? 'border-cyan/60 bg-cyan/[0.12] shadow-[0_0_20px_-6px_rgb(var(--accent-cyan)/0.45)]'
                                : 'border-[var(--border-subtle)] bg-white/[0.03] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="h-12 w-full flex items-center justify-center pointer-events-none">
                              <AiOrbPreview style={orb.id} reducedMotion={state.preferences.reducedMotion} />
                            </div>
                            <div className="text-center leading-tight">
                              <div className={`text-xs font-semibold ${active ? 'text-cyan' : 'text-[var(--text-primary)]'}`}>
                                {orb.label}
                              </div>
                              <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                                {orb.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Placement & Size */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">Placement</div>
                      {(() => {
                        const layoutStyle = state.preferences.layoutStyle ?? 'sidebar';
                        const leftLocked = layoutStyle === 'sidebar' || layoutStyle === 'rail';
                        const effectivePos = leftLocked && (state.preferences.aiOrbPosition === 'bottom-left' || state.preferences.aiOrbPosition === 'top-left')
                          ? state.preferences.aiOrbPosition === 'top-left'
                            ? 'top-right'
                            : 'bottom-right'
                          : (state.preferences.aiOrbPosition ?? 'bottom-right');
                        return (
                          <>
                            <div className="grid grid-cols-2 gap-2">
                              {AI_ORB_POSITIONS.map((pos) => {
                                const isLeft = pos.id === 'bottom-left' || pos.id === 'top-left';
                                const disabled = leftLocked && isLeft;
                                const active = effectivePos === pos.id;
                                const dotClass =
                                  pos.id === 'bottom-right'
                                    ? 'bottom-1.5 right-1.5'
                                    : pos.id === 'bottom-left'
                                      ? 'bottom-1.5 left-1.5'
                                      : pos.id === 'top-right'
                                        ? 'top-1.5 right-1.5'
                                        : 'top-1.5 left-1.5';
                                return (
                                  <button
                                    key={pos.id}
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => updatePreferences({ aiOrbPosition: pos.id })}
                                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                                      disabled
                                        ? 'opacity-40 cursor-not-allowed border-[var(--border-subtle)] bg-white/[0.015] text-[var(--text-muted)]'
                                        : active
                                          ? 'border-cyan/60 bg-cyan/[0.12] text-cyan'
                                          : 'border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                                    }`}
                                  >
                                    <span className="relative h-7 w-10 rounded-md border border-[var(--border-strong)] bg-black/20 shrink-0">
                                      <span
                                        className={`absolute h-2 w-2 rounded-full ${dotClass} ${
                                          active ? 'bg-cyan shadow-[0_0_8px_rgb(var(--accent-cyan))]' : 'bg-[var(--text-muted)]'
                                        }`}
                                      />
                                    </span>
                                    <span className="text-xs font-medium">{pos.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                            {leftLocked && (
                              <p className="text-[11px] text-[var(--text-muted)] leading-snug pt-0.5">
                                Left placements are locked while <span className="text-[var(--text-primary)] font-medium">{layoutStyle === 'rail' ? 'Compact Rail' : 'Classic Sidebar'}</span> is active. Switch Layout Architecture to <span className="text-cyan">Dock</span> or <span className="text-cyan">Top Bar</span> above in Personalization to use them.
                              </p>
                            )}
                          </>
                        );
                      })()}
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">Orb Size</div>
                      <div className="grid grid-cols-3 gap-2">
                        {AI_ORB_SIZES.map((sz) => {
                          const active = (state.preferences.aiOrbSize ?? 'md') === sz.id;
                          return (
                            <button
                              key={sz.id}
                              type="button"
                              onClick={() => updatePreferences({ aiOrbSize: sz.id })}
                              className={`py-3 px-2 rounded-xl border text-xs font-semibold transition-all ${
                                active
                                  ? 'border-cyan/60 bg-cyan/[0.12] text-cyan'
                                  : 'border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              {sz.label}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => window.dispatchEvent(new Event('lifeline:show-brain-popup'))}
                        className="w-full lifeline-btn-ghost text-xs py-2 mt-1"
                      >
                        Preview Connected Popup
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ── TAB 3: TARGETS & AI SPECIFICATIONS ── */}
        {tab === 'targets' && (
          <div className="space-y-5">
            {/* AI Engine Switcher */}
            <section className="lifeline-glass p-6 md:p-7 space-y-4">
              <div>
                <h3 className="font-hero font-bold text-lg">
                  AI chat <span className="font-editorial text-[1.12em]">engine</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Switch freely anytime — LIFELINE always works even without downloads or external servers.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: 'local_brain',
                      title: 'Local Brain (Default)',
                      desc: 'Instant, offline, 0 MB download. Uses your real trends and check-ins.',
                    },
                    {
                      id: 'webllm',
                      title: 'Browser AI (WebLLM)',
                      desc: 'Runs a real offline chat model on your GPU — no Ollama install needed.',
                    },
                    {
                      id: 'ollama',
                      title: 'Self-Hosted (Ollama)',
                      desc: 'Connect to your own Ollama server URL whenever you set one up.',
                      pro: true,
                    },
                  ] as Array<{ id: 'local_brain' | 'webllm' | 'ollama'; title: string; desc: string; pro?: boolean }>
                ).map((opt) => {
                  const active = (state.preferences.aiEngine ?? 'local_brain') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePreferences({ aiEngine: opt.id })}
                      className={`p-4 rounded-2xl border text-left transition-all ${
                        active
                          ? 'border-cyan/60 bg-cyan/[0.12]'
                          : 'border-[var(--border-subtle)] bg-[var(--text-primary)]/[0.03] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className={`text-sm font-semibold ${active ? 'text-cyan' : 'text-[var(--text-primary)]'}`}>
                          {opt.title}
                        </div>
                        {opt.pro && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber/15 text-amber border border-amber/30">
                            PRO
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] mt-1 leading-relaxed">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {(state.preferences.aiEngine ?? 'local_brain') === 'webllm' && (
                <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--text-primary)]/[0.03] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <select
                      value={state.preferences.webllmModel ?? WEBLLM_MODELS[0].id}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        if (PRO_WEBLLM_MODEL_IDS.has(nextId) && !isPro) {
                          notify('Larger offline models are part of LIFELINE Pro.', 'warning');
                          setTab('subscription');
                          return;
                        }
                        updatePreferences({ webllmModel: nextId });
                      }}
                      className="lifeline-input flex-1"
                    >
                      {WEBLLM_MODELS.map((m) => {
                        const locked = PRO_WEBLLM_MODEL_IDS.has(m.id) && !isPro;
                        return (
                          <option key={m.id} value={m.id}>
                            {m.label} · {m.sizeLabel}{locked ? ' [PRO]' : ''} ({m.vramNote})
                          </option>
                        );
                      })}
                    </select>
                    {webLlm.status === 'ready' ? (
                      <button
                        type="button"
                        onClick={() => void unloadWebLlmModel()}
                        className="lifeline-btn-ghost text-xs whitespace-nowrap"
                      >
                        Unload model
                      </button>
                    ) : webLlm.status === 'loading' ? (
                      <button
                        type="button"
                        onClick={() => void cancelWebLlmDownload()}
                        className="lifeline-btn-ghost text-xs text-amber border-amber/40 hover:bg-amber/10 whitespace-nowrap"
                      >
                        Cancel download
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const chosen = state.preferences.webllmModel ?? WEBLLM_MODELS[0].id;
                          if (PRO_WEBLLM_MODEL_IDS.has(chosen) && !isPro) {
                            notify('Upgrade to LIFELINE Pro to download larger models.', 'warning');
                            setTab('subscription');
                            return;
                          }
                          void loadWebLlmModel(chosen);
                        }}
                        className="lifeline-btn-primary text-xs whitespace-nowrap"
                      >
                        Download &amp; Enable
                      </button>
                    )}
                  </div>
                  {webLlm.status === 'loading' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span className="truncate pr-2">{webLlm.progressText}</span>
                        <span className="font-mono shrink-0">{Math.round(webLlm.progress * 100)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                        <div
                          className="h-full bg-cyan transition-all duration-200"
                          style={{ width: `${Math.round(webLlm.progress * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {webLlm.status === 'ready' && (
                    <p className="text-xs text-mint font-medium">{webLlm.progressText}</p>
                  )}
                  {webLlm.status === 'idle' && webLlm.progressText && (
                    <p className="text-xs text-[var(--text-muted)]">{webLlm.progressText}</p>
                  )}
                  {(webLlm.status === 'error' || webLlm.status === 'unsupported') && webLlm.error && (
                    <p className="text-xs text-amber">{webLlm.error}</p>
                  )}
                </div>
              )}

              {(state.preferences.aiEngine ?? 'local_brain') === 'ollama' && (
                <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--text-primary)]/[0.03] space-y-2.5">
                  {isPro ? (
                    <>
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-[var(--text-secondary)] block">Ollama Server URL</label>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-mint/15 text-mint">
                          Pro unlocked
                        </span>
                      </div>
                      <input
                        value={state.preferences.ollamaUrl ?? 'http://localhost:11434'}
                        onChange={(e) => updatePreferences({ ollamaUrl: e.target.value })}
                        placeholder="http://localhost:11434"
                        className="lifeline-input"
                      />
                      <p className="text-[11px] text-[var(--text-muted)]">
                        If your Ollama server isn’t running or unreachable, LIFELINE automatically falls back to Local Brain.
                      </p>
                    </>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold flex items-center gap-2">
                          Custom Ollama Server URL
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber/15 text-amber border border-amber/30">
                            PRO
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          Connect your own home PC, VPS, or cloud GPU Ollama server with LIFELINE Pro.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('subscription')}
                        className="lifeline-btn-primary text-xs whitespace-nowrap shrink-0"
                      >
                        View Pro Plan
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              <section className="lifeline-glass p-6 md:p-7 space-y-5">
                <div className="flex items-center gap-2.5">
                  <Target className="w-4 h-4 text-cyan" />
                  <h3 className="font-hero font-bold text-lg">
                    Daily <span className="font-editorial text-[1.12em]">targets</span>
                  </h3>
                </div>

                {/* Quick Target Presets */}
                <div className="grid grid-cols-2 gap-2">
                  {TARGET_PRESETS.map((tp) => (
                    <button
                      key={tp.label}
                      type="button"
                      onClick={() => {
                        updatePreferences({
                          dailyStudyTargetMin: tp.study,
                          dailyWaterTargetMl: tp.water,
                          dailyCalorieTarget: tp.kcal,
                          dailyProteinTargetG: tp.protein,
                        });
                        notify(`Applied "${tp.label}" targets`);
                      }}
                      className="rounded-xl p-2.5 border border-[var(--border-subtle)] bg-white/[0.03] hover:border-cyan/45 hover:bg-cyan/[0.08] text-left transition-all"
                    >
                      <div className="text-xs font-semibold">{tp.label}</div>
                      <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{tp.desc}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3.5 pt-2 border-t border-[var(--border-subtle)]">
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] block mb-1.5">Study Target (min)</label>
                    <input
                      type="number"
                      min={30}
                      max={720}
                      step={15}
                      value={state.preferences.dailyStudyTargetMin}
                      onChange={(e) =>
                        updatePreferences({ dailyStudyTargetMin: Math.max(30, Number(e.target.value) || 30) })
                      }
                      className="lifeline-input tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] block mb-1.5">Water Target (ml)</label>
                    <input
                      type="number"
                      min={500}
                      max={6000}
                      step={100}
                      value={state.preferences.dailyWaterTargetMl}
                      onChange={(e) =>
                        updatePreferences({ dailyWaterTargetMl: Math.max(500, Number(e.target.value) || 500) })
                      }
                      className="lifeline-input tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] block mb-1.5">Calories (kcal)</label>
                    <input
                      type="number"
                      min={1000}
                      max={5000}
                      step={50}
                      value={state.preferences.dailyCalorieTarget}
                      onChange={(e) =>
                        updatePreferences({ dailyCalorieTarget: Math.max(1000, Number(e.target.value) || 1000) })
                      }
                      className="lifeline-input tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] block mb-1.5">Protein (g)</label>
                    <input
                      type="number"
                      min={20}
                      max={300}
                      step={5}
                      value={state.preferences.dailyProteinTargetG}
                      onChange={(e) =>
                        updatePreferences({ dailyProteinTargetG: Math.max(20, Number(e.target.value) || 20) })
                      }
                      className="lifeline-input tabular-nums"
                    />
                  </div>
                </div>
              </section>

              <section className="lifeline-card p-6 md:p-7 space-y-5">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-cyan" />
                  <h3 className="font-hero font-bold text-lg">
                    AI <span className="font-editorial text-[1.12em]">specifications</span>
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['calm_supportive', 'Calm & supportive', 'Gentle guidance'],
                      ['concise_direct', 'Concise & direct', 'Short action bullets'],
                      ['analytical', 'Analytical', 'Pattern & data focus'],
                      ['warm_conversational', 'Warm & friendly', 'Natural chat'],
                    ] as const
                  ).map(([id, label, desc]) => {
                    const active = state.preferences.aiTone === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updatePreferences({ aiTone: id })}
                        className={`rounded-2xl p-3 border text-left transition-all ${
                          active
                            ? 'bg-cyan/[0.12] border-cyan/45'
                            : 'bg-white/[0.03] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className={`text-xs font-semibold ${active ? 'text-cyan' : ''}`}>{label}</div>
                        <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{desc}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Response Length</div>
                    <div className="flex p-1 rounded-xl bg-white/[0.04] border border-[var(--border-subtle)] gap-0.5">
                      {(['brief', 'balanced', 'detailed'] as const).map((v) => {
                        const active = (state.preferences.aiVerbosity ?? 'balanced') === v;
                        return (
                          <button
                            key={v}
                            type="button"
                            onClick={() => updatePreferences({ aiVerbosity: v })}
                            className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                              active ? 'bg-cyan/[0.15] text-cyan' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {v}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-[var(--text-muted)]">Proactivity</div>
                    <div className="flex p-1 rounded-xl bg-white/[0.04] border border-[var(--border-subtle)] gap-0.5">
                      {(
                        [
                          ['on_demand', 'Manual'],
                          ['gentle', 'Gentle'],
                          ['active', 'Active'],
                        ] as const
                      ).map(([id, label]) => {
                        const active = (state.preferences.aiProactivity ?? 'gentle') === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => updatePreferences({ aiProactivity: id })}
                            className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                              active ? 'bg-cyan/[0.15] text-cyan' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-1 border-t border-[var(--border-subtle)]">
                  <ToggleRow
                    label="Explain Context Used"
                    description="Show which logs/modules informed each AI reply."
                    checked={state.preferences.aiExplainContext !== false}
                    onChange={(v) => updatePreferences({ aiExplainContext: v })}
                  />
                  <ToggleRow
                    label="Propose Memory Patterns"
                    description="Save inferred observations as pending for your approval."
                    checked={state.preferences.aiAutoSuggestPatterns !== false}
                    onChange={(v) => updatePreferences({ aiAutoSuggestPatterns: v })}
                  />
                </div>
              </section>
            </div>
            {/* AI Context Permissions */}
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
              {consentLabels.map((item) => (
                <ToggleRow
                  key={item.key}
                  label={item.label}
                  description={state.preferences.consents[item.key] ? 'Accessible to AI Companion' : 'Blocked from AI context'}
                  checked={state.preferences.consents[item.key]}
                  onChange={(v) => updateConsent(item.key, v)}
                />
              ))}
              </div>
            </section>
          </div>
        )}

        {/* ── TAB 4: VOICE (2 Women + 2 Men SVG Voice Selector) ── */}
        {tab === 'voice' && (
          <section className="lifeline-glass p-6 md:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-hero font-bold text-lg">
                  Voice &amp; <span className="font-editorial text-[1.12em]">audio</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Choose from 4 companion voices — 2 women and 2 men — tuned to your selected language.
                </p>
              </div>
              <button
                type="button"
                onClick={() => speakText(t.voiceSample, { force: true })}
                className="lifeline-btn-primary py-1.5 px-3.5 text-xs"
              >
                <Volume2 className="w-3.5 h-3.5" /> Test Voice
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {VOICE_PROFILES.map((v) => {
                const active = (state.voice.selectedVoice || 'aria') === v.id;
                return (
                  <div
                    key={v.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => updateVoice({ selectedVoice: v.id })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        updateVoice({ selectedVoice: v.id });
                      }
                    }}
                    className={`flex items-center gap-3.5 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      active
                        ? 'bg-cyan/[0.12] border-cyan/50 shadow-[0_10px_28px_-14px_rgb(var(--accent-cyan)/0.55)]'
                        : 'bg-white/[0.03] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <VoiceAvatarSvg id={v.id} className="h-14 w-14 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-hero font-bold text-sm ${active ? 'text-cyan' : ''}`}>
                          {v.name}
                        </span>
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-medium border border-[var(--border-subtle)] bg-white/[0.05] text-[var(--text-secondary)]">
                          {v.gender === 'female' ? 'Woman' : 'Man'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{v.style}</div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateVoice({ selectedVoice: v.id });
                        speakText(t.voiceSample, { force: true, voiceId: v.id });
                      }}
                      aria-label={`Preview ${v.name}`}
                      className="shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold border border-cyan/35 bg-cyan/10 text-cyan hover:bg-cyan/20 transition-colors"
                    >
                      Play
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)]">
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
                label="Speak Live Life Updates"
                description="Let the Brain Pulse popup read its message aloud whenever it appears."
                checked={Boolean(state.voice.speakBrainUpdates)}
                onChange={(v) =>
                  updateVoice(
                    v
                      ? { speakBrainUpdates: true, voiceOutputEnabled: true }
                      : { speakBrainUpdates: false }
                  )
                }
              />
              <ToggleRow
                label="Retain Raw Audio Recordings"
                description="Off by default. When disabled, audio is discarded after transcription."
                checked={state.voice.retainRawAudio}
                onChange={(v) => updateVoice({ retainRawAudio: v })}
              />
            </div>

            <div className="pt-3 flex items-center gap-4 border-t border-[var(--border-subtle)]">
              <span className="text-xs text-[var(--text-secondary)]">Speaking Speed</span>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.05}
                value={state.voice.speakingRate}
                onChange={(e) => updateVoice({ speakingRate: Number(e.target.value) })}
                className="flex-1"
              />
              <span className="font-mono text-xs tabular-nums">{state.voice.speakingRate.toFixed(2)}×</span>
            </div>
          </section>
        )}

        {/* ── TAB 5: PRIVACY, LOGIN INFO, DEVICES & MFA QR ── */}
        {tab === 'security' && (
          <div className="space-y-5">
            {/* Login Info & Status */}
            <section className="lifeline-glass p-6 md:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-mint" />
                  <h3 className="font-hero font-bold text-lg">
                    Login <span className="font-editorial text-[1.12em]">information</span>
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/15 border border-mint/25 px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-mint">
                  <Check className="h-3 w-3" /> Verified account
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                    <Mail className="h-3 w-3 text-cyan" /> Email
                  </div>
                  <div className="text-xs font-semibold truncate">{state.preferences.email}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">Sign-in Method</div>
                  <div className="text-xs font-semibold">
                    Gmail OTP{state.preferences.security.mfaEnabled ? ' + TOTP MFA' : ''}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">Last Sign-in</div>
                  <div className="text-xs font-semibold truncate">{lastSignedInStr}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">Bot Protection</div>
                  <div className="text-xs font-semibold text-mint">Turnstile ready</div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {/* MFA with Scannable QR Code */}
              <section className="lifeline-glass p-6 md:p-7 space-y-4">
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
                  Scan a real QR code with Google Authenticator, Authy, 1Password, or Apple Passwords to add a 6-digit login challenge.
                </p>

                {!state.preferences.security.mfaEnabled && !mfaDraftSecret && (
                  <button type="button" onClick={startMfaSetup} className="lifeline-btn-primary text-xs">
                    Set up MFA with QR Code
                  </button>
                )}

                {mfaDraftSecret && (
                  <div className="p-5 rounded-2xl bg-white/[0.03] border border-cyan/30 space-y-4">
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="shrink-0 rounded-2xl bg-white p-3 shadow-md">
                        <QRCodeSVG value={totpUri} size={136} level="M" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                        <div className="text-xs font-semibold">1. Scan with your authenticator app</div>
                        <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                          Or manually enter this setup key:
                        </p>
                        <div className="flex items-center gap-2">
                          <code className="flex-1 font-mono text-[11px] tracking-wider text-cyan break-all bg-[var(--surface-highlight)] p-2 rounded-xl border border-[var(--border-subtle)]">
                            {mfaDraftSecret}
                          </code>
                          <button
                            type="button"
                            onClick={() => copyText(mfaDraftSecret, 'Setup key')}
                            aria-label="Copy setup key"
                            className="p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-cyan/[0.08] text-cyan shrink-0"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">2. Backup recovery codes</span>
                        <button
                          type="button"
                          onClick={() => copyText(mfaDraftCodes.join('\n'), 'Recovery codes')}
                          className="text-[11px] font-semibold text-cyan hover:underline inline-flex items-center gap-1"
                        >
                          <Copy className="h-3 w-3" /> Copy all
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
                        {mfaDraftCodes.map((c) => (
                          <span
                            key={c}
                            className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-highlight)] border border-[var(--border-subtle)] text-center"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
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
                        className="lifeline-btn-primary text-xs disabled:opacity-40"
                      >
                        Confirm
                      </button>
                      <button type="button" onClick={() => setMfaDraftSecret(null)} className="lifeline-btn-ghost text-xs">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {state.preferences.security.mfaEnabled && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
                    <div className="text-xs text-[var(--text-secondary)]">
                      {state.preferences.security.recoveryCodes.length} backup recovery codes saved.
                    </div>
                    <button type="button" onClick={disableMfa} className="lifeline-btn-ghost text-xs">
                      Disable MFA
                    </button>
                  </div>
                )}
              </section>

              {/* Logged-In Devices & Sessions */}
              <section className="lifeline-card p-6 md:p-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Monitor className="w-4 h-4 text-cyan" />
                    <h3 className="font-hero font-bold text-lg">
                      Active <span className="font-editorial text-[1.12em]">devices</span>
                    </h3>
                  </div>
                  {otherSessions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const token = localStorage.getItem('lifeline_jwt_v1');
                        if (token) {
                          void fetch(apiUrl('/api/auth/devices/revoke-others'), {
                            method: 'POST',
                            headers: { Authorization: `Bearer ${token}` },
                          });
                        }
                        setOtherSessions([]);
                        notify('Signed out of all other devices');
                      }}
                      className="text-xs font-semibold text-rose hover:underline"
                    >
                      Sign out others
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {/* Current live-detected device */}
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-cyan/[0.08] border border-cyan/30">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan/15 text-cyan">
                      {currentDevice.kind === 'mobile' ? (
                        <Smartphone className="h-4 w-4" />
                      ) : (
                        <Laptop className="h-4 w-4" />
                      )}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold truncate">{currentDevice.name}</span>
                        <span className="rounded-full bg-mint/15 border border-mint/25 px-2 py-0.5 text-[10px] font-semibold text-mint shrink-0">
                          This device
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">Active now · {state.preferences.timezone}</div>
                    </div>
                  </div>

                  {/* Other sessions */}
                  {otherSessions.map((sess) => (
                    <div
                      key={sess.id}
                      className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)]"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-[var(--text-secondary)]">
                        {sess.kind === 'mobile' ? (
                          <Smartphone className="h-4 w-4" />
                        ) : (
                          <Laptop className="h-4 w-4" />
                        )}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold truncate">{sess.name}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {sess.lastActive} · {sess.location}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const token = localStorage.getItem('lifeline_jwt_v1');
                          if (token) {
                            void fetch(apiUrl(`/api/auth/devices/${encodeURIComponent(sess.id)}`), {
                              method: 'DELETE',
                              headers: { Authorization: `Bearer ${token}` },
                            });
                          }
                          setOtherSessions((prev) => prev.filter((x) => x.id !== sess.id));
                          notify(`Signed out ${sess.name}`, 'info');
                        }}
                        className="rounded-full px-3 py-1 text-[11px] font-medium border border-[var(--border-subtle)] hover:border-rose/40 hover:text-rose transition-colors"
                      >
                        Revoke
                      </button>
                    </div>
                  ))}
                  {otherSessions.length === 0 && (
                    <p className="text-xs text-[var(--text-muted)] text-center py-2">
                      Only this device is currently signed in.
                    </p>
                  )}
                </div>
              </section>
            </div>

          </div>
        )}

        {/* ── TAB 6: SUBSCRIPTION MODEL ── */}
        {tab === 'subscription' && (
          <div className="space-y-5">
            {/* Hero Current Plan Banner */}
            <section
              className="relative overflow-hidden rounded-3xl border p-6 md:p-7"
              style={
                isPro
                  ? {
                      borderColor: 'rgb(var(--accent-cyan) / 0.5)',
                      background:
                        'linear-gradient(135deg, rgb(var(--accent-cyan) / 0.16), rgb(var(--accent-sky) / 0.08) 55%, transparent)',
                    }
                  : {
                      borderColor: 'var(--border-subtle)',
                      background:
                        'linear-gradient(135deg, rgb(var(--accent-amber) / 0.08), transparent 60%)',
                    }
              }
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full blur-3xl opacity-35"
                style={{ background: isPro ? 'rgb(var(--accent-cyan))' : 'rgb(var(--accent-amber))' }}
              />
              <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                        isPro
                          ? 'bg-cyan/15 text-cyan border-cyan/40'
                          : 'bg-[var(--text-primary)]/[0.06] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                      }`}
                    >
                      {isPro ? 'Active · LIFELINE Pro' : 'Current Plan · Free'}
                    </span>
                    {isPro && (
                      <span className="text-[11px] font-medium text-mint">All features unlocked</span>
                    )}
                  </div>
                  <h3 className="font-hero font-extrabold text-2xl">
                    {isPro ? (
                      <>You’re on <span className="font-editorial text-[1.1em] text-cyan">Pro.</span></>
                    ) : (
                      <>Ready to unlock <span className="font-editorial text-[1.1em] text-cyan">everything?</span></>
                    )}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-xl leading-relaxed">
                    {isPro
                      ? `Thanks for supporting LIFELINE${state.preferences.email ? ` (${state.preferences.email})` : ''}. Custom Ollama servers, larger offline AI models, multi-device sync, and full customization are all active.`
                      : 'Free covers all your daily tracking and Local Brain insights. Upgrade to Pro for custom Ollama server URLs, larger offline AI models, encrypted multi-device sync, and 90-day exports.'}
                  </p>
                </div>

                <div className="shrink-0 flex flex-col items-start sm:items-end gap-1.5">
                  {isPro ? (
                    <button
                      type="button"
                      onClick={() => {
                        updatePreferences({ subscriptionPlan: 'free' });
                        notify('Switched to Free plan (preview)', 'info');
                      }}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] underline underline-offset-4"
                    >
                      Switch to Free (preview)
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          updatePreferences({ subscriptionPlan: 'pro' });
                          notify('LIFELINE Pro unlocked (local preview)!', 'success');
                        }}
                        className="lifeline-btn-primary text-xs px-5 py-2.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Upgrade to Pro
                      </button>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {billingCycle === 'monthly' ? '$6/month' : '$49/year · save 32%'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* Plan Details / Comparison */}
            {isPro ? (
              <section className="lifeline-glass p-6 md:p-7 space-y-4">
                <div>
                  <h4 className="font-hero font-bold text-base">Included with your Pro plan</h4>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Every capability below is active on your account{state.preferences.email ? ` · ${state.preferences.email}` : ''}.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PRO_FEATURES.map((f) => (
                    <div
                      key={f}
                      className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-cyan/20 text-xs text-[var(--text-primary)]"
                    >
                      <Check className="w-4 h-4 text-mint shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <section className="lifeline-glass p-6 md:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-hero font-bold text-base">Compare Free &amp; Pro</h4>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Local preview toggle — connect Stripe or Razorpay when ready for live billing.
                    </p>
                  </div>
                  <div className="inline-flex rounded-full p-1 border border-[var(--border-subtle)] bg-[var(--text-primary)]/[0.03] text-xs">
                    <button
                      type="button"
                      onClick={() => setBillingCycle('monthly')}
                      className={`px-3 py-1 rounded-full font-semibold transition-colors ${billingCycle === 'monthly' ? 'bg-cyan/15 text-cyan' : 'text-[var(--text-muted)]'}`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingCycle('yearly')}
                      className={`px-3 py-1 rounded-full font-semibold transition-colors ${billingCycle === 'yearly' ? 'bg-cyan/15 text-cyan' : 'text-[var(--text-muted)]'}`}
                    >
                      Yearly (Save 32%)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--text-primary)]/[0.02] space-y-4">
                    <div>
                      <div className="text-sm font-bold">Free</div>
                      <div className="font-hero text-2xl font-extrabold mt-1">
                        $0 <span className="text-xs font-normal text-[var(--text-muted)]">/ forever</span>
                      </div>
                    </div>
                    <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                      {FREE_FEATURES.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <span className="text-mint mt-0.5">✓</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="w-full py-2 text-center text-xs font-semibold rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)]">
                      Current Plan
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl border border-cyan/50 bg-cyan/[0.07] space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold flex items-center gap-2">
                          LIFELINE Pro
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber/15 text-amber border border-amber/30">
                            Recommended
                          </span>
                        </div>
                        <div className="font-hero text-2xl font-extrabold mt-1">
                          {billingCycle === 'monthly' ? '$6' : '$49'}{' '}
                          <span className="text-xs font-normal text-[var(--text-muted)]">
                            / {billingCycle === 'monthly' ? 'month' : 'year'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                      {PRO_FEATURES.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <span className="text-cyan mt-0.5">★</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        updatePreferences({ subscriptionPlan: 'pro' });
                        notify('LIFELINE Pro unlocked (local preview)!', 'success');
                      }}
                      className="w-full py-2.5 text-xs lifeline-btn-primary justify-center"
                    >
                      Upgrade to Pro (Preview)
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ── TAB 7: DATA MANAGEMENT ── */}
        {tab === 'data' && (
          <div className="space-y-5">
            <section className="lifeline-glass p-6 md:p-7 space-y-5">
              <div>
                <h3 className="font-hero font-bold text-lg flex items-center gap-2">
                  <Database className="w-4 h-4 text-cyan" />
                  <span>Data <span className="font-editorial text-[1.12em]">management</span></span>
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Export your records, restore backups, and review what is stored on your device.
                </p>
              </div>

              {storageInfo && (
                <div className="p-4 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                    <span className="text-[var(--text-secondary)]">On-device browser storage</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {storageInfo.usedMb} MB used · {storageInfo.quotaGb} GB available
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                    <div
                      className="h-full bg-cyan rounded-full"
                      style={{ width: `${Math.max(1, Math.min(100, (storageInfo.usedMb / (storageInfo.quotaGb * 1024)) * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Export & Restore */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button type="button" onClick={handleExportJson} className="lifeline-btn-primary text-xs justify-center py-2.5">
                  <Download className="w-4 h-4" /> Export JSON
                </button>
                <button type="button" onClick={() => importInputRef.current?.click()} className="lifeline-btn-ghost text-xs justify-center py-2.5">
                  <Upload className="w-4 h-4 text-cyan" /> Import JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const header = 'Date,Title,Category,Start,End,DurationMin,Status\n';
                    const rows = state.activities
                      .map((a) =>
                        [a.date, `"${a.title.replace(/"/g, '""')}"`, a.category, a.startTime, a.endTime, a.durationMin, a.status].join(',')
                      )
                      .join('\n');
                    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `lifeline-activities-${new Date().toISOString().slice(0, 10)}.csv`;
                    link.click();
                    URL.revokeObjectURL(url);
                    notify('Exported activities CSV', 'success');
                  }}
                  className="lifeline-btn-ghost text-xs justify-center py-2.5"
                >
                  <Download className="w-4 h-4 text-mint" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(state.memories, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `lifeline-memories-${new Date().toISOString().slice(0, 10)}.json`;
                    link.click();
                    URL.revokeObjectURL(url);
                    notify('Exported personal memories', 'success');
                  }}
                  className="lifeline-btn-ghost text-xs justify-center py-2.5"
                >
                  <Download className="w-4 h-4 text-cyan" /> Export Memories
                </button>
              </div>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="hidden"
              />
            </section>

            {/* Live Record Inventory */}
            <section className="lifeline-glass p-6 md:p-7 space-y-4">
              <div>
                <h3 className="font-hero font-bold text-base">Your stored records</h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Live counts currently saved in your workspace.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['Activities', state.activities.length],
                  ['Subjects', state.subjects.length],
                  ['Workouts', state.workouts.length],
                  ['Meals', state.meals.length],
                  ['Sleep logs', state.sleepLogs.length],
                  ['Goals', state.goals.length],
                  ['Journal entries', state.journalEntries.length],
                  ['Memories', state.memories.length],
                ].map(([label, count]) => (
                  <div key={String(label)} className="p-3.5 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)]">
                    <div className="text-[11px] text-[var(--text-muted)]">{label}</div>
                    <div className="font-mono text-xl font-bold mt-1 tabular-nums">{count}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Sync & Privacy Toggles */}
            <section className="lifeline-glass p-6 md:p-7 space-y-3">
              <div>
                <h3 className="font-hero font-bold text-base">Sync &amp; backup preferences</h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Choose what LIFELINE syncs with your Neon account.</p>
              </div>
              <ToggleRow
                label="Keep Journal Private (Local Only)"
                description="Journal entries stay strictly on your device unless you opt in."
                checked={!state.preferences.consents.aiAccessJournal}
                onChange={(v) => updateConsent('aiAccessJournal', !v)}
              />
              <ToggleRow
                label="Keep Relationships Private (Local Only)"
                description="People and moments remain excluded from AI context unless allowed."
                checked={!state.preferences.consents.aiAccessRelationships}
                onChange={(v) => updateConsent('aiAccessRelationships', !v)}
              />
              <ToggleRow
                label="Include Activity Logs in Intelligence"
                description="Allow your daily timeline to improve focus-hour and energy insights."
                checked={state.preferences.consents.aiAccessActivities}
                onChange={(v) => updateConsent('aiAccessActivities', v)}
              />
            </section>
          </div>
        )}

        {/* ── TAB 8: AUTHENTICATION & SESSIONS ── */}
        {tab === 'account' && (
          <div className="space-y-5">
            <section className="lifeline-glass p-6 md:p-7 space-y-5">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-cyan">Section 3 · Account Control</div>
                <h3 className="font-hero font-bold text-lg mt-0.5 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-cyan" />
                  <span>Authentication &amp; <span className="font-editorial text-[1.12em]">sessions</span></span>
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Update your password, sign out of active devices, or permanently delete your account from Neon Postgres.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Change Password */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (newPass.length < 8) {
                      notify('New password must be at least 8 characters.', 'warning');
                      return;
                    }
                    const token = localStorage.getItem('lifeline_jwt_v1');
                    if (!token) {
                      notify('Please sign in again to change your password.', 'warning');
                      return;
                    }
                    setPassBusy(true);
                    try {
                      const res = await fetch(apiUrl('/api/auth/change-password'), {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({ currentPassword: curPass, newPassword: newPass }),
                      });
                      const data = (await res.json().catch(() => ({}))) as { error?: string };
                      if (!res.ok) {
                        notify(data.error || 'Could not update password.', 'warning');
                      } else {
                        setCurPass('');
                        setNewPass('');
                        notify('Password updated successfully!', 'success');
                      }
                    } catch {
                      notify('Could not reach backend server.', 'warning');
                    } finally {
                      setPassBusy(false);
                    }
                  }}
                  className="p-4 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)] space-y-3"
                >
                  <div className="text-sm font-semibold">Change Password</div>
                  <input
                    type="password"
                    required
                    value={curPass}
                    onChange={(e) => setCurPass(e.target.value)}
                    placeholder="Current password"
                    className="lifeline-input text-xs"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="New password (min 8 characters)"
                    className="lifeline-input text-xs"
                  />
                  <button type="submit" disabled={passBusy} className="lifeline-btn-primary text-xs w-full justify-center py-2">
                    {passBusy ? 'Updating…' : 'Update Password'}
                  </button>
                </form>

                {/* Sign Out & Session Controls */}
                <div className="p-4 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)] space-y-3 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="text-sm font-semibold">Session Actions</div>
                    <p className="text-xs text-[var(--text-muted)]">
                      Signed in as <span className="font-medium text-[var(--text-primary)]">{state.preferences.email || 'Local user'}</span>.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const token = localStorage.getItem('lifeline_jwt_v1');
                        if (token) {
                          void fetch(apiUrl('/api/auth/devices/revoke-others'), {
                            method: 'POST',
                            headers: { Authorization: `Bearer ${token}` },
                          });
                        }
                        setOtherSessions([]);
                        notify('Signed out of all other devices', 'info');
                      }}
                      className="lifeline-btn-ghost text-xs flex-1 justify-center py-2.5"
                    >
                      Sign Out Others
                    </button>
                    <button
                      type="button"
                      onClick={signOut}
                      className="inline-flex flex-1 items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border border-rose/35 text-rose hover:bg-rose/10 transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              </div>

              {/* Danger Zone: Delete Account */}
              <div className="p-5 rounded-2xl border border-rose/35 bg-rose/[0.05] space-y-3">
                <div>
                  <div className="text-sm font-bold text-rose">Delete Account Permanently</div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                    Removes your account, profile, preferences, active devices, and synced data from Neon Postgres forever. Type <span className="font-mono font-semibold text-rose">DELETE</span> to confirm.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder='Type "DELETE" to confirm'
                    className="lifeline-input text-xs sm:max-w-xs"
                  />
                  <button
                    type="button"
                    disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE' || deleteBusy}
                    onClick={async () => {
                      const token = localStorage.getItem('lifeline_jwt_v1');
                      setDeleteBusy(true);
                      try {
                        if (token) {
                          const res = await fetch(apiUrl('/api/auth/account'), {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${token}` },
                          });
                          if (!res.ok) {
                            const d = (await res.json().catch(() => ({}))) as { error?: string };
                            notify(d.error || 'Could not delete account.', 'warning');
                            setDeleteBusy(false);
                            return;
                          }
                        }
                        if (typeof indexedDB !== 'undefined') indexedDB.deleteDatabase('lifeline_intelligence_db');
                        setDeleteConfirmText('');
                        signOut();
                        notify('Your account has been permanently deleted.', 'info');
                      } catch {
                        notify('Could not reach backend server.', 'warning');
                      } finally {
                        setDeleteBusy(false);
                      }
                    }}
                    className="px-5 py-2.5 rounded-full text-xs font-semibold bg-rose text-white disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
                  >
                    {deleteBusy ? 'Deleting…' : 'Delete My Account'}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
      </motion.div>
      </div>
    </div>
  );
}
