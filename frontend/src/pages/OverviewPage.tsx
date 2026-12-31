import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  Moon,
  Plus,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { computeDailyPulse } from '@/lib/analytics';
import { CATEGORY_META, formatMinutes } from '@/lib/utils';
import { LifePulseRing } from '@/components/LifePulseRing';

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
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dayProgressPct = Math.min(100, Math.round(((hour * 60 + new Date().getMinutes()) / 1440) * 100));

  const focusTasks = state.tasks.filter((t) => t.isDailyFocus).slice(0, 3);
  const upcoming = state.activities.filter((a) => a.status === 'planned' || a.status === 'ongoing').slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Editorial Greeting Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-cyan mb-1.5">
            {new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h2 className="font-display font-bold text-3xl md:text-4xl tracking-tight">
            {greeting}, {state.preferences.displayName}.
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-xl">
            Focus: <span className="text-[var(--text-primary)]">{state.preferences.primaryFocus}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-white/[0.03] border border-[var(--border-subtle)] text-right">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Day Elapsed
            </div>
            <div className="font-mono text-sm font-medium text-[var(--text-primary)]">{dayProgressPct}%</div>
          </div>
          <button onClick={() => setQuickCaptureOpen(true)} className="lifeline-btn-primary">
            <Plus className="w-4 h-4" />
            <span>Log Something</span>
          </button>
        </div>
      </div>

      {/* Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* A. Life Pulse (7 cols) */}
        <section className="lg:col-span-7 lifeline-glass p-6 flex flex-col sm:flex-row items-center gap-6">
          <LifePulseRing pulse={pulse} />
          <div className="flex-1 w-full space-y-4">
            <div>
              <h3 className="font-display font-semibold text-base">Life Pulse</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Calculated strictly from today’s recorded logs — never a measure of personal worth.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Blocks</div>
                <div className="font-mono text-lg font-semibold mt-0.5">
                  {pulse.completedActivities}/{pulse.totalActivities}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Energy</div>
                <div className="font-mono text-lg font-semibold text-mint mt-0.5">
                  {pulse.energyScore !== null ? `${pulse.energyScore}/10` : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Mood</div>
                <div className="font-mono text-lg font-semibold text-violet mt-0.5">
                  {pulse.moodScore !== null ? `${pulse.moodScore}/10` : '—'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* E. AI Observation (5 cols) */}
        <section className="lg:col-span-5 lifeline-card p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-violet/10 blur-3xl pointer-events-none" />
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan" />
                <span className="text-xs font-mono uppercase tracking-wider text-cyan">
                  AI Observation
                </span>
              </div>
              <span className="text-[10px] font-mono text-[var(--text-muted)]">
                Recorded signals only
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              You’ve completed <span className="font-medium text-cyan">{pulse.completedActivities}</span> scheduled blocks
              {pulse.sleepMinutes ? ` after ${formatMinutes(pulse.sleepMinutes)} of sleep` : ''}. Your Verilog FSM session is active—consider keeping tonight lighter after your workout so recovery stays steady.
            </p>
          </div>
          <div className="flex items-center justify-between mt-5 pt-4 border-t border-[var(--border-subtle)]">
            <button
              onClick={() => setActiveRoute('companion')}
              className="text-xs font-medium text-cyan inline-flex items-center gap-1 hover:underline"
            >
              Continue in AI Companion <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setActiveRoute('analytics')}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              See trends
            </button>
          </div>
        </section>

        {/* B. Today's Timeline (7 cols) */}
        <section className="lg:col-span-7 lifeline-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-display font-semibold text-base">Today’s Timeline</h3>
              <p className="text-xs text-[var(--text-muted)]">Tap any block status to update instantly</p>
            </div>
            <button
              onClick={() => setActiveRoute('timeline')}
              className="text-xs text-cyan hover:underline inline-flex items-center gap-1"
            >
              Full view <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {state.activities.slice(0, 7).map((act) => {
              const cat = CATEGORY_META[act.category] ?? CATEGORY_META.other;
              return (
                <div
                  key={act.id}
                  className="flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-white/[0.03] transition-colors group"
                >
                  <span className="font-mono text-xs text-[var(--text-muted)] w-12 shrink-0">
                    {act.startTime}
                  </span>
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        act.status === 'completed'
                          ? '#8FE0B2'
                          : act.status === 'ongoing'
                            ? '#70E7F5'
                            : act.status === 'missed'
                              ? '#E9B875'
                              : 'rgba(255,255,255,0.2)',
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{act.title}</div>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                      <span style={{ color: cat.color }}>{cat.label}</span>
                      <span>·</span>
                      <span className="font-mono">{formatMinutes(act.durationMin)}</span>
                      {!act.isPlanned && (
                        <span className="px-1.5 py-0.2 rounded bg-white/5 text-[10px]">unplanned</span>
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
                    className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-colors ${
                      act.status === 'completed'
                        ? 'bg-mint/10 text-mint border-mint/25'
                        : act.status === 'ongoing'
                          ? 'bg-cyan/10 text-cyan border-cyan/30'
                          : 'bg-white/[0.03] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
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
              <h3 className="font-display font-semibold text-base">Today’s Focus</h3>
              <button onClick={() => setActiveRoute('goals')} className="text-xs text-cyan hover:underline">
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
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)] hover:border-white/20 text-left transition-colors"
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${done ? 'text-mint' : 'text-[var(--text-muted)]'}`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm truncate ${done ? 'line-through text-[var(--text-muted)]' : ''}`}>
                        {task.title}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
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
              <h3 className="font-display font-semibold text-base">Health Snapshot</h3>
              <button onClick={() => addWater(250)} className="text-xs text-cyan hover:underline">
                +250 ml water
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Moon className="w-3.5 h-3.5 text-violet" /> Sleep
                </div>
                <div className="font-mono text-base font-semibold mt-1">
                  {pulse.sleepMinutes ? formatMinutes(pulse.sleepMinutes) : 'Not logged'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Droplets className="w-3.5 h-3.5 text-cyan" /> Water
                </div>
                <div className="font-mono text-base font-semibold mt-1">
                  {(state.hydrationMl / 1000).toFixed(2)}L{' '}
                  <span className="text-[11px] text-[var(--text-muted)] font-normal">
                    / {(state.preferences.dailyWaterTargetMl / 1000).toFixed(1)}L
                  </span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Flame className="w-3.5 h-3.5 text-amber" /> Calories
                </div>
                <div className="font-mono text-base font-semibold mt-1">
                  {pulse.caloriesToday}{' '}
                  <span className="text-[10px] text-[var(--text-muted)] font-normal">
                    {pulse.containsAiEstimates ? 'est.' : 'kcal'}
                  </span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Zap className="w-3.5 h-3.5 text-mint" /> Energy
                </div>
                <div className="font-mono text-base font-semibold mt-1">
                  {pulse.energyScore !== null ? `${pulse.energyScore} / 10` : '—'}
                </div>
              </div>
            </div>
          </section>

          {/* Upcoming */}
          <section className="lifeline-card p-5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] mb-3">
              <Clock className="w-3.5 h-3.5" /> Up Next
            </div>
            <div className="space-y-2">
              {upcoming.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No remaining planned blocks today.</p>
              ) : (
                upcoming.map((a) => (
                  <div key={a.id} className="flex items-center justify-between text-xs py-1">
                    <span className="truncate pr-2">{a.title}</span>
                    <span className="font-mono text-[var(--text-muted)] shrink-0">{a.startTime}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
