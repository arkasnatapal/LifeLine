import React, { useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { todayISO } from '@/lib/utils';

export function RelationshipsPage() {
  const { state, addPerson, addInteraction } = useLifeline();
  const [name, setName] = useState('');
  const [relationType, setRelationType] = useState('Friend');
  const [importantNote, setImportantNote] = useState('');
  const [personId, setPersonId] = useState(state.people[0]?.id ?? '');
  const [summary, setSummary] = useState('');

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addPerson({
      name: name.trim(),
      relationType,
      importantNote: importantNote.trim() || undefined,
    });
    setName('');
    setImportantNote('');
  };

  const handleInteraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personId || !summary.trim()) return;
    addInteraction({
      personId,
      date: todayISO(),
      medium: 'in_person',
      summary: summary.trim(),
    });
    setSummary('');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Lock className="w-3.5 h-3.5 text-mint" />
        <span>Private and optional. LIFELINE never assigns numeric scores to human relationships.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-5">
          <form onSubmit={handleAddPerson} className="lifeline-card p-5 space-y-3">
            <h3 className="font-display font-semibold text-base">Add Important Person</h3>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="lifeline-input" />
            <input value={relationType} onChange={(e) => setRelationType(e.target.value)} placeholder="Relation (Family, Friend, Mentor…)" className="lifeline-input" />
            <input value={importantNote} onChange={(e) => setImportantNote(e.target.value)} placeholder="Personal note or reminder" className="lifeline-input" />
            <button type="submit" className="lifeline-btn-primary w-full">
              <Plus className="w-4 h-4" /> Save Person
            </button>
          </form>

          <form onSubmit={handleInteraction} className="lifeline-card p-5 space-y-3">
            <h3 className="font-display font-semibold text-base">Log Moment</h3>
            <select value={personId} onChange={(e) => setPersonId(e.target.value)} className="lifeline-input">
              {state.people.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <input required value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Short memory or conversation note…" className="lifeline-input" />
            <button type="submit" className="lifeline-btn-primary w-full">Record Interaction</button>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {state.people.map((p) => (
              <div key={p.id} className="lifeline-card p-5">
                <div className="flex items-center justify-between">
                  <h4 className="font-display font-semibold text-base">{p.name}</h4>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-[var(--text-secondary)]">
                    {p.relationType}
                  </span>
                </div>
                {p.importantNote && <p className="text-xs text-[var(--text-secondary)] mt-2">{p.importantNote}</p>}
                {p.lastInteraction && (
                  <p className="text-[11px] font-mono text-[var(--text-muted)] mt-3">
                    Last logged: {p.lastInteraction}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="lifeline-card p-5 space-y-3">
            <h3 className="font-display font-semibold text-base">Recent Moments</h3>
            {state.interactions.map((i) => {
              const person = state.people.find((p) => p.id === i.personId);
              return (
                <div key={i.id} className="p-3 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)] text-sm">
                  <div className="flex justify-between text-xs font-mono text-[var(--text-muted)] mb-1">
                    <span className="text-cyan">{person?.name ?? 'Unknown'}</span>
                    <span>{i.date}</span>
                  </div>
                  <p className="text-[var(--text-primary)]">{i.summary}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
