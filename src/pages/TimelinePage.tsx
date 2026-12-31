import { useLifeline } from '@/store/LifelineContext';
import { CATEGORY_META, formatMinutes } from '@/lib/utils';

export function TimelinePage() {
  const { state, updateActivityStatus } = useLifeline();

  return (
    <div className="lifeline-card p-6 max-w-4xl">
      <div className="mb-6">
        <h2 className="font-display font-semibold text-lg">Chronological Day View</h2>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Every planned, ongoing, completed, and unplanned block placed in sequence.
        </p>
      </div>

      <div className="relative pl-8 space-y-5 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-white/10">
        {state.activities.map((act) => {
          const cat = CATEGORY_META[act.category] ?? CATEGORY_META.other;
          const dotColor =
            act.status === 'completed'
              ? '#8FE0B2'
              : act.status === 'ongoing'
                ? '#70E7F5'
                : act.status === 'missed'
                  ? '#E9B875'
                  : 'rgba(255,255,255,0.28)';

          return (
            <div key={act.id} className="relative">
              <span
                className="absolute -left-8 top-2 w-3 h-3 rounded-full ring-4 ring-[var(--bg-surface)]"
                style={{ backgroundColor: dotColor }}
              />
              <div className="p-4 rounded-2xl bg-white/[0.025] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5 text-xs font-mono text-[var(--text-muted)] mb-1">
                    <span>
                      {act.startTime} — {act.endTime}
                    </span>
                    <span>({formatMinutes(act.durationMin)})</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ color: cat.color, backgroundColor: cat.bg }}>
                      {cat.label}
                    </span>
                  </div>
                  <div className="font-medium text-sm">{act.title}</div>
                  {act.description && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{act.description}</p>
                  )}
                </div>
                <select
                  value={act.status}
                  onChange={(e) => updateActivityStatus(act.id, e.target.value as typeof act.status)}
                  className="lifeline-input w-auto text-xs font-mono py-1.5"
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
  );
}
