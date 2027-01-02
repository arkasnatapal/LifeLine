import type { LifelineState } from '@/types/lifeline';
import type { FeedbackEvent, ModelStateSnapshot, PredictionOutputs } from '@/lib/intelligence/types';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function round(v: number, d = 2): number {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-clamp(z, -10, 10)));
}

interface Row {
  sleep: number;
  study: number;
  workout: number;
  gaming: number;
  energy?: number;
  mood?: number;
  completed?: 0 | 1;
}

function buildRows(state: LifelineState): Row[] {
  const rows: Row[] = [];
  for (const p of state.weeklyTrends) {
    if (p.sleepHours === null && p.studyHours === null && p.energy === null && p.mood === null) continue;
    rows.push({
      sleep: p.sleepHours ?? 7,
      study: p.studyHours ?? 2,
      workout: p.workoutMin ?? 0,
      gaming: p.gamingHours ?? 0,
      energy: p.energy ?? undefined,
      mood: p.mood ?? undefined,
      completed: (p.studyHours ?? 0) >= 2 ? 1 : 0,
    });
  }
  return rows;
}

/**
 * Online Ridge Regression using gradient descent with L2 penalty.
 * Produces real learned parameter snapshots (no fake progress or random values).
 */
function fitRidge(
  initial: Record<string, number>,
  rows: Row[],
  target: 'energy' | 'mood',
  steps = 40
): { weights: Record<string, number>; pred: number | null; count: number } {
  const labeled = rows.filter((r) => typeof r[target] === 'number');
  const w = {
    bias: initial.bias ?? 5.5,
    sleep: initial.sleep ?? 0.35,
    study: initial.study ?? -0.05,
    workout: initial.workout ?? 0.08,
    gaming: initial.gaming ?? -0.15,
  };

  if (labeled.length >= 2) {
    const lr = 0.03;
    const reg = 0.05;
    for (let s = 0; s < steps; s++) {
      const g = { bias: 0, sleep: 0, study: 0, workout: 0, gaming: 0 };
      for (const r of labeled) {
        const x1 = r.sleep - 7;
        const x2 = r.study - 3;
        const x3 = r.workout / 30;
        const x4 = r.gaming - 1;
        const pred = w.bias + w.sleep * x1 + w.study * x2 + w.workout * x3 + w.gaming * x4;
        const err = pred - (r[target] as number);
        g.bias += err;
        g.sleep += err * x1;
        g.study += err * x2;
        g.workout += err * x3;
        g.gaming += err * x4;
      }
      const n = labeled.length;
      w.bias = round(clamp(w.bias - lr * (g.bias / n), 1, 10), 4);
      w.sleep = round(clamp(w.sleep - lr * (g.sleep / n + reg * w.sleep), -2, 2.5), 4);
      w.study = round(clamp(w.study - lr * (g.study / n + reg * w.study), -1.5, 1.5), 4);
      w.workout = round(clamp(w.workout - lr * (g.workout / n + reg * w.workout), -1.5, 2), 4);
      w.gaming = round(clamp(w.gaming - lr * (g.gaming / n + reg * w.gaming), -1.8, 1.2), 4);
    }
  }

  const last = rows[rows.length - 1];
  const pred =
    labeled.length >= 2 && last
      ? round(
          clamp(
            w.bias +
              w.sleep * (last.sleep - 7) +
              w.study * (last.study - 3) +
              w.workout * (last.workout / 30) +
              w.gaming * (last.gaming - 1),
            1,
            10
          ),
          1
        )
      : null;

  return { weights: w, pred, count: labeled.length };
}

/**
 * Online Logistic Regression for habit/study completion probability.
 */
function fitLogistic(
  initial: Record<string, number>,
  rows: Row[],
  steps = 35
): { weights: Record<string, number>; prob: number | null; count: number } {
  const labeled = rows.filter((r) => typeof r.completed === 'number');
  const w = {
    bias: initial.bias ?? 0.2,
    sleep: initial.sleep ?? 0.35,
    gaming: initial.gaming ?? -0.25,
    workout: initial.workout ?? 0.2,
  };

  if (labeled.length >= 3) {
    const lr = 0.08;
    const reg = 0.05;
    for (let s = 0; s < steps; s++) {
      const g = { bias: 0, sleep: 0, gaming: 0, workout: 0 };
      for (const r of labeled) {
        const x1 = r.sleep - 7;
        const x2 = r.gaming - 1;
        const x3 = r.workout / 30;
        const p = sigmoid(w.bias + w.sleep * x1 + w.gaming * x2 + w.workout * x3);
        const err = p - (r.completed as number);
        g.bias += err;
        g.sleep += err * x1;
        g.gaming += err * x2;
        g.workout += err * x3;
      }
      const n = labeled.length;
      w.bias = round(clamp(w.bias - lr * (g.bias / n), -4, 4), 4);
      w.sleep = round(clamp(w.sleep - lr * (g.sleep / n + reg * w.sleep), -3, 3), 4);
      w.gaming = round(clamp(w.gaming - lr * (g.gaming / n + reg * w.gaming), -3, 3), 4);
      w.workout = round(clamp(w.workout - lr * (g.workout / n + reg * w.workout), -3, 3), 4);
    }
  }

  const last = rows[rows.length - 1];
  const prob =
    labeled.length >= 3 && last
      ? round(sigmoid(w.bias + w.sleep * (last.sleep - 7) + w.gaming * (last.gaming - 1) + w.workout * (last.workout / 30)), 2)
      : null;

  return { weights: w, prob, count: labeled.length };
}

