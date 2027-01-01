import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import type { ActivityCategory } from '@/types/lifeline';
import { calcDurationMin, todayISO } from '@/lib/utils';

type Tab = 'activity' | 'meal' | 'water' | 'checkin' | 'task';

export function QuickCaptureModal() {
  const {
    quickCaptureOpen,
    setQuickCaptureOpen,
    addActivity,
    addMeal,
    addWater,
    addCheckIn,
    addTask,
  } = useLifeline();

  const [tab, setTab] = useState<Tab>('activity');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('academics');
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('17:00');
  const [calories, setCalories] = useState('450');
  const [protein, setProtein] = useState('25');
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('snack');
  const [waterMl, setWaterMl] = useState(250);
  const [mood, setMood] = useState(7);
  const [energy, setEnergy] = useState(7);
  const [note, setNote] = useState('');

  const close = () => {
    setQuickCaptureOpen(false);
    setTitle('');
    setNote('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'activity') {
      if (!title.trim()) return;
      addActivity({
        title: title.trim(),
        category,
        startTime,
        endTime,
        durationMin: calcDurationMin(startTime, endTime) || 45,
        tags: [],
        isPlanned: false,
        status: 'completed',
        date: todayISO(),
      });
    } else if (tab === 'meal') {
      if (!title.trim()) return;
      addMeal({
        mealType,
        title: title.trim(),
        time: new Date().toTimeString().slice(0, 5),
        calories: Number(calories) || 0,
        proteinG: Number(protein) || 0,
        carbsG: 0,
        fatG: 0,
        sourceType: 'user_entered',
        date: todayISO(),
      });
    } else if (tab === 'water') {
      addWater(waterMl);
    } else if (tab === 'checkin') {
      addCheckIn({
        date: todayISO(),
        time: new Date().toTimeString().slice(0, 5),
        mood,
        energy,
        note: note.trim() || undefined,
      });
    } else if (tab === 'task') {
      if (!title.trim()) return;
      addTask({
        title: title.trim(),
        category,
        priority: 'medium',
        status: 'todo',
        estimatedMin: 45,
      });
    }
    close();
  };

  return (
    <AnimatePresence>
      {quickCaptureOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="ll-ui fixed inset-0 z-[35] lg:z-[80] flex items-end sm:items-center justify-center p-3 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:p-4 bg-black/70 backdrop-blur-md"
          onClick={close}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[calc(100dvh-6.25rem-env(safe-area-inset-bottom))] lg:max-h-[88dvh] overflow-y-auto lifeline-glass ll-modal p-5 sm:p-6 shadow-panel"
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-cyan">
                  Instant Log
                </div>
                <h2 className="font-hero font-extrabold text-xl">
                  Quick <span className="font-editorial text-[1.12em]">capture</span>
                </h2>
              </div>
              <button
                onClick={close}
                aria-label="Close"
                className="p-2 rounded-full border border-[var(--border-subtle)] hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-1.5 p-1 rounded-full bg-white/[0.04] border border-[var(--border-subtle)] mb-5 overflow-x-auto">
              {(
                [
                  ['activity', 'Activity'],
                  ['meal', 'Meal'],
                  ['water', 'Water'],
                  ['checkin', 'Mood'],
                  ['task', 'Task'],
                ] as Array<[Tab, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  style={
                    tab === id
                      ? {
                          background: 'var(--brand-btn-grad)',
                          color: 'var(--brand-btn-fg)',
                          boxShadow: '0 6px 20px -8px rgb(var(--accent-cyan) / 0.65)',
                        }
                      : undefined
                  }
                  className={`flex-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    tab === id
                      ? ''
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {(tab === 'activity' || tab === 'meal' || tab === 'task') && (
                <div>
                  <label className="text-xs text-[var(--text-secondary)] mb-1.5 block">Title</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      tab === 'meal' ? 'e.g., Paneer wrap' : tab === 'task' ? 'e.g., Revise STA notes' : 'e.g., Evening walk'
                    }
                    className="lifeline-input"
                  />
                </div>
              )}

              {tab === 'activity' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-[var(--text-secondary)] mb-1.5 block">Start</label>
                      <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="lifeline-input" />
                    </div>
                    <div>
                      <label className="text-xs text-[var(--text-secondary)] mb-1.5 block">End</label>
                      <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="lifeline-input" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] mb-1.5 block">Category</label>
                    <select value={category} onChange={(e) => setCategory(e.target.value as ActivityCategory)} className="lifeline-input">
                      <option value="academics">Academics</option>
                      <option value="college">College</option>
                      <option value="deep_work">Deep Work</option>
                      <option value="exercise">Exercise</option>
                      <option value="gaming">Gaming</option>
                      <option value="social">Social</option>
                      <option value="personal">Personal</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </>
              )}

              {tab === 'meal' && (
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] mb-1.5 block">Type</label>
                    <select value={mealType} onChange={(e) => setMealType(e.target.value as typeof mealType)} className="lifeline-input">
                      <option value="breakfast">Breakfast</option>
                      <option value="lunch">Lunch</option>
                      <option value="dinner">Dinner</option>
                      <option value="snack">Snack</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] mb-1.5 block">kcal</label>
                    <input type="number" value={calories} onChange={(e) => setCalories(e.target.value)} className="lifeline-input" />
                  </div>
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] mb-1.5 block">Protein (g)</label>
                    <input type="number" value={protein} onChange={(e) => setProtein(e.target.value)} className="lifeline-input" />
                  </div>
                </div>
              )}

              {tab === 'water' && (
                <div className="grid grid-cols-3 gap-2.5">
                  {[250, 500, 750].map((v) => (
                    <button
                      type="button"
                      key={v}
                      onClick={() => setWaterMl(v)}
                      className={`py-3.5 rounded-2xl text-sm font-mono border transition-all ${
                        waterMl === v
                          ? 'bg-cyan/15 border-cyan/50 text-cyan shadow-[0_0_20px_rgb(var(--accent-cyan)/0.22)]'
                          : 'border-[var(--border-subtle)] bg-white/[0.03]'
                      }`}
                    >
                      +{v} ml
                    </button>
                  ))}
                </div>
              )}

              {tab === 'checkin' && (
                <div className="space-y-3.5">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[var(--text-secondary)]">Mood</span>
                      <span className="font-mono text-cyan">{mood}/10</span>
                    </div>
                    <input type="range" min={1} max={10} value={mood} onChange={(e) => setMood(Number(e.target.value))} className="w-full accent-[#00F0FF]" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[var(--text-secondary)]">Energy</span>
                      <span className="font-mono text-mint">{energy}/10</span>
                    </div>
                    <input type="range" min={1} max={10} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} className="w-full accent-[#34D399]" />
                  </div>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional short note…"
                    className="lifeline-input"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button type="button" onClick={close} className="lifeline-btn-ghost">
                  Cancel
                </button>
                <button type="submit" className="lifeline-btn-primary">
                  Save Entry
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
