import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Droplets,
  Dumbbell,
  Flame,
  GraduationCap,
  HeartPulse,
  Moon,
  Plus,
  Salad,
  Sparkles,
  Target,
  Users,
  Zap,
} from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { computeDailyPulse } from '@/lib/analytics';
import { CATEGORY_META, formatMinutes } from '@/lib/utils';
import { LifePulseRing } from '@/components/LifePulseRing';
import { PageHero } from '@/components/LifelinePrimitives';
import type { NavRoute } from '@/types/lifeline';

const CONNECTED_NODES: Array<{ route: NavRoute; label: string; icon: typeof Moon; color: string }> = [
  { route: 'health', label: 'Sleep & Mood', icon: HeartPulse, color: '#A855F7' },
  { route: 'academics', label: 'Study', icon: GraduationCap, color: '#00F0FF' },
  { route: 'fitness', label: 'Fitness', icon: Dumbbell, color: '#34D399' },
  { route: 'nutrition', label: 'Food & Water', icon: Salad, color: '#FBBF24' },
  { route: 'journal', label: 'Journal', icon: BookOpen, color: '#C084FC' },
  { route: 'relationships', label: 'People', icon: Users, color: '#FB7185' },
  { route: 'goals', label: 'Goals', icon: Target, color: '#38BDF8' },
  { route: 'analytics', label: 'Insights', icon: BarChart3, color: '#00F0FF' },
];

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
    hour < 12 ? 'Good morning,' : hour < 17 ? 'Good afternoon,' : 'Good evening,';
  const dayProgressPct = Math.min(100, Math.round(((hour * 60 + new Date().getMinutes()) / 1440) * 100));

  const focusTasks = state.tasks.filter((t) => t.isDailyFocus).slice(0, 3);
  const upcoming = state.activities.filter((a) => a.status === 'planned' || a.status === 'ongoing').slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow={new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
        lead={greeting}
        accent={`${state.preferences.displayName}.`}
        description={`Current focus: ${state.preferences.primaryFocus}`}
        right={
          <>
            <div className="px-4 py-2 rounded-full bg-white/[0.04] border border-[var(--border-subtle)] flex items-center gap-2.5">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Day elapsed
              </span>
              <span className="font-mono text-sm font-semibold text-cyan tabular-nums">
                {dayProgressPct}%
              </span>
            </div>
            <button onClick={() => setQuickCaptureOpen(true)} className="lifeline-btn-primary">
              <Plus className="w-4 h-4" />
              <span>Log Something</span>
            </button>
          </>
        }
      />

      {/* Connected Life Spaces Strip — echoes the landing page constellation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CONNECTED_NODES.map((node) => {
          const Icon = node.icon;
          return (
            <button
              key={node.route}
              onClick={() => setActiveRoute(node.route)}
              className="group shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-white/[0.03] hover:bg-white/[0.08] hover:border-[var(--border-strong)] transition-all text-xs"
            >
              <Icon className="w-3.5 h-3.5 transition-transform group-hover:scale-110" style={{ color: node.color }} />
              <span className="font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                {node.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* A. Life Pulse (7 cols) */}
        <section className="lg:col-span-7 lifeline-glass p-6 md:p-7 flex flex-col sm:flex-row items-center gap-7">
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
                <div className="font-mono text-xl font-semibold text-violet mt-1 tabular-nums">
                  {pulse.moodScore !== null ? `${pulse.moodScore}/10` : '—'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* E. AI Observation (5 cols) */}
        <section className="lg:col-span-5 lifeline-card p-6 md:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-violet/15 blur-3xl pointer-events-none" />
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan" />
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan">
                  AI Observation
                </span>
              </div>
              <span className="text-[10px] font-mono text-[var(--text-muted)] px-2 py-0.5 rounded-full bg-white/[0.04] border border-[var(--border-subtle)]">
                Recorded signals
              </span>
            </div>

            {/* Subtle Heartbeat motif */}
            <svg viewBox="0 0 240 28" className="w-full h-6 mb-3 opacity-70" fill="none" aria-hidden="true">
              <path
                d="M0 14h45l8-5 8 5h16l7 10 10-21 10 25 7-14h32l8-6 8 6h73"
                stroke="#00F0FF"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              You’ve completed <span className="font-semibold text-cyan">{pulse.completedActivities}</span> scheduled blocks
              {pulse.sleepMinutes ? ` after ${formatMinutes(pulse.sleepMinutes)} of sleep` : ''}. Your Verilog FSM session is active—consider keeping tonight lighter after your workout so recovery stays steady.
            </p>
          </div>
          <div className="flex items-center justify-between mt-5 pt-4 border-t border-[var(--border-subtle)]">
            <button
              onClick={() => setActiveRoute('companion')}
              className="text-xs font-semibold text-cyan inline-flex items-center gap-1 hover:underline"
            >
              Continue in AI Companion <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setActiveRoute('analytics')}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            >
              See trends
            </button>
          </div>
        </section>

        {/* B. Today's Timeline (7 cols) */}
        <section className="lg:col-span-7 lifeline-card p-6 md:p-7">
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
                          ? '#34D399'
                          : act.status === 'ongoing'
                            ? '#00F0FF'
                            : act.status === 'missed'
                              ? '#FBBF24'
                              : 'rgba(255,255,255,0.22)',
                      boxShadow:
                        act.status === 'ongoing'
                          ? '0 0 10px #00F0FF'
                          : act.status === 'completed'
                            ? '0 0 8px rgba(52,211,153,0.45)'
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
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Moon className="w-3.5 h-3.5 text-violet" /> Sleep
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
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Zap className="w-3.5 h-3.5 text-mint" /> Energy
                </div>
                <div className="font-mono text-base font-semibold mt-1.5">
                  {pulse.energyScore !== null ? `${pulse.energyScore} / 10` : '—'}
                </div>
              </div>
            </div>
          </section>

          {/* Upcoming */}
          <section className="lifeline-card p-6">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)] mb-3">
              <Clock className="w-3.5 h-3.5 text-cyan" /> Up Next
            </div>
            <div className="space-y-2">
              {upcoming.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No remaining planned blocks today.</p>
              ) : (
                upcoming.map((a) => (
                  <div key={a.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--border-subtle)] last:border-b-0">
                    <span className="truncate pr-2 font-medium">{a.title}</span>
                    <span className="font-mono text-cyan shrink-0">{a.startTime}</span>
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