export function learnQuietHours(feedback: FeedbackEvent[]): number[] {
  const byHour = new Map<number, { dismissed: number; total: number }>();
  for (const f of feedback) {
    const cur = byHour.get(f.hourOfDay) ?? { dismissed: 0, total: 0 };
    cur.total += 1;
    if (f.verdict === 'dismissed') cur.dismissed += 1;
    byHour.set(f.hourOfDay, cur);
  }
  const quiet: number[] = [];
  byHour.forEach((stats, hr) => {
    if (stats.total >= 2 && stats.dismissed / stats.total >= 0.7) {
      quiet.push(hr);
    }
  });
  return quiet.sort((a, b) => a - b);
}

export function runPredictionEngine(
  state: LifelineState,
  priorModels: ModelStateSnapshot[],
  feedback: FeedbackEvent[],
  outOfSampleEnergyMae: number | null,
  outOfSampleMoodMae: number | null,
  resolvedPredictionCount: number
): { outputs: PredictionOutputs; snapshots: ModelStateSnapshot[] } {
  const rows = buildRows(state);
  const priorEnergy = priorModels.find((m) => m.modelName === 'energy');
  const priorMood = priorModels.find((m) => m.modelName === 'mood');
  const priorHabit = priorModels.find((m) => m.modelName === 'habit_completion');

  const energyFit = fitRidge(priorEnergy?.weights ?? {}, rows, 'energy');
  const moodFit = fitRidge(priorMood?.weights ?? {}, rows, 'mood');
  const habitFit = fitLogistic(priorHabit?.weights ?? {}, rows);

  // Simple sleep forecast: exponentially weighted average of recorded sleep
  const sleeps = state.weeklyTrends
    .map((d) => d.sleepHours)
    .filter((v): v is number => v !== null);
  let predictedSleepHours: number | null = null;
  if (sleeps.length >= 2) {
    let ewma = sleeps[0];
    for (let i = 1; i < sleeps.length; i++) {
      ewma = 0.6 * sleeps[i] + 0.4 * ewma;
    }
    predictedSleepHours = round(ewma, 1);
  }

  // Missed-goal risk based strictly on recorded progress vs. active goals
  let missedGoalRisk: number | null = null;
  if (state.goals.length > 0) {
    const avgPct = state.goals.reduce((s, g) => s + g.progressPct, 0) / state.goals.length;
    missedGoalRisk = round(clamp(1 - avgPct / 100, 0, 1), 2);
  }

  const now = new Date().toISOString();
  const nextVersion = Math.max(priorEnergy?.version ?? 0, priorMood?.version ?? 0) + 1;

  const snapshots: ModelStateSnapshot[] = [
    {
      modelName: 'energy',
      version: nextVersion,
      weights: energyFit.weights,
      epochs: (priorEnergy?.epochs ?? 0) + (energyFit.count >= 2 ? 1 : 0),
      sampleCount: energyFit.count,
      lastTrainedAt: now,
    },
    {
      modelName: 'mood',
      version: nextVersion,
      weights: moodFit.weights,
      epochs: (priorMood?.epochs ?? 0) + (moodFit.count >= 2 ? 1 : 0),
      sampleCount: moodFit.count,
      lastTrainedAt: now,
    },
    {
      modelName: 'habit_completion',
      version: nextVersion,
      weights: habitFit.weights,
      epochs: (priorHabit?.epochs ?? 0) + (habitFit.count >= 3 ? 1 : 0),
      sampleCount: habitFit.count,
      lastTrainedAt: now,
    },
  ];

  const acceptedCount = feedback.filter((f) => f.verdict === 'helpful' || f.verdict === 'accepted').length;
  const acceptanceRatePct = feedback.length > 0 ? Math.round((acceptedCount / feedback.length) * 100) : null;

  const confidenceStage: PredictionOutputs['confidenceStage'] =
    rows.length >= 6 ? 'personalized' : rows.length >= 3 ? 'warming_up' : 'learning';

  return {
    outputs: {
      nextDayEnergy: energyFit.pred,
      nextDayMood: moodFit.pred,
      habitCompletionProb: habitFit.prob,
      missedGoalRisk,
      predictedSleepHours,
      samplesUsed: rows.length,
      modelVersion: nextVersion,
      outOfSampleEnergyMae,
      outOfSampleMoodMae,
      resolvedPredictionCount,
      confidenceStage,
      quietHours: learnQuietHours(feedback),
      acceptanceRatePct,
    },
    snapshots,
  };
}
