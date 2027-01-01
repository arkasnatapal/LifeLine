import { useLifeline } from '@/store/LifelineContext';
import { CATEGORY_META, formatMinutes } from '@/lib/utils';
import { PageHero } from '@/components/VibeHero';

const STATUS_COLOR: Record<string, string> = {
  completed: 'rgb(var(--accent-teal))',
  ongoing: 'rgb(var(--accent-cyan))',
  paused: 'rgb(var(--accent-sky))',
  planned: 'rgb(var(--accent-slate))',
  missed: 'rgb(var(--accent-amber))',
};

export function TimelinePage() {
  const { state, updateActivityStatus } = useLifeline();
  const all = state.activities;
  const done = all.filter((a) => a.status === 'completed');
  const pct = all.length ? Math.round((done.length / all.length) * 100) : 0;
  const total = all.reduce((sum, a) => sum + a.durationMin, 0);
  const byCategory = Object.entries(
    all.reduce<Record<string, number>>((acc, a) => ({ ...acc, [a.category]: (acc[a.category] ?? 0) + a.durationMin }), {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <PageHero eyebrow="Connect · Step 2" lead="Chronological" accent="timeline." description="Every planned, ongoing, completed, and unplanned block placed cleanly in sequence." />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Timeline */}
        <div className="xl:col-span-8 min-w-0 lifeline-card p-4 md:p-8">
          {all.length === 0 && <p className="py-10 text-center text-sm text-[var(--text-muted)]">Nothing on your timeline yet.</p>}
          <ol>
            {all.map((act, i) => {
              const cat = CATEGORY_META[act.category] ?? CATEGORY_META.other;
              const color = STATUS_COLOR[act.status] ?? STATUS_COLOR.planned;
              return (
                <li key={act.id} className="flex gap-3 md:gap-5">
                  <div className="hidden sm:block w-14 shrink-0 pt-4 text-right text-sm font-semibold tabular-nums">{act.startTime}</div>
                  <div aria-hidden="true" className="flex flex-col items-center">
                    <span className="mt-5 h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: color, boxShadow: act.status === 'ongoing' ? `0 0 14px ${color}` : undefined }} />
                    {i < all.length - 1 && <span className="mt-1 w-px flex-1 bg-gradient-to-b from-cyan/50 to-sky/10" />}
                  </div>
                  <div className="flex-1 min-w-0 pb-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-4 hover:border-cyan/40 transition-colors">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold break-words">{act.title}</h3>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-muted)] tabular-nums">
                          <span>{act.startTime} – {act.endTime}</span>
                          <span>{formatMinutes(act.durationMin)}</span>
                          <span className="rounded-full px-2.5 py-0.5 font-semibold" style={{ color: cat.color, backgroundColor: cat.bg }}>{cat.label}</span>
                        </p>
                        {act.description && <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{act.description}</p>}
                      </div>
                      <select
                        value={act.status}
                        onChange={(e) => updateActivityStatus(act.id, e.target.value as typeof act.status)}
                        aria-label={`Status of ${act.title}`}
                        className="lifeline-input !w-auto self-start md:self-center shrink-0 !rounded-full py-2 px-3 text-xs capitalize"
                      >
                        {Object.keys(STATUS_COLOR).map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Summary */}
        <aside className="xl:col-span-4 xl:sticky xl:top-20 grid md:grid-cols-2 xl:grid-cols-1 gap-5">
          <div className="lifeline-glass p-6">
            <h3 className="font-hero font-bold">Progress</h3>
            <div className="mt-4 flex items-center gap-5">
              <div className="relative h-28 w-28 shrink-0">
                <svg viewBox="0 0 100 100" className="-rotate-90" fill="none" strokeWidth="9" strokeLinecap="round" aria-hidden="true">
                  <circle cx="50" cy="50" r="43" stroke="currentColor" opacity="0.1" />
                  {pct > 0 && <circle cx="50" cy="50" r="43" stroke="rgb(var(--accent-cyan))" pathLength={100} strokeDasharray={`${pct} 100`} />}
                </svg>
                <span className="absolute inset-0 flex items-center justify-center font-hero text-2xl font-extrabold">{pct}%</span>
              </div>
              <div className="text-sm">
                <p className="font-semibold">{done.length} of {all.length} blocks done</p>
                <p className="mt-1 text-[var(--text-muted)]">{formatMinutes(total)} on the timeline</p>
              </div>
            </div>
          </div>
          <div className="lifeline-card p-6">
            <h3 className="font-hero font-bold">Where time goes</h3>
            <div className="mt-4 space-y-3.5">
              {byCategory.map(([key, min]) => {
                const cat = CATEGORY_META[key as keyof typeof CATEGORY_META] ?? CATEGORY_META.other;
                return (
                  <div key={key}>
                    <div className="flex justify-between text-xs"><span>{cat.label}</span><span className="text-[var(--text-muted)] tabular-nums">{formatMinutes(min)}</span></div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                      <div className="h-full rounded-full" style={{ width: `${total ? (min / total) * 100 : 0}%`, background: 'var(--brand-btn-grad)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
