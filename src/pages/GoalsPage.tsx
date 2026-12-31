import React, { useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import type { Goal } from '@/types/lifeline';

export function GoalsPage() {
  const { state, addGoal, toggleMilestone, toggleTaskComplete } = useLifeline();
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState<Goal['domain']>('academics');
  const [horizon, setHorizon] = useState<Goal['horizon']>('monthly');
  const [targetDate, setTargetDate] = useState('2027-01-31');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({
      title: title.trim(),
      description: 'Personal milestone plan.',
      domain,
      horizon,
      priority: 'medium',
      progressPct: 0,
      targetDate,
      milestones: [],
    });
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="lifeline-card p-5 flex flex-col md:flex-row gap-3">
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New goal title…" className="lifeline-input flex-1" />
        <select value={domain} onChange={(e) => setDomain(e.target.value as Goal['domain'])} className="lifeline-input md:w-36">
          <option value="academics">Academics</option>
          <option value="fitness">Fitness</option>
          <option value="health">Health</option>
          <option value="personal">Personal</option>
          <option value="career">Career</option>
        </select>
        <select value={horizon} onChange={(e) => setHorizon(e.target.value as Goal['horizon'])} className="lifeline-input md:w-32">
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="long_term">Long term</option>
        </select>
        <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="lifeline-input md:w-40" />
        <button type="submit" className="lifeline-btn-primary shrink-0">
          <Plus className="w-4 h-4" /> Add Goal
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {state.goals.map((g) => (
          <div key={g.id} className="lifeline-card p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                <span className="text-cyan">{g.domain}</span>
                <span>{g.horizon.replace('_', ' ')}</span>
              </div>
              <h3 className="font-display font-semibold text-base mt-1.5">{g.title}</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{g.description}</p>
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono mb-1.5">
                <span className="text-[var(--text-muted)]">Target {g.targetDate}</span>
                <span className="text-mint">{g.progressPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan to-mint rounded-full" style={{ width: `${g.progressPct}%` }} />
              </div>
            </div>

            {g.milestones.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                {g.milestones.map((ms) => (
                  <button
                    key={ms.id}
                    onClick={() => toggleMilestone(g.id, ms.id)}
                    className="w-full flex items-center gap-2 text-xs text-left py-1 hover:text-[var(--text-primary)]"
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${ms.completed ? 'text-mint' : 'text-[var(--text-muted)]'}`} />
                    <span className={ms.completed ? 'line-through text-[var(--text-muted)]' : ''}>{ms.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="lifeline-card p-5 space-y-3">
        <h3 className="font-display font-semibold text-base">Actionable Tasks</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {state.tasks.map((tk) => (
            <button
              key={tk.id}
              onClick={() => toggleTaskComplete(tk.id)}
              className="flex items-center justify-between p-3 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)] text-left text-sm hover:border-white/20"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${tk.status === 'completed' ? 'text-mint' : 'text-[var(--text-muted)]'}`} />
                <span className={`truncate ${tk.status === 'completed' ? 'line-through text-[var(--text-muted)]' : ''}`}>{tk.title}</span>
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)] shrink-0">{tk.estimatedMin}m</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
