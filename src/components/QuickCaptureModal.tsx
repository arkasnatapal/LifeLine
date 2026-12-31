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
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/65 backdrop-blur-sm"
          onClick={close}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md lifeline-card p-5 shadow-panel"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold text-base">Quick Capture</h2>
              <button onClick={close} className="p-1.5 rounded-lg hover:bg-white/5">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-1.5 p-1 rounded-xl bg-white/[0.04] mb-4 overflow-x-auto">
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
                  className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    tab === id
                      ? 'bg-cyan/15 text-cyan'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {(tab === 'activity' || tab === 'meal' || tab === 'task') && (
                <div>
                  <label className="text-xs text-[var(--text-secondary)] mb-1 block">Title</label>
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
                      <label className="text-xs text-[var(--text-secondary)] mb-1 block">Start</label>
                      <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="lifeline-input" />
                    </div>
                    <div>
                      <label className="text-xs text-[var(--text-secondary)] mb-1 block">End</label>
                      <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="lifeline-input" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] mb-1 block">Category</label>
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
                    <label className="text-xs text-[var(--text-secondary)] mb-1 block">Type</label>
                    <select value={mealType} onChange={(e) => setMealType(e.target.value as typeof mealType)} className="lifeline-input">
                      <option value="breakfast">Breakfast</option>
                      <option value="lunch">Lunch</option>
                      <option value="dinner">Dinner</option>
                      <option value="snack">Snack</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] mb-1 block">kcal</label>
                    <input type="number" value={calories} onChange={(e) => setCalories(e.target.value)} className="lifeline-input" />
                  </div>
                  <div>
                    <label className="text-xs text-[var(--text-secondary)] mb-1 block">Protein (g)</label>
                    <input type="number" value={protein} onChange={(e) => setProtein(e.target.value)} className="lifeline-input" />
                  </div>
                </div>
              )}

              {tab === 'water' && (
                <div className="grid grid-cols-3 gap-2">
                  {[250, 500, 750].map((v) => (
                    <button
                      type="button"
                      key={v}
                      onClick={() => setWaterMl(v)}
                      className={`py-3 rounded-xl text-sm font-mono border transition-colors ${
                        waterMl === v
                          ? 'bg-cyan/15 border-cyan/40 text-cyan'
                          : 'border-[var(--border-subtle)] bg-white/[0.03]'
                      }`}
                    >
                      +{v} ml
                    </button>
                  ))}
                </div>
              )}

              {tab === 'checkin' && (
                <div className="space-y-3">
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
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional short note…"
                    className="lifeline-input"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={close} className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-white/5">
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
