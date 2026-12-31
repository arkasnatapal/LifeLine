import React, { useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { calcDurationMin, formatMinutes, todayISO } from '@/lib/utils';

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
      <div className="lifeline-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display font-semibold text-base">Weekly Sleep &amp; Energy</h3>
            <p className="text-xs text-[var(--text-muted)]">Self-reported data only — not medical advice or diagnosis.</p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-white/[0.04] text-[var(--text-muted)] border border-[var(--border-subtle)]">
            Health Connect ready
          </span>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={state.weeklyTrends}>
              <defs>
                <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#9B8CFF" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#9B8CFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="energyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8FE0B2" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8FE0B2" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#151B26', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, fontSize: 12 }} />
              <Area type="monotone" dataKey="sleepHours" name="Sleep (hrs)" stroke="#9B8CFF" fill="url(#sleepGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="energy" name="Energy (/10)" stroke="#8FE0B2" fill="url(#energyGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleSleep} className="lifeline-card p-5 space-y-3.5">
          <h3 className="font-display font-semibold text-base">Log Sleep</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-[var(--text-muted)] block mb-1">Bedtime</label>
              <input type="time" value={sleepStart} onChange={(e) => setSleepStart(e.target.value)} className="lifeline-input" />
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-muted)] block mb-1">Wake time</label>
              <input type="time" value={sleepEnd} onChange={(e) => setSleepEnd(e.target.value)} className="lifeline-input" />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[var(--text-secondary)]">Quality</span>
              <span className="font-mono text-violet">{quality}/5</span>
            </div>
            <input type="range" min={1} max={5} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-[#9B8CFF]" />
          </div>
          <button type="submit" className="lifeline-btn-primary w-full">
            <Plus className="w-4 h-4" /> Save Sleep Log
          </button>
          <div className="pt-2 space-y-1.5 text-xs">
            {state.sleepLogs.slice(0, 3).map((sl) => (
              <div key={sl.id} className="flex justify-between py-1.5 border-t border-[var(--border-subtle)] font-mono text-[var(--text-secondary)]">
                <span>{sl.date}</span>
                <span>{formatMinutes(sl.durationMin)} · Q{sl.quality}/5</span>
              </div>
            ))}
          </div>
        </form>

        <form onSubmit={handleCheckIn} className="lifeline-card p-5 space-y-3.5">
          <h3 className="font-display font-semibold text-base">Mood &amp; Energy Check-In</h3>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[var(--text-secondary)]">Mood</span>
              <span className="font-mono text-cyan">{mood}/10</span>
            </div>
            <input type="range" min={1} max={10} value={mood} onChange={(e) => setMood(Number(e.target.value))} className="w-full accent-[#70E7F5]" />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[var(--text-secondary)]">Energy</span>
              <span className="font-mono text-mint">{energy}/10</span>
            </div>
            <input type="range" min={1} max={10} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} className="w-full accent-[#8FE0B2]" />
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
