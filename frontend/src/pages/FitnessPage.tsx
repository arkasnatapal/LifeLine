import React, { useState } from 'react';
import { Award, Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { todayISO, uid } from '@/lib/utils';

export function FitnessPage() {
  const { state, addWorkout } = useLifeline();
  const [title, setTitle] = useState('');
  const [focusArea, setFocusArea] = useState('Upper Body');
  const [durationMin, setDurationMin] = useState(60);
  const [rpe, setRpe] = useState(8);
  const [exerciseName, setExerciseName] = useState('Bench Press');
  const [reps, setReps] = useState(8);
  const [weightKg, setWeightKg] = useState(60);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addWorkout({
      title: title.trim(),
      focusArea,
      date: todayISO(),
      durationMin,
      rpe,
      exercises: [
        {
          id: uid('ex'),
          name: exerciseName,
          muscleGroup: focusArea,
          sets: [{ id: uid('st'), reps, weightKg }],
        },
      ],
    });
    setTitle('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <form onSubmit={handleAdd} className="lg:col-span-4 lifeline-card p-5 space-y-3.5 h-fit">
        <h3 className="font-display font-semibold text-base">Log Workout</h3>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Lower Body Strength" className="lifeline-input" />
        <div className="grid grid-cols-2 gap-3">
          <input value={focusArea} onChange={(e) => setFocusArea(e.target.value)} placeholder="Focus area" className="lifeline-input" />
          <input type="number" min={10} value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} placeholder="Minutes" className="lifeline-input" />
        </div>
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
          <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">Top Exercise</div>
          <input value={exerciseName} onChange={(e) => setExerciseName(e.target.value)} className="lifeline-input" />
          <div className="grid grid-cols-3 gap-2">
            <input type="number" value={reps} onChange={(e) => setReps(Number(e.target.value))} placeholder="Reps" className="lifeline-input" />
            <input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} placeholder="kg" className="lifeline-input" />
            <input type="number" min={1} max={10} value={rpe} onChange={(e) => setRpe(Number(e.target.value))} placeholder="RPE" className="lifeline-input" />
          </div>
        </div>
        <button type="submit" className="w-full lifeline-btn-primary">
          <Plus className="w-4 h-4" /> Save Workout
        </button>
      </form>

      <div className="lg:col-span-8 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="lifeline-card p-4">
            <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Sessions Logged</div>
            <div className="font-mono text-2xl font-semibold text-mint mt-1">{state.workouts.length}</div>
          </div>
          <div className="lifeline-card p-4">
            <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Total Minutes</div>
            <div className="font-mono text-2xl font-semibold mt-1">
              {state.workouts.reduce((a, b) => a + b.durationMin, 0)}m
            </div>
          </div>
          <div className="lifeline-card p-4">
            <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Avg RPE</div>
            <div className="font-mono text-2xl font-semibold text-cyan mt-1">
              {state.workouts.length
                ? (state.workouts.reduce((a, b) => a + b.rpe, 0) / state.workouts.length).toFixed(1)
                : '—'}
            </div>
          </div>
        </div>

        {state.workouts.map((wo) => (
          <div key={wo.id} className="lifeline-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-display font-semibold text-base">{wo.title}</h4>
                <div className="text-xs text-[var(--text-muted)] font-mono">
                  {wo.date} · {wo.durationMin}m · RPE {wo.rpe}/10
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] bg-mint/10 text-mint">
                {wo.focusArea}
              </span>
            </div>
            <div className="space-y-2">
              {wo.exercises.map((ex) => (
                <div key={ex.id} className="p-3 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium">{ex.name}</span>
                  <div className="flex flex-wrap gap-2 font-mono">
                    {ex.sets.map((st, idx) => (
                      <span key={st.id} className="px-2 py-0.5 rounded bg-white/5 inline-flex items-center gap-1">
                        S{idx + 1}: {st.reps}×{st.weightKg}kg
                        {st.isPr && <Award className="w-3 h-3 text-amber" />}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {wo.notes && <p className="text-xs text-[var(--text-secondary)]">{wo.notes}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
