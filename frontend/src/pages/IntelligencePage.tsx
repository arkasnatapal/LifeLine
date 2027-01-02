import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { apiUrl } from '@/lib/api';
import { PageHero } from '@/components/VibeHero';
import {
  detectDeviceCapabilities,
  intelligenceIdb,
  seedInitialMemoriesIfEmpty,
  upsertMemory,
  type DeviceCapabilities,
  type IntelligenceReport,
  type MemoryCategory,
  type PersistentMemory,
} from '@/lib/intelligence';
import { runIntelligenceInWorker } from '@/lib/intelligence/workerClient';

const MEMORY_TABS: Array<{ id: 'all' | MemoryCategory; label: string }> = [
  { id: 'all', label: 'Everything' },
  { id: 'profile', label: 'About you' },
  { id: 'goal', label: 'Goals' },
  { id: 'behavioural', label: 'Habits' },
  { id: 'episodic', label: 'Past moments' },
  { id: 'contextual', label: 'Notes' },
];

const CATEGORY_FRIENDLY: Record<MemoryCategory, string> = {
  profile: 'About you',
  goal: 'Goal',
  behavioural: 'Habit',
  episodic: 'Past moment',
  contextual: 'Note',
};

function linkStrengthLabel(r: number): string {
  const abs = Math.abs(r);
  if (abs >= 0.7) return 'Strong link';
  if (abs >= 0.4) return 'Noticeable link';
  if (abs >= 0.2) return 'Mild link';
  return 'Still checking';
}

function driftLabel(drift?: string): string {
  switch (drift) {
    case 'improving':
      return 'Getting stronger';
    case 'declining':
      return 'Slipping a bit';
    case 'steady':
      return 'Holding steady';
    default:
      return 'Still learning';
  }
}

