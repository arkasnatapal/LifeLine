import React, { useEffect, useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { todayISO } from '@/lib/utils';
import { PageHero } from '@/components/VibeHero';

export function RelationshipsPage() {
  const { state, addPerson, addInteraction } = useLifeline();
  const [name, setName] = useState('');
  const [relationType, setRelationType] = useState('Friend');
  const [importantNote, setImportantNote] = useState('');
  const [personId, setPersonId] = useState(state.people[0]?.id ?? '');
  useEffect(() => {
    if (!personId && state.people[0]?.id) setPersonId(state.people[0].id);
  }, [personId, state.people]);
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
    <div className="space-y-6">
      <PageHero
        eyebrow="People · Moments That Matter"
        lead="Human"
        accent="connections."
        description="Keep track of the conversations and people you care about — LIFELINE never reduces relationships to numbers."
        right={
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-mint/10 border border-mint/25 text-xs text-mint">
            <Lock className="w-3.5 h-3.5" />
            <span>Private &amp; unscored</span>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-5">
          <form onSubmit={handleAddPerson} className="lifeline-card p-6 space-y-3.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-cyan">Circle</div>
              <h3 className="font-hero font-bold text-lg mt-0.5">Add Important Person</h3>
            </div>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="lifeline-input" />
            <input value={relationType} onChange={(e) => setRelationType(e.target.value)} placeholder="Relation (Family, Friend, Mentor…)" className="lifeline-input" />
            <input value={importantNote} onChange={(e) => setImportantNote(e.target.value)} placeholder="Personal note or reminder" className="lifeline-input" />
            <button type="submit" className="lifeline-btn-primary w-full">
              <Plus className="w-4 h-4" /> Save Person
            </button>
          </form>

          <form onSubmit={handleInteraction} className="lifeline-card p-6 space-y-3.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-cyan">Memory</div>
              <h3 className="font-hero font-bold text-lg mt-0.5">Log Moment</h3>
            </div>
            <select value={personId} onChange={(e) => setPersonId(e.target.value)} className="lifeline-input">
              {state.people.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <input required value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Short memory or conversation note…" className="lifeline-input" />
            <button type="submit" className="lifeline-btn-primary w-full">Record Interaction</button>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {state.people.map((p) => (
              <div key={p.id} className="lifeline-glass p-5 flex items-start gap-3.5">
                <div className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-cyan/30 via-sky/25 to-cyan/15 border border-cyan/25 flex items-center justify-center font-hero font-bold text-sm text-cyan">
                  {p.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-hero font-bold text-base truncate">{p.name}</h4>
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-[var(--border-subtle)] text-[var(--text-secondary)] shrink-0">
                      {p.relationType}
                    </span>
                  </div>
                  {p.importantNote && <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">{p.importantNote}</p>}
                  {p.lastInteraction && (
                    <p className="text-[11px] font-mono text-[var(--text-muted)] mt-3">
                      Last logged: {p.lastInteraction}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="lifeline-card p-6 space-y-3">
            <h3 className="font-hero font-bold text-lg">
              Recent <span className="font-editorial text-[1.12em]">moments</span>
            </h3>
            {state.interactions.map((i) => {
              const person = state.people.find((p) => p.id === i.personId);
              return (
                <div key={i.id} className="p-4 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] text-sm">
                  <div className="flex justify-between text-xs font-mono text-[var(--text-muted)] mb-1">
                    <span className="text-cyan font-semibold">{person?.name ?? 'Unknown'}</span>
                    <span>{i.date}</span>
                  </div>
                  <p className="text-[var(--text-primary)] leading-relaxed">{i.summary}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
