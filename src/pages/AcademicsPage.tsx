import React, { useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { todayISO } from '@/lib/utils';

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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weekly Hours Chart */}
        <div className="lg:col-span-7 lifeline-card p-5">
          <h3 className="font-display font-semibold text-base mb-1">Planned vs Actual Study Hours</h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">This week by subject</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151B26',
                    border: '1px solid rgba(255,255,255,0.09)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="Target" fill="rgba(255,255,255,0.12)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Logged" fill="#70E7F5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Log Study Session */}
        <form onSubmit={handleLog} className="lg:col-span-5 lifeline-card p-5 space-y-3.5">
          <h3 className="font-display font-semibold text-base">Record Study Session</h3>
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
              <label className="text-[11px] text-[var(--text-muted)] block mb-1">Duration (min)</label>
              <input
                type="number"
                min={5}
                value={actualMin}
                onChange={(e) => setActualMin(Number(e.target.value))}
                className="lifeline-input"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-muted)] block mb-1">Focus (1–5)</label>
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
            <div key={sub.id} className="lifeline-card p-5 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono" style={{ color: sub.color }}>
                    {sub.code}
                  </span>
                  {sub.examDate && (
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      Exam {sub.examDate}
                    </span>
                  )}
                </div>
                <h4 className="font-display font-semibold text-base mt-1">{sub.name}</h4>
                <div className="flex justify-between text-xs text-[var(--text-muted)] mt-2 font-mono">
                  <span>{sub.loggedHoursThisWeek}h / {sub.targetHoursPerWeek}h</span>
                  <span>{pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] mt-1.5 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: sub.color }} />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Topics (click to cycle status)
                </div>
                {sub.topics.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => cycleTopicStatus(sub.id, t.id)}
                    className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)] text-left text-xs hover:border-white/20"
                  >
                    <span className="truncate">{t.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-[10px] shrink-0 ${
                        t.status === 'completed'
                          ? 'bg-mint/15 text-mint'
                          : t.status === 'needs_revision'
                            ? 'bg-amber/15 text-amber'
                            : t.status === 'in_progress'
                              ? 'bg-cyan/15 text-cyan'
                              : 'bg-white/5 text-[var(--text-muted)]'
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
