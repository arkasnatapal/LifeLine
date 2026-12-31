import React, { useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { CHART_TOOLTIP_STYLE, todayISO } from '@/lib/utils';
import { PageHero } from '@/components/LifelinePrimitives';

export function AcademicsPage() {
  const { state, addStudySession, cycleTopicStatus } = useLifeline();
  const [subjectId, setSubjectId] = useState(state.subjects[0]?.id ?? '');
  const [topicTitle, setTopicTitle] = useState('');
  const [actualMin, setActualMin] = useState(60);
  const [focusRating, setFocusRating] = useState(4);

  const chartData = state.subjects.map((s) => ({
    name: s.code,
    Logged: s.loggedHoursThisWeek,
    Target: s.targetHoursPerWeek,
  }));

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !topicTitle.trim()) return;
    addStudySession({
      subjectId,
      topicTitle: topicTitle.trim(),
      plannedMin: actualMin,
      actualMin,
      focusRating,
      date: todayISO(),
    });
    setTopicTitle('');
  };

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Focus · Study Studio"
        lead="Subjects &"
        accent="mastery."
        description="Track study hours against weekly targets, log focus sessions, and cycle topic readiness."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weekly Hours Chart */}
        <div className="lg:col-span-7 lifeline-glass p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-hero font-bold text-lg">
                Planned vs actual <span className="font-editorial text-[1.12em]">hours</span>
              </h3>
              <p className="text-xs text-[var(--text-muted)]">This week by subject</p>
            </div>
            <span className="px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-cyan/10 text-cyan border border-cyan/25">
              Weekly pace
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="Target" fill="rgba(255,255,255,0.14)" radius={[8, 8, 0, 0]} />
                <Bar dataKey="Logged" fill="#00F0FF" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Log Study Session */}
        <form onSubmit={handleLog} className="lg:col-span-5 lifeline-card p-6 space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-cyan">Focus Log</div>
            <h3 className="font-hero font-bold text-lg mt-0.5">Record Study Session</h3>
          </div>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="lifeline-input">
            {state.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
          <input
            required
            value={topicTitle}
            onChange={(e) => setTopicTitle(e.target.value)}
            placeholder="Topic studied…"
            className="lifeline-input"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-[var(--text-muted)] block mb-1.5">Duration (min)</label>
              <input
                type="number"
                min={5}
                value={actualMin}
                onChange={(e) => setActualMin(Number(e.target.value))}
                className="lifeline-input"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-muted)] block mb-1.5">Focus (1–5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={focusRating}
                onChange={(e) => setFocusRating(Number(e.target.value))}
                className="lifeline-input"
              />
            </div>
          </div>
          <button type="submit" className="w-full lifeline-btn-primary">
            <Plus className="w-4 h-4" /> Save Session
          </button>
        </form>
      </div>

      {/* Subject Cards & Topics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {state.subjects.map((sub) => {
          const pct = Math.min(100, Math.round((sub.loggedHoursThisWeek / sub.targetHoursPerWeek) * 100));
          return (
            <div key={sub.id} className="lifeline-card p-6 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full border"
                    style={{ color: sub.color, borderColor: `${sub.color}44`, backgroundColor: `${sub.color}16` }}
                  >
                    {sub.code}
                  </span>
                  {sub.examDate && (
                    <span className="text-[10px] font-mono text-[var(--text-muted)] px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-[var(--border-subtle)]">
                      Exam {sub.examDate}
                    </span>
                  )}
                </div>
                <h4 className="font-hero font-bold text-lg mt-2.5 leading-snug">{sub.name}</h4>
                <div className="flex justify-between text-xs text-[var(--text-muted)] mt-3 font-mono tabular-nums">
                  <span>{sub.loggedHoursThisWeek}h / {sub.targetHoursPerWeek}h</span>
                  <span className="text-[var(--text-primary)] font-semibold">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.07] mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: sub.color }}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Topics (tap to cycle)
                </div>
                {sub.topics.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => cycleTopicStatus(sub.id, t.id)}
                    className="w-full flex items-center justify-between gap-2 p-3 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] text-left text-xs hover:border-[var(--border-strong)] transition-all"
                  >
                    <span className="truncate font-medium">{t.title}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] shrink-0 ${
                        t.status === 'completed'
                          ? 'bg-mint/15 text-mint border border-mint/25'
                          : t.status === 'needs_revision'
                            ? 'bg-amber/15 text-amber border border-amber/25'
                            : t.status === 'in_progress'
                              ? 'bg-cyan/15 text-cyan border border-cyan/25'
                              : 'bg-white/[0.06] text-[var(--text-muted)]'
                      }`}
                    >
                      {t.status.replace('_', ' ')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
