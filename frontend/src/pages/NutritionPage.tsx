import React, { useState } from 'react';
import { Droplets, Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { todayISO } from '@/lib/utils';

export function NutritionPage() {
  const { state, addMeal, addWater } = useLifeline();
  const [title, setTitle] = useState('');
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('dinner');
  const [calories, setCalories] = useState(550);
  const [proteinG, setProteinG] = useState(32);
  const [carbsG, setCarbsG] = useState(55);
  const [fatG, setFatG] = useState(18);
  const [isEstimate, setIsEstimate] = useState(false);

  const totals = state.meals.reduce(
    (acc, m) => ({
      cal: acc.cal + m.calories,
      pro: acc.pro + m.proteinG,
      carb: acc.carb + m.carbsG,
      fat: acc.fat + m.fatG,
    }),
    { cal: 0, pro: 0, carb: 0, fat: 0 }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addMeal({
      mealType,
      title: title.trim(),
      time: new Date().toTimeString().slice(0, 5),
      calories,
      proteinG,
      carbsG,
      fatG,
      sourceType: isEstimate ? 'ai_estimated' : 'user_entered',
      date: todayISO(),
    });
    setTitle('');
  };

  const calPct = Math.min(100, Math.round((totals.cal / state.preferences.dailyCalorieTarget) * 100));
  const proPct = Math.min(100, Math.round((totals.pro / state.preferences.dailyProteinTargetG) * 100));
  const waterPct = Math.min(100, Math.round((state.hydrationMl / state.preferences.dailyWaterTargetMl) * 100));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="lifeline-card p-5">
          <div className="text-xs text-[var(--text-muted)]">Calories</div>
          <div className="font-mono text-2xl font-semibold mt-1">
            {totals.cal} <span className="text-xs text-[var(--text-muted)]">/ {state.preferences.dailyCalorieTarget}</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] mt-3 overflow-hidden">
            <div className="h-full bg-amber rounded-full" style={{ width: `${calPct}%` }} />
          </div>
        </div>
        <div className="lifeline-card p-5">
          <div className="text-xs text-[var(--text-muted)]">Protein</div>
          <div className="font-mono text-2xl font-semibold mt-1">
            {totals.pro}g <span className="text-xs text-[var(--text-muted)]">/ {state.preferences.dailyProteinTargetG}g</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] mt-3 overflow-hidden">
            <div className="h-full bg-mint rounded-full" style={{ width: `${proPct}%` }} />
          </div>
        </div>
        <div className="lifeline-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-cyan" /> Hydration
            </span>
            <button onClick={() => addWater(250)} className="text-xs text-cyan hover:underline">
              +250 ml
            </button>
          </div>
          <div className="font-mono text-2xl font-semibold mt-1">
            {(state.hydrationMl / 1000).toFixed(2)}L{' '}
            <span className="text-xs text-[var(--text-muted)]">
              / {(state.preferences.dailyWaterTargetMl / 1000).toFixed(1)}L
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] mt-3 overflow-hidden">
            <div className="h-full bg-cyan rounded-full" style={{ width: `${waterPct}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleSubmit} className="lg:col-span-4 lifeline-card p-5 space-y-3.5 h-fit">
          <h3 className="font-display font-semibold text-base">Log Meal</h3>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Meal description…" className="lifeline-input" />
          <select value={mealType} onChange={(e) => setMealType(e.target.value as typeof mealType)} className="lifeline-input">
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snack">Snack</option>
          </select>
          <div className="grid grid-cols-2 gap-2.5">
            <input type="number" value={calories} onChange={(e) => setCalories(Number(e.target.value))} placeholder="kcal" className="lifeline-input" />
            <input type="number" value={proteinG} onChange={(e) => setProteinG(Number(e.target.value))} placeholder="Protein g" className="lifeline-input" />
            <input type="number" value={carbsG} onChange={(e) => setCarbsG(Number(e.target.value))} placeholder="Carbs g" className="lifeline-input" />
            <input type="number" value={fatG} onChange={(e) => setFatG(Number(e.target.value))} placeholder="Fat g" className="lifeline-input" />
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input type="checkbox" checked={isEstimate} onChange={(e) => setIsEstimate(e.target.checked)} className="accent-[#E9B875]" />
            Mark values as rough estimate
          </label>
          <button type="submit" className="w-full lifeline-btn-primary">
            <Plus className="w-4 h-4" /> Save Meal
          </button>
        </form>

        <div className="lg:col-span-8 lifeline-card p-5 space-y-3">
          <h3 className="font-display font-semibold text-base">Logged Meals</h3>
          {state.meals.map((m) => (
            <div key={m.id} className="p-3.5 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{m.title}</span>
                  {m.sourceType === 'ai_estimated' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber/15 text-amber border border-amber/25">
                      estimated
                    </span>
                  )}
                </div>
                <div className="text-xs text-[var(--text-muted)] capitalize font-mono mt-0.5">
                  {m.mealType} · {m.time}
                </div>
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)] flex gap-3">
                <span className="text-[var(--text-primary)]">{m.calories} kcal</span>
                <span>P {m.proteinG}g</span>
                <span>C {m.carbsG}g</span>
                <span>F {m.fatG}g</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
