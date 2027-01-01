import React, { useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import type { Goal } from '@/types/lifeline';
import { PageHero } from '@/components/VibeHero';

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
      <PageHero
        eyebrow="Horizon · Big Plans in Small Steps"
        lead="Goals &"
        accent="milestones."
        description="Break long-term ambitions into calm milestones and actionable daily blocks."
      />

      <form onSubmit={handleAdd} className="lifeline-glass p-5 flex flex-col md:flex-row gap-3">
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
          <div key={g.id} className="lifeline-card p-6 space-y-4">
            <div>
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em]">
                <span className="px-2.5 py-0.5 rounded-full bg-cyan/[0.12] text-cyan border border-cyan/25">{g.domain}</span>
                <span className="text-[var(--text-muted)]">{g.horizon.replace('_', ' ')}</span>
              </div>
              <h3 className="font-hero font-bold text-lg mt-2.5 leading-snug">{g.title}</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{g.description}</p>
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono mb-1.5 tabular-nums">
                <span className="text-[var(--text-muted)]">Target {g.targetDate}</span>
                <span className="text-mint font-semibold">{g.progressPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${g.progressPct}%`,
                    background: 'linear-gradient(90deg, var(--hero-accent-from), var(--hero-accent-via), var(--hero-accent-to))',
                  }}
                />
              </div>
            </div>

            {g.milestones.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
                {g.milestones.map((ms) => (
                  <button
                    key={ms.id}
                    onClick={() => toggleMilestone(g.id, ms.id)}
                    className="w-full flex items-center gap-2.5 text-xs text-left py-1 hover:text-[var(--text-primary)] transition-colors"
                  >
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${ms.completed ? 'text-mint' : 'text-[var(--text-muted)]'}`} />
                    <span className={ms.completed ? 'line-through text-[var(--text-muted)]' : ''}>{ms.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="lifeline-card p-6 space-y-4">
        <h3 className="font-hero font-bold text-lg">
          Actionable <span className="font-editorial text-[1.12em]">tasks</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.tasks.map((tk) => (
            <button
              key={tk.id}
              onClick={() => toggleTaskComplete(tk.id)}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] text-left text-sm hover:border-[var(--border-strong)] transition-all"
            >
              <span className="flex items-center gap-3 min-w-0">
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${tk.status === 'completed' ? 'text-mint' : 'text-[var(--text-muted)]'}`} />
                <span className={`truncate font-medium ${tk.status === 'completed' ? 'line-through text-[var(--text-muted)]' : ''}`}>{tk.title}</span>
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)] shrink-0 ml-2">{tk.estimatedMin}m</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
