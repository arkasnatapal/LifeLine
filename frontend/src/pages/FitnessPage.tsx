import React, { useState } from 'react';
import { Award, Plus } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { todayISO, uid } from '@/lib/utils';
import { PageHero } from '@/components/LifelinePrimitives';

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
    <div className="space-y-6">
      <PageHero
        eyebrow="Movement · Strength & Recovery"
        lead="Training &"
        accent="momentum."
        description="Log sets, reps, and perceived exertion so your workouts stay aligned with recovery."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleAdd} className="lg:col-span-4 lifeline-card p-6 space-y-4 h-fit">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-mint">New Session</div>
            <h3 className="font-hero font-bold text-lg mt-0.5">Log Workout</h3>
          </div>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Lower Body Strength" className="lifeline-input" />
          <div className="grid grid-cols-2 gap-3">
            <input value={focusArea} onChange={(e) => setFocusArea(e.target.value)} placeholder="Focus area" className="lifeline-input" />
            <input type="number" min={10} value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} placeholder="Minutes" className="lifeline-input" />
          </div>
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">Top Exercise</div>
            <input value={exerciseName} onChange={(e) => setExerciseName(e.target.value)} className="lifeline-input" />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-mono text-[var(--text-muted)] block mb-1">Reps</label>
                <input type="number" value={reps} onChange={(e) => setReps(Number(e.target.value))} placeholder="Reps" className="lifeline-input" />
              </div>
              <div>
                <label className="text-[10px] font-mono text-[var(--text-muted)] block mb-1">Weight (kg)</label>
                <input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} placeholder="kg" className="lifeline-input" />
              </div>
              <div>
                <label className="text-[10px] font-mono text-[var(--text-muted)] block mb-1">RPE</label>
                <input type="number" min={1} max={10} value={rpe} onChange={(e) => setRpe(Number(e.target.value))} placeholder="RPE" className="lifeline-input" />
              </div>
            </div>
          </div>
          <button type="submit" className="w-full lifeline-btn-primary">
            <Plus className="w-4 h-4" /> Save Workout
          </button>
        </form>

        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="lifeline-glass p-5">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">Sessions Logged</div>
              <div className="font-hero font-extrabold text-3xl text-mint mt-1.5 tabular-nums">{state.workouts.length}</div>
            </div>
            <div className="lifeline-glass p-5">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">Total Minutes</div>
              <div className="font-hero font-extrabold text-3xl mt-1.5 tabular-nums">
                {state.workouts.reduce((a, b) => a + b.durationMin, 0)}m
              </div>
            </div>
            <div className="lifeline-glass p-5">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">Avg RPE</div>
              <div className="font-hero font-extrabold text-3xl text-cyan mt-1.5 tabular-nums">
                {state.workouts.length
                  ? (state.workouts.reduce((a, b) => a + b.rpe, 0) / state.workouts.length).toFixed(1)
                  : '—'}
              </div>
            </div>
          </div>

          {state.workouts.map((wo) => (
            <div key={wo.id} className="lifeline-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-hero font-bold text-lg">{wo.title}</h4>
                  <div className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                    {wo.date} · {wo.durationMin}m · RPE {wo.rpe}/10
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-mint/15 text-mint border border-mint/30">
                  {wo.focusArea}
                </span>
              </div>
              <div className="space-y-2.5">
                {wo.exercises.map((ex) => (
                  <div key={ex.id} className="p-3.5 rounded-2xl bg-white/[0.03] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-sm">{ex.name}</span>
                    <div className="flex flex-wrap gap-2 font-mono">
                      {ex.sets.map((st, idx) => (
                        <span key={st.id} className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-[var(--border-subtle)] inline-flex items-center gap-1.5">
                          S{idx + 1}: {st.reps}×{st.weightKg}kg
                          {st.isPr && <Award className="w-3.5 h-3.5 text-amber" />}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {wo.notes && <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{wo.notes}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
