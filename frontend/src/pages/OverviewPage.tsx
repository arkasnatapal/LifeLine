import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Droplets,
  Flame,
  Moon,
  Plus,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { computeDailyPulse } from '@/lib/analytics';
import { recordInsightFeedback, runLocalBrain } from '@/lib/localBrain';
import { formatInTimezone, getHourInTimezone, getLocale, getTranslations } from '@/lib/i18n';
import { CATEGORY_META, formatMinutes } from '@/lib/utils';
import { LifePulseRing } from '@/components/LifePulseRing';
import { PageHero } from '@/components/VibeHero';

export function OverviewPage() {
  const {
    state,
    setActiveRoute,
    setQuickCaptureOpen,
    updateActivityStatus,
    toggleTaskComplete,
    addWater,
  } = useLifeline();

  const pulse = computeDailyPulse(state);
  const [brainRev, setBrainRev] = useState(0);
  const brain = useMemo(() => runLocalBrain(state), [state, brainRev]);
  const topInsight = brain.topInsight;
  const handleBrainFeedback = (verdict: 'helpful' | 'dismissed') => {
    recordInsightFeedback(topInsight.id, topInsight.category, verdict);
    setBrainRev((r) => r + 1);
  };
  const t = getTranslations(state.preferences.language);
  const locale = getLocale(state.preferences.language);
  const now = new Date();
  const hour = getHourInTimezone(now, state.preferences.timezone);
  const greeting =
    hour < 12 ? t.goodMorning : hour < 17 ? t.goodAfternoon : t.goodEvening;
  const focusTasks = state.tasks.filter((tItem) => tItem.isDailyFocus).slice(0, 3);
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow={formatInTimezone(now, state.preferences.timezone, locale, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        })}
        lead={greeting}
        accent={`${state.preferences.displayName}.`}
        description={`${t.currentFocus}: ${state.preferences.primaryFocus}`}
        right={
          <>
            <button onClick={() => setQuickCaptureOpen(true)} className="lifeline-btn-primary">
              <Plus className="w-4 h-4" />
              <span>{t.logSomething}</span>
            </button>
          </>
        }
      />

      {/* Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* A. Life Pulse (7 cols) */}
        <section className="lg:col-span-7 min-w-0 lifeline-glass p-6 md:p-7 flex flex-col sm:flex-row items-center gap-7">
          <LifePulseRing pulse={pulse} />
          <div className="flex-1 w-full space-y-4">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-cyan">
                Daily Synthesis
              </div>
              <h3 className="font-hero font-extrabold text-xl mt-0.5">
                Life <span className="font-editorial text-[1.15em]">Pulse</span>
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                Calculated strictly from today’s recorded logs — never a measure of personal worth.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">Blocks</div>
                <div className="font-mono text-xl font-semibold mt-1 tabular-nums">
                  {pulse.completedActivities}/{pulse.totalActivities}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">Energy</div>
                <div className="font-mono text-xl font-semibold text-mint mt-1 tabular-nums">
                  {pulse.energyScore !== null ? `${pulse.energyScore}/10` : '—'}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-[var(--border-subtle)] col-span-2 sm:col-span-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">Mood</div>
                <div className="font-mono text-xl font-semibold text-cyan mt-1 tabular-nums">
                  {pulse.moodScore !== null ? `${pulse.moodScore}/10` : '—'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* E. Local Self-Learning AI Observation (5 cols) */}
        <section className="lg:col-span-5 lifeline-card p-6 md:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-cyan/15 blur-3xl pointer-events-none" />
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan" />
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan">
                  Local Brain
                </span>
              </div>
              <span className="text-[10px] font-mono text-[var(--text-muted)] px-2 py-0.5 rounded-full bg-white/[0.04] border border-[var(--border-subtle)] whitespace-nowrap">
                {brain.samplesUsed}d · on-device
              </span>
            </div>

            <div className="text-sm font-semibold text-[var(--text-primary)] mb-1">
              {topInsight.title}
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
              {topInsight.message}
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="text-[10px] font-mono text-[var(--text-muted)] px-2 py-0.5 rounded-full bg-white/[0.04] border border-[var(--border-subtle)]">
                {topInsight.evidence}
              </span>
              {brain.predictedEnergy !== null && (
                <span className="text-[10px] font-mono text-mint px-2 py-0.5 rounded-full bg-white/[0.04] border border-[var(--border-subtle)]">
                  Est. Energy {brain.predictedEnergy}/10
                </span>
              )}
              <span className="text-[10px] font-mono text-[var(--text-muted)] px-2 py-0.5 rounded-full bg-white/[0.04] border border-[var(--border-subtle)]">
                Fatigue {brain.burnoutRisk}%
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 mt-5 pt-4 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleBrainFeedback('helpful')}
                title="Helpful — show more like this"
                aria-label="Helpful"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:text-cyan hover:border-cyan/40 transition-colors"
              >
                <ThumbsUp className="w-3 h-3" /> Helpful
              </button>
              <button
                type="button"
                onClick={() => handleBrainFeedback('dismissed')}
                title="Dismiss — learn to show less of this"
                aria-label="Dismiss"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:text-amber hover:border-amber/40 transition-colors"
              >
                <ThumbsDown className="w-3 h-3" /> Less
              </button>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('lifeline:show-brain-popup'))}
                className="text-xs text-[var(--text-muted)] hover:text-cyan transition-colors"
              >
                Show popup
              </button>
              <button
                onClick={() => setActiveRoute('companion')}
                className="text-xs font-semibold text-cyan inline-flex items-center gap-1 hover:underline shrink-0"
              >
                Companion <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* B. Today's Timeline (7 cols) */}
        <section className="lg:col-span-7 min-w-0 lifeline-card p-6 md:p-7">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-hero font-bold text-lg">
                Today’s <span className="font-editorial text-[1.12em]">timeline</span>
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">Tap any block status to update instantly</p>
            </div>
            <button
              onClick={() => setActiveRoute('timeline')}
              className="lifeline-btn-ghost py-1.5 px-3 text-xs"
            >
              Full view <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2.5">
            {state.activities.slice(0, 7).map((act) => {
              const cat = CATEGORY_META[act.category] ?? CATEGORY_META.other;
              return (
                <div
                  key={act.id}
                  className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/[0.03] border border-transparent hover:border-[var(--border-subtle)] hover:bg-white/[0.05] transition-all group"
                >
                  <span className="font-mono text-xs text-[var(--text-muted)] w-12 shrink-0 tabular-nums">
                    {act.startTime}
                  </span>
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        act.status === 'completed'
                          ? 'rgb(var(--accent-mint))'
                          : act.status === 'ongoing'
                            ? 'rgb(var(--accent-cyan))'
                            : act.status === 'missed'
                              ? 'rgb(var(--accent-amber))'
                              : 'var(--border-strong)',
                      boxShadow:
                        act.status === 'ongoing'
                          ? '0 0 10px rgb(var(--accent-cyan) / 0.55)'
                          : act.status === 'completed'
                            ? '0 0 8px rgb(var(--accent-mint) / 0.4)'
                            : undefined,
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{act.title}</div>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] mt-0.5">
                      <span style={{ color: cat.color }}>{cat.label}</span>
                      <span>·</span>
                      <span className="font-mono">{formatMinutes(act.durationMin)}</span>
                      {!act.isPlanned && (
                        <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-[10px]">unplanned</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      updateActivityStatus(
                        act.id,
                        act.status === 'completed' ? 'planned' : 'completed'
                      )
                    }
                    className={`text-[11px] font-mono px-3 py-1 rounded-full border transition-all ${
                      act.status === 'completed'
                        ? 'bg-mint/15 text-mint border-mint/30'
                        : act.status === 'ongoing'
                          ? 'bg-cyan/15 text-cyan border-cyan/35'
                          : 'bg-white/[0.04] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {act.status}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Stack: C. Focus + D. Health Snapshot + F. Upcoming (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Today's Focus */}
          <section className="lifeline-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-hero font-bold text-lg">
                Today’s <span className="font-editorial text-[1.12em]">focus</span>
              </h3>
              <button onClick={() => setActiveRoute('goals')} className="text-xs text-cyan font-medium hover:underline">
                Manage
              </button>
            </div>
            <div className="space-y-2.5">
              {focusTasks.map((task) => {
                const done = task.status === 'completed';
                const cat = CATEGORY_META[task.category] ?? CATEGORY_META.other;
                return (
                  <button
                    key={task.id}
                    onClick={() => toggleTaskComplete(task.id)}
                    className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-left transition-all"
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${done ? 'text-mint' : 'text-[var(--text-muted)]'}`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-medium truncate ${done ? 'line-through text-[var(--text-muted)]' : ''}`}>
                        {task.title}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] mt-0.5">
                        <span style={{ color: cat.color }}>{cat.label}</span>
                        <span>·</span>
                        <span className="font-mono">{task.estimatedMin}m</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Health Snapshot */}
          <section className="lifeline-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-hero font-bold text-lg">
                Health <span className="font-editorial text-[1.12em]">snapshot</span>
              </h3>
              <button
                onClick={() => addWater(250)}
                className="px-3 py-1 rounded-full bg-cyan/10 border border-cyan/25 text-xs font-medium text-cyan hover:bg-cyan/20 transition-colors"
              >
                +250 ml water
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Moon className="w-3.5 h-3.5 text-cyan" /> Sleep
                </div>
                <div className="font-mono text-base font-semibold mt-1.5">
                  {pulse.sleepMinutes ? formatMinutes(pulse.sleepMinutes) : 'Not logged'}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Droplets className="w-3.5 h-3.5 text-cyan" /> Water
                </div>
                <div className="font-mono text-base font-semibold mt-1.5">
                  {(state.hydrationMl / 1000).toFixed(2)}L{' '}
                  <span className="text-[11px] text-[var(--text-muted)] font-normal">
                    / {(state.preferences.dailyWaterTargetMl / 1000).toFixed(1)}L
                  </span>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Flame className="w-3.5 h-3.5 text-amber" /> Calories
                </div>
                <div className="font-mono text-base font-semibold mt-1.5">
                  {pulse.caloriesToday}{' '}
                  <span className="text-[10px] text-[var(--text-muted)] font-normal">
                    {pulse.containsAiEstimates ? 'est.' : 'kcal'}
                  </span>
                </div>
              </div>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
