import React, { useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { CHART_TOOLTIP_STYLE, calcDurationMin, formatMinutes, todayISO } from '@/lib/utils';
import { PageHero } from '@/components/LifelinePrimitives';

export function HealthPage() {
  const { state, addSleepLog, addCheckIn } = useLifeline();
  const [sleepStart, setSleepStart] = useState('23:15');
  const [sleepEnd, setSleepEnd] = useState('06:30');
  const [quality, setQuality] = useState(4);
  const [mood, setMood] = useState(7);
  const [energy, setEnergy] = useState(7);
  const [note, setNote] = useState('');

  const handleSleep = (e: React.FormEvent) => {
    e.preventDefault();
    const dur = calcDurationMin(sleepStart, '24:00') + calcDurationMin('00:00', sleepEnd);
    addSleepLog({
      date: todayISO(),
      sleepStart,
      sleepEnd,
      durationMin: dur > 0 && dur < 960 ? dur : 420,
      quality,
      sourceType: 'user_entered',
    });
  };

  const handleCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    addCheckIn({
      date: todayISO(),
      time: new Date().toTimeString().slice(0, 5),
      mood,
      energy,
      note: note.trim() || undefined,
    });
    setNote('');
  };

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Wellness · Recovery & Signals"
        lead="Sleep, mood &"
        accent="energy."
        description="Self-reported patterns to help you adjust tomorrow around how you really feel — never medical advice."
        right={
          <span className="px-3.5 py-1.5 rounded-full text-[11px] font-mono bg-white/[0.04] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
            Health Connect ready
          </span>
        }
      />

      <div className="lifeline-glass p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-hero font-bold text-lg">
              Weekly sleep &amp; <span className="font-editorial text-[1.12em]">energy</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)]">Self-reported data only — not medical advice or diagnosis.</p>
          </div>
          {/* Miniature heartbeat trace nod */}
          <svg viewBox="0 0 120 24" className="w-28 h-6 opacity-75" fill="none" aria-hidden="true">
            <path d="M0 12h24l6-4 6 4h10l5 8 7-17 7 20 5-11h18l5-4 5 4h22" stroke="#00F0FF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={state.weeklyTrends}>
              <defs>
                <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#A855F7" stopOpacity={0.38} />
                  <stop offset="95%" stopColor="#A855F7" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="energyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34D399" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#34D399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Area type="monotone" dataKey="sleepHours" name="Sleep (hrs)" stroke="#A855F7" fill="url(#sleepGrad)" strokeWidth={2.5} />
              <Area type="monotone" dataKey="energy" name="Energy (/10)" stroke="#34D399" fill="url(#energyGrad)" strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleSleep} className="lifeline-card p-6 space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-violet">Rest</div>
            <h3 className="font-hero font-bold text-lg mt-0.5">Log Sleep</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-[var(--text-muted)] block mb-1.5">Bedtime</label>
              <input type="time" value={sleepStart} onChange={(e) => setSleepStart(e.target.value)} className="lifeline-input" />
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-muted)] block mb-1.5">Wake time</label>
              <input type="time" value={sleepEnd} onChange={(e) => setSleepEnd(e.target.value)} className="lifeline-input" />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[var(--text-secondary)]">Quality</span>
              <span className="font-mono text-violet font-semibold">{quality}/5</span>
            </div>
            <input type="range" min={1} max={5} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-[#A855F7]" />
          </div>
          <button type="submit" className="lifeline-btn-primary w-full">
            <Plus className="w-4 h-4" /> Save Sleep Log
          </button>
          <div className="pt-2 space-y-1.5 text-xs">
            {state.sleepLogs.slice(0, 3).map((sl) => (
              <div key={sl.id} className="flex justify-between py-2 border-t border-[var(--border-subtle)] font-mono text-[var(--text-secondary)]">
                <span>{sl.date}</span>
                <span className="text-[var(--text-primary)]">{formatMinutes(sl.durationMin)} · Q{sl.quality}/5</span>
              </div>
            ))}
          </div>
        </form>

        <form onSubmit={handleCheckIn} className="lifeline-card p-6 space-y-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-cyan">Check-In</div>
            <h3 className="font-hero font-bold text-lg mt-0.5">Mood &amp; Energy Check-In</h3>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[var(--text-secondary)]">Mood</span>
              <span className="font-mono text-cyan font-semibold">{mood}/10</span>
            </div>
            <input type="range" min={1} max={10} value={mood} onChange={(e) => setMood(Number(e.target.value))} className="w-full accent-[#00F0FF]" />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[var(--text-secondary)]">Energy</span>
              <span className="font-mono text-mint font-semibold">{energy}/10</span>
            </div>
            <input type="range" min={1} max={10} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} className="w-full accent-[#34D399]" />
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What might be influencing this?" className="lifeline-input" />
          <button type="submit" className="lifeline-btn-primary w-full">
            Record Check-In
          </button>
        </form>
      </div>
    </div>
  );
}
