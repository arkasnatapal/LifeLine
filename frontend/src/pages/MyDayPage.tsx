import React, { useEffect, useState } from 'react';
import { CalendarDays, Check, Pause, Play, Plus, Square, Trash2 } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import type { ActivityCategory } from '@/types/lifeline';
import { CATEGORY_META, calcDurationMin, formatMinutes, todayISO } from '@/lib/utils';
import { EmptyState } from '@/components/LifelinePrimitives';
import { PageHero } from '@/components/VibeHero';

export function MyDayPage() {
  const { state, addActivity, updateActivityStatus, deleteActivity } = useLifeline();
  const [filter, setFilter] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('academics');
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('18:00');

  // Simple live activity timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSec, setTimerSec] = useState(0);
  const [timerLabel, setTimerLabel] = useState('Deep focus session');

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const stopAndLogTimer = () => {
    const mins = Math.max(1, Math.round(timerSec / 60));
    const now = new Date();
    const end = now.toTimeString().slice(0, 5);
    const startDate = new Date(now.getTime() - mins * 60_000);
    const start = startDate.toTimeString().slice(0, 5);
    addActivity({
      title: timerLabel.trim() || 'Focus session',
      category: 'deep_work',
      startTime: start,
      endTime: end,
      durationMin: mins,
      tags: ['timer'],
      isPlanned: false,
      status: 'completed',
      date: todayISO(),
    });
    setTimerRunning(false);
    setTimerSec(0);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addActivity({
      title: title.trim(),
      category,
      startTime,
      endTime,
      durationMin: calcDurationMin(startTime, endTime) || 30,
      tags: [],
      isPlanned: true,
      status: 'planned',
      date: todayISO(),
    });
    setTitle('');
  };

  const visible =
    filter === 'all' ? state.activities : state.activities.filter((a) => a.category === filter);

  const hh = String(Math.floor(timerSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((timerSec % 3600) / 60)).padStart(2, '0');
  const ss = String(timerSec % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Capture · Step 1"
        lead="Shape your"
        accent="day."
        description="Start a live session timer, tick off a block, or log what happened in seconds."
      />

      {/* Live Timer Banner */}
      <div className="lifeline-glass p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="flex-1 space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-cyan">
            <span className={`h-2 w-2 rounded-full bg-cyan ${timerRunning ? 'animate-ping' : ''}`} />
            <span>Live Session Chronograph</span>
          </div>
          <input
            value={timerLabel}
            onChange={(e) => setTimerLabel(e.target.value)}
            className="bg-transparent text-xl font-hero font-bold outline-none w-full"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-3xl font-bold tracking-wider text-cyan tabular-nums px-4 py-1.5 rounded-2xl bg-[var(--surface-highlight)] border border-[var(--border-subtle)]">
            {hh}:{mm}:{ss}
          </span>
          <button
            onClick={() => setTimerRunning((r) => !r)}
            className="lifeline-btn-primary"
          >
            {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{timerRunning ? 'Pause' : timerSec > 0 ? 'Resume' : 'Start'}</span>
          </button>
          {timerSec > 0 && (
            <button
              onClick={stopAndLogTimer}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold bg-mint/15 text-mint border border-mint/30 hover:bg-mint/25 transition-colors"
            >
              <Square className="w-3.5 h-3.5" /> Finish &amp; Log
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Manual Entry Form */}
        <form onSubmit={handleAdd} className="lg:col-span-4 lifeline-card p-6 space-y-4 h-fit">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-cyan">New Block</div>
            <h3 className="font-hero font-bold text-lg mt-0.5">Add Activity</h3>
          </div>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Activity title…"
            className="lifeline-input"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ActivityCategory)}
            className="lifeline-input"
          >
            {Object.entries(CATEGORY_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-[var(--text-muted)] block mb-1.5">Start</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="lifeline-input" />
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-muted)] block mb-1.5">End</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="lifeline-input" />
            </div>
          </div>
          <button type="submit" className="w-full lifeline-btn-primary">
            <Plus className="w-4 h-4" /> Log Block
          </button>
        </form>

        {/* Activity List */}
        <div className="lg:col-span-8 lifeline-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-hero font-bold text-lg">
              Today’s <span className="font-editorial text-[1.12em]">activities</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'academics', 'college', 'exercise', 'deep_work', 'personal', 'gaming'].map((c) => (
                <button
                  key={c}
                  onClick={() => setFilter(c)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium capitalize transition-all ${
                    filter === c
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-fg)] font-semibold'
                      : 'bg-white/[0.04] text-[var(--text-muted)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {c.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {visible.map((act) => {
              const cat = CATEGORY_META[act.category] ?? CATEGORY_META.other;
              return (
                <div
                  key={act.id}
                  className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all"
                >
                  <div className="font-mono text-xs text-[var(--text-muted)] w-24 shrink-0 tabular-nums">
                    {act.startTime}–{act.endTime}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">{act.title}</div>
                    <div className="flex items-center gap-2 text-[11px] mt-0.5">
                      <span style={{ color: cat.color }}>{cat.label}</span>
                      <span className="text-[var(--text-muted)] font-mono">
                        {formatMinutes(act.durationMin)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      updateActivityStatus(act.id, act.status === 'completed' ? 'planned' : 'completed')
                    }
                    className={`p-2 rounded-full border transition-all ${
                      act.status === 'completed'
                        ? 'bg-mint/15 border-mint/35 text-mint'
                        : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                    title="Toggle complete"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteActivity(act.id)}
                    className="p-2 rounded-full border border-transparent text-[var(--text-muted)] hover:text-amber hover:bg-white/[0.06] transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
            {visible.length === 0 && (
              <EmptyState
                icon={CalendarDays}
                title="Nothing under this filter yet"
                subtitle="Switch filters or log a block on the left to see it appear on your day."
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
