import React, { useState } from 'react';
import { BookOpen, Eye, EyeOff, Lock, Search, Trash2 } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { todayISO } from '@/lib/utils';
import { EmptyState } from '@/components/LifelinePrimitives';
import { PageHero } from '@/components/VibeHero';

export function JournalPage() {
  const { state, addJournalEntry, toggleJournalAiAccess, deleteJournalEntry } = useLifeline();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [moodLabel, setMoodLabel] = useState('Calm');
  const [allowAiRead, setAllowAiRead] = useState(false);
  const [search, setSearch] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    addJournalEntry({
      date: todayISO(),
      title: title.trim() || 'Untitled reflection',
      content: content.trim(),
      moodLabel,
      isPrivate: true,
      allowAiRead,
      tags: [],
    });
    setTitle('');
    setContent('');
    setAllowAiRead(false);
  };

  const filtered = state.journalEntries.filter(
    (j) =>
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.content.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHero
        eyebrow="Sanctuary · Private by Default"
        lead="One quiet"
        accent="page."
        description="Your journal is closed to AI unless you explicitly open an entry. Nothing here is scored or judged."
      />

      {/* Calm, distraction-free writing canvas */}
      <form onSubmit={handleSave} className="lifeline-glass p-6 md:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-mint/10 border border-mint/25 text-xs text-mint">
            <Lock className="w-3.5 h-3.5" />
            <span>Private space — closed to AI</span>
          </div>
          <select
            value={moodLabel}
            onChange={(e) => setMoodLabel(e.target.value)}
            className="lifeline-input w-auto py-1.5 px-3.5 rounded-full text-xs"
          >
            <option>Calm</option>
            <option>Reflective</option>
            <option>Grateful</option>
            <option>Heavy</option>
            <option>Focused</option>
          </select>
        </div>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Give this moment a title (optional)…"
          className="w-full bg-transparent font-hero text-2xl md:text-3xl font-extrabold outline-none placeholder:text-[var(--text-muted)]/60"
        />

        <textarea
          rows={6}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write freely. You don't need to optimize this entry…"
          className="w-full bg-transparent text-sm md:text-base leading-relaxed outline-none resize-none placeholder:text-[var(--text-muted)]/60"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
          <label className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={allowAiRead}
              onChange={(e) => setAllowAiRead(e.target.checked)}
              className="accent-[#00F0FF]"
            />
            Allow AI Companion to read this entry (OFF by default)
          </label>
          <button type="submit" className="lifeline-btn-primary">
            Save Entry
          </button>
        </div>
      </form>

      {/* History */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search journal entries…"
            className="lifeline-input pl-11 rounded-full"
          />
        </div>

        {filtered.map((entry) => (
          <article key={entry.id} className="lifeline-card p-6 md:p-7 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                  <span>{entry.date}</span>
                  <span>·</span>
                  <span className="font-editorial text-sm text-cyan">{entry.moodLabel}</span>
                </div>
                <h3 className="font-hero font-bold text-xl mt-1">{entry.title}</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => toggleJournalAiAccess(entry.id)}
                  title={entry.allowAiRead ? 'AI can read (click to make private)' : 'Private from AI (click to allow)'}
                  className="p-2 rounded-full hover:bg-white/[0.06] text-[var(--text-muted)] transition-colors"
                >
                  {entry.allowAiRead ? <Eye className="w-4 h-4 text-cyan" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => deleteJournalEntry(entry.id)}
                  className="p-2 rounded-full hover:bg-white/[0.06] text-[var(--text-muted)] hover:text-amber transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
              {entry.content}
            </p>
          </article>
        ))}

        {filtered.length === 0 && (
          <EmptyState
            icon={BookOpen}
            title="No matching entries"
            subtitle="Try another keyword or write a new private reflection above."
          />
        )}
      </div>
    </div>
  );
}
