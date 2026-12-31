import { useLifeline } from '@/store/LifelineContext';
import { CATEGORY_META, formatMinutes } from '@/lib/utils';
import { PageHero } from '@/components/LifelinePrimitives';

export function TimelinePage() {
  const { state, updateActivityStatus } = useLifeline();

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHero
        eyebrow="Connect · Step 2"
        lead="Chronological"
        accent="timeline."
        description="Every planned, ongoing, completed, and unplanned block placed cleanly in sequence."
      />

      <div className="lifeline-card p-6 md:p-8">
        <div className="relative pl-9 space-y-5 before:content-[''] before:absolute before:left-[13px] before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-cyan before:via-violet before:to-mint before:opacity-45">
          {state.activities.map((act) => {
            const cat = CATEGORY_META[act.category] ?? CATEGORY_META.other;
            const dotColor =
              act.status === 'completed'
                ? '#34D399'
                : act.status === 'ongoing'
                  ? '#00F0FF'
                  : act.status === 'missed'
                    ? '#FBBF24'
                    : 'rgba(255,255,255,0.3)';

            return (
              <div key={act.id} className="relative">
                <span
                  className="absolute -left-[29px] top-4 w-3.5 h-3.5 rounded-full ring-4 ring-[var(--bg-surface)]"
                  style={{
                    backgroundColor: dotColor,
                    boxShadow: act.status === 'ongoing' ? '0 0 14px #00F0FF' : undefined,
                  }}
                />
                <div className="p-4 md:p-5 rounded-3xl bg-white/[0.03] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-[var(--text-muted)] mb-1.5">
                      <span className="text-[var(--text-primary)] tabular-nums">
                        {act.startTime} — {act.endTime}
                      </span>
                      <span>({formatMinutes(act.durationMin)})</span>
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold"
                        style={{ color: cat.color, backgroundColor: cat.bg }}
                      >
                        {cat.label}
                      </span>
                    </div>
                    <div className="font-hero font-bold text-base">{act.title}</div>
                    {act.description && (
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {act.description}
                      </p>
                    )}
                  </div>
                  <select
                    value={act.status}
                    onChange={(e) => updateActivityStatus(act.id, e.target.value as typeof act.status)}
                    className="lifeline-input w-auto text-xs font-mono py-2 px-3 rounded-full"
                  >
                    <option value="planned">planned</option>
                    <option value="ongoing">ongoing</option>
                    <option value="paused">paused</option>
                    <option value="completed">completed</option>
                    <option value="missed">missed</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