export function IntelligencePage() {
  const { state, notify, setActiveRoute } = useLifeline();
  const [caps, setCaps] = useState<DeviceCapabilities | null>(null);
  const [report, setReport] = useState<IntelligenceReport | null>(null);
  const [memories, setMemories] = useState<PersistentMemory[]>([]);
  const [memFilter, setMemFilter] = useState<'all' | MemoryCategory>('all');
  const [newMemText, setNewMemText] = useState('');
  const [newMemCat, setNewMemCat] = useState<MemoryCategory>('profile');
  const [running, setRunning] = useState(false);
  const [serverStatus, setServerStatus] = useState<{
    checked: boolean;
    postgres?: boolean;
    pythonReachable?: boolean;
    ollamaConfigured?: boolean;
  }>({ checked: false });

  const checkServerStatus = async () => {
    try {
      const resp = await fetch(apiUrl('/api/intelligence/status'), { signal: AbortSignal.timeout(2500) });
      if (!resp.ok) {
        setServerStatus({ checked: true, postgres: false, pythonReachable: false, ollamaConfigured: false });
        return;
      }
      const data = await resp.json();
      setServerStatus({
        checked: true,
        postgres: Boolean(data?.postgres?.connected),
        pythonReachable: Boolean(data?.pythonService?.reachable),
        ollamaConfigured: Boolean(data?.pythonService?.capabilities?.ollamaConfigured),
      });
    } catch {
      setServerStatus({ checked: true, postgres: false, pythonReachable: false, ollamaConfigured: false });
    }
  };

  const refreshAll = async () => {
    setRunning(true);
    try {
      const [c, r, m] = await Promise.all([
        detectDeviceCapabilities(),
        runIntelligenceInWorker(state),
        seedInitialMemoriesIfEmpty(state.memories),
      ]);
      setCaps(c);
      setReport(r);
      setMemories(m);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    void refreshAll();
  }, [state.activities.length, state.sleepLogs.length, state.checkIns.length, state.weeklyTrends.length]);

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemText.trim()) return;
    await upsertMemory({
      category: newMemCat,
      content: newMemText.trim(),
      tags: [newMemCat],
      source: 'user_explicit',
      status: 'confirmed',
      confidence: 1,
      consentScope: 'general',
    });
    setNewMemText('');
    setMemories(await intelligenceIdb.getAllMemories());
    notify('Saved privately on your device', 'success');
  };

  const handleConfirm = async (mem: PersistentMemory) => {
    await intelligenceIdb.putMemory({ ...mem, status: 'confirmed', updatedAt: new Date().toISOString() });
    setMemories(await intelligenceIdb.getAllMemories());
  };

  const handleDelete = async (id: string) => {
    await intelligenceIdb.deleteMemory(id);
    setMemories(await intelligenceIdb.getAllMemories());
    notify('Removed from what LIFELINE remembers', 'info');
  };

  const handleExport = async () => {
    const bundle = await intelligenceIdb.exportBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifeline-my-insights-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded your personal backup', 'success');
  };

  const filteredMemories =
    memFilter === 'all' ? memories : memories.filter((m) => m.category === memFilter);

  const stageText =
    report?.predictions.confidenceStage === 'personalized'
      ? 'Knows your rhythm'
      : report?.predictions.confidenceStage === 'warming_up'
        ? 'Getting to know you'
        : 'Just getting started';

  const accuracySummary =
    report?.predictions.outOfSampleEnergyMae != null
      ? `Usually within ${Math.max(0.5, Math.round(report.predictions.outOfSampleEnergyMae * 2) / 2)} pt`
      : 'Checking soon';

  const quietHoursText = report?.predictions.quietHours.length
    ? report.predictions.quietHours
        .map((h) => {
          const suffix = h >= 12 ? 'PM' : 'AM';
          const hr = h % 12 === 0 ? 12 : h % 12;
          return `${hr} ${suffix}`;
        })
        .join(', ')
    : 'None yet';

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Private & On Your Device"
        lead="How LIFELINE"
        accent="knows you."
        description="Everything here comes directly from your own days. It quietly learns what helps you feel and do your best — without sending your private life to any cloud AI."
        right={
          <div className="flex items-center gap-2">
            <button onClick={handleExport} className="lifeline-btn-ghost text-xs">
              <Download className="w-3.5 h-3.5" /> Save Backup
            </button>
            <button onClick={() => void refreshAll()} disabled={running} className="lifeline-btn-primary text-xs">
              <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        }
      />

      {/* Friendly Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="lifeline-glass p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-cyan">
            <Sparkles className="w-3.5 h-3.5" /> How well it knows you
          </div>
          <div className="font-hero font-extrabold text-xl mt-2">
            {stageText}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {report ? `Based on ${report.predictions.samplesUsed} days you logged` : 'Loading your days…'}
          </p>
        </div>

        <div className="lifeline-glass p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-mint">
            <HeartHandshake className="w-3.5 h-3.5" /> Guess accuracy
          </div>
          <div className="font-hero font-extrabold text-xl mt-2">
            {accuracySummary}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {report?.predictions.resolvedPredictionCount
              ? `Checked against ${report.predictions.resolvedPredictionCount} real check-in(s)`
              : 'Improves automatically as you check in'}
          </p>
        </div>

        <div className="lifeline-glass p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-cyan">
            <Clock className="w-3.5 h-3.5" /> Best focus time
          </div>
          <div className="font-hero font-extrabold text-xl mt-2">
            {report?.behavioural.peakWindow ?? 'Still spotting'}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {report?.behavioural.peakWindow
              ? 'When you get the most deep work done'
              : 'Log a few more study or work blocks'}
          </p>
        </div>

        <div className="lifeline-glass p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-cyan">
            <ShieldCheck className="w-3.5 h-3.5" /> Saved privately
          </div>
          <div className="font-hero font-extrabold text-xl mt-2 tabular-nums">
            {memories.length} {memories.length === 1 ? 'note' : 'notes'}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {caps?.storageUsageMb != null && caps?.storageQuotaMb != null
              ? `Using ${caps.storageUsageMb} MB of ${caps.storageQuotaMb >= 1024 ? `${(caps.storageQuotaMb / 1024).toFixed(1)} GB` : `${caps.storageQuotaMb} MB`} available`
              : caps?.storageUsageMb != null
                ? `Using only ${caps.storageUsageMb} MB on this device`
                : 'Kept only on your phone or laptop'}
          </p>
        </div>
      </div>

      {/* Your Daily Rhythm & Tomorrow's Lookahead */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 lifeline-glass p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-hero font-bold text-lg">
              Your daily <span className="font-editorial text-[1.1em]">rhythm</span>
            </h3>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)]">
              Updated automatically
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)]">
              <div className="text-[11px] text-[var(--text-muted)]">Best hours</div>
              <div className="text-sm font-semibold text-cyan mt-1">
                {report?.behavioural.peakWindow ?? '—'}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)]">
              <div className="text-[11px] text-[var(--text-muted)]">Follow-through</div>
              <div className="text-sm font-semibold mt-1">
                {report ? `${report.behavioural.activityConsistencyPct}%` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)]">
              <div className="text-[11px] text-[var(--text-muted)]">Skipped / paused</div>
              <div className="text-sm font-semibold mt-1">
                {report ? `${report.behavioural.postponedRatePct}%` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)]">
              <div className="text-[11px] text-[var(--text-muted)]">Recent momentum</div>
              <div className="text-sm font-semibold mt-1">
                {driftLabel(report?.behavioural.habitDrift)}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {(report?.behavioural.observations ?? []).length > 0 ? (
              report?.behavioural.observations.map((obs, i) => (
                <div key={i} className="text-xs leading-relaxed text-[var(--text-secondary)] p-3.5 rounded-xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)]">
                  {obs}
                </div>
              ))
            ) : (
              <p className="text-xs text-[var(--text-muted)]">Keep logging your day — helpful observations will show up right here.</p>
            )}
          </div>
        </section>

        <section className="lg:col-span-5 lifeline-glass p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-hero font-bold text-lg">
              What’s <span className="font-editorial text-[1.1em]">ahead</span>
            </h3>
            <span className="text-[11px] text-[var(--text-muted)]">Gentle estimate</span>
          </div>

          <div className="space-y-2.5 text-sm">
            {[
              ['Likely energy', report?.predictions.nextDayEnergy != null ? `${report.predictions.nextDayEnergy} out of 10` : 'Need a few more days'],
              ['Likely mood', report?.predictions.nextDayMood != null ? `${report.predictions.nextDayMood} out of 10` : 'Need a few more days'],
              ['Chance you hit study goal', report?.predictions.habitCompletionProb != null ? `${Math.round(report.predictions.habitCompletionProb * 100)}%` : 'Need a few more days'],
              ['Goal pace check', report?.predictions.missedGoalRisk != null ? (report.predictions.missedGoalRisk > 0.5 ? 'Needs a nudge' : 'Looking on track') : '—'],
              ['Typical sleep ahead', report?.predictions.predictedSleepHours != null ? `${report.predictions.predictedSleepHours} hrs` : 'Need a few more nights'],
              ['Tips you liked', report?.predictions.acceptanceRatePct != null ? `${report.predictions.acceptanceRatePct}% helpful` : 'Tap Helpful / Less to teach it'],
              ['Quiet hours (no popups)', quietHoursText],
            ].map(([label, val]) => (
              <div key={label} className="flex items-center justify-between gap-2 py-1.5 border-b border-[var(--border-subtle)] last:border-none">
                <span className="text-xs text-[var(--text-secondary)]">{label}</span>
                <span className="text-xs font-semibold text-[var(--text-primary)] text-right">{val}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Patterns & Unusual Changes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 lifeline-glass p-6 space-y-3">
          <div>
            <h3 className="font-hero font-bold text-lg">
              Patterns we <span className="font-editorial text-[1.1em]">noticed</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)]">These show what tends to happen together in your logs — just helpful clues, not hard rules.</p>
          </div>
          <div className="space-y-2.5">
            {(report?.correlations ?? []).map((c) => (
              <div key={c.key} className="p-3.5 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{c.label}</span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan/10 text-cyan shrink-0">
                    {linkStrengthLabel(c.r)}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {c.summary} <span className="text-[var(--text-muted)]">({c.samples} days checked)</span>
                </p>
              </div>
            ))}
            {(report?.correlations.length ?? 0) === 0 && (
              <p className="text-xs text-[var(--text-muted)]">Log 3 or more days to start seeing personal patterns here.</p>
            )}
          </div>
        </section>

        <section className="lg:col-span-5 lifeline-glass p-6 space-y-3">
          <div>
            <h3 className="font-hero font-bold text-lg">
              Unusual <span className="font-editorial text-[1.1em]">changes</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)]">Compares today with your own normal week — never medical advice.</p>
          </div>
          <div className="space-y-2.5">
            {(report?.anomalies ?? []).map((a) => (
              <div key={a.id} className="p-3.5 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{a.title}</span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${a.severity === 'attention' ? 'bg-amber/15 text-amber' : 'bg-cyan/15 text-cyan'}`}>
                    {a.severity === 'attention' ? 'Heads up' : 'Worth noticing'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{a.detail}</p>
              </div>
            ))}
            {(report?.anomalies.length ?? 0) === 0 && (
              <p className="text-xs text-[var(--text-muted)]">Nothing looks out of the ordinary — your week looks steady.</p>
            )}
          </div>
        </section>
      </div>

      {/* What LIFELINE Remembers About You */}
      <section className="lifeline-glass p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-hero font-bold text-lg">
              What LIFELINE <span className="font-editorial text-[1.1em]">remembers</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)]">You’re always in control — review, confirm, add, or delete anything below.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MEMORY_TABS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setMemFilter(c.id)}
                className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                  memFilter === c.id
                    ? 'border-cyan/60 bg-cyan/[0.12] text-cyan'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddMemory} className="flex flex-col sm:flex-row gap-2">
          <select
            value={newMemCat}
            onChange={(e) => setNewMemCat(e.target.value as MemoryCategory)}
            className="lifeline-input sm:w-40"
          >
            <option value="profile">About you</option>
            <option value="goal">Goal</option>
            <option value="behavioural">Habit</option>
            <option value="episodic">Past moment</option>
            <option value="contextual">Note</option>
          </select>
          <input
            value={newMemText}
            onChange={(e) => setNewMemText(e.target.value)}
            placeholder="Tell LIFELINE something to remember (e.g., I prefer studying late at night)…"
            className="lifeline-input flex-1"
          />
          <button type="submit" className="lifeline-btn-primary text-xs whitespace-nowrap">
            Remember this
          </button>
        </form>

        <div className="space-y-2">
          {filteredMemories.map((m) => (
            <div key={m.id} className="flex items-start justify-between gap-3 p-3.5 rounded-2xl bg-[var(--text-primary)]/[0.03] border border-[var(--border-subtle)]">
              <div className="min-w-0">
                <p className="text-sm text-[var(--text-primary)]">{m.content}</p>
                <p className="text-[11px] text-[var(--text-muted)] mt-1">
                  {CATEGORY_FRIENDLY[m.category]} · {m.status === 'confirmed' ? 'Confirmed by you' : 'Not confirmed yet'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {m.status !== 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => void handleConfirm(m)}
                    className="p-1.5 rounded-full border border-cyan/35 text-cyan hover:bg-cyan/10"
                    title="Confirm this is true"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDelete(m.id)}
                  className="p-1.5 rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-amber"
                  title="Forget this"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {filteredMemories.length === 0 && (
            <p className="text-xs text-[var(--text-muted)] py-2">Nothing saved here yet.</p>
          )}
        </div>
      </section>

      {/* Friendly Privacy & Device Status */}
      <section className="lifeline-glass p-6 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan" />
            <h3 className="font-hero font-bold text-base">Privacy & how it runs on this device</h3>
          </div>
          <button onClick={() => setActiveRoute('settings')} className="text-xs font-semibold text-cyan hover:underline">
            Privacy settings
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl border border-cyan/35 bg-cyan/[0.06]">
            <div className="font-semibold text-cyan flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Always-on insights
            </div>
            <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">
              Active now. Works offline, uses almost no space, and never sends your private notes anywhere.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--text-primary)]/[0.03]">
            <div className="font-semibold">Smarter note search (Optional)</div>
            <p className="text-[var(--text-muted)] mt-1 leading-relaxed">
              Lets LIFELINE find related notes by meaning, not just exact words. Off unless you choose to turn it on.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--text-primary)]/[0.03] flex flex-col justify-between gap-2">
            <div>
              <div className="font-semibold">Offline chat companion (Optional)</div>
              <p className="text-[var(--text-muted)] mt-1 leading-relaxed">
                {caps?.webGpuAvailable
                  ? 'Your device can support a private offline chat model or your self-hosted Ollama server.'
                  : 'Runs lightly without a heavy download on this device. Optional server chat works too.'}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => void checkServerStatus()}
                className="text-[11px] font-semibold text-cyan hover:underline"
              >
                Check server connection
              </button>
              <button
                type="button"
                onClick={() => setActiveRoute('settings')}
                className="text-[11px] font-semibold text-[var(--text-primary)] hover:text-cyan"
              >
                Switch AI engine
              </button>
              {serverStatus.checked && (
                <span className="text-[10px] text-[var(--text-muted)]">
                  {serverStatus.pythonReachable
                    ? serverStatus.ollamaConfigured
                      ? 'Server + Ollama ready'
                      : 'Python online'
                    : 'Local-only mode'}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
