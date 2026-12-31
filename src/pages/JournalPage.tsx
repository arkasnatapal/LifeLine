import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Search, Trash2 } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { todayISO } from '@/lib/utils';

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
      {/* Calm, distraction-free writing canvas */}
      <form onSubmit={handleSave} className="lifeline-glass p-6 md:p-8 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Lock className="w-3.5 h-3.5 text-mint" />
            <span>Private space — nothing here is scored or judged.</span>
          </div>
          <select
            value={moodLabel}
            onChange={(e) => setMoodLabel(e.target.value)}
            className="lifeline-input w-auto py-1.5 text-xs"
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
          className="w-full bg-transparent font-display text-2xl font-semibold outline-none placeholder:text-[var(--text-muted)]/60"
        />

        <textarea
          rows={6}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write freely. You don't need to optimize this entry…"
          className="w-full bg-transparent text-sm leading-relaxed outline-none resize-none placeholder:text-[var(--text-muted)]/60"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={allowAiRead}
              onChange={(e) => setAllowAiRead(e.target.checked)}
              className="accent-[#70E7F5]"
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
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search journal entries…"
            className="lifeline-input pl-10"
          />
        </div>

        {filtered.map((entry) => (
          <article key={entry.id} className="lifeline-card p-6 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono text-[var(--text-muted)]">
                  {entry.date} · {entry.moodLabel}
                </div>
                <h3 className="font-display font-semibold text-lg mt-0.5">{entry.title}</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => toggleJournalAiAccess(entry.id)}
                  title={entry.allowAiRead ? 'AI can read (click to make private)' : 'Private from AI (click to allow)'}
                  className="p-2 rounded-lg hover:bg-white/5 text-[var(--text-muted)]"
                >
                  {entry.allowAiRead ? <Eye className="w-4 h-4 text-cyan" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => deleteJournalEntry(entry.id)}
                  className="p-2 rounded-lg hover:bg-white/5 text-[var(--text-muted)] hover:text-amber"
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
      </div>
    </div>
  );
}
