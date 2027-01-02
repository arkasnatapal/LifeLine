import type { LifelineState } from '@/types/lifeline';
import { todayISO } from '@/lib/utils';

export type InsightCategory = 'sleep' | 'study' | 'fitness' | 'hydration' | 'balance' | 'focus';

export interface BrainWeights {
  bias: number;
  sleep: number;
  study: number;
  workout: number;
  gaming: number;
}

export interface PersistedBrain {
  version: number;
  energyWeights: BrainWeights;
  moodWeights: BrainWeights;
  epochsTrained: number;
  lastTrainedAt: string;
  lastDataSignature: string;
  /** Learned bandit scores per category: positive = user likes it, negative = user dismisses it */
  categoryPrefs: Record<InsightCategory, number>;
  feedbackCount: number;
  dismissedIds: string[];
}

export interface CorrelationResult {
  key: 'sleep_energy' | 'sleep_mood' | 'sleep_study' | 'gaming_study' | 'workout_mood';
  label: string;
  r: number; // -1 to +1
  samples: number;
  summary: string;
}

export interface BrainInsight {
  id: string;
  category: InsightCategory;
  title: string;
  message: string;
  evidence: string;
  priority: number; // base score + learned bandit preference
  confidence: 'low' | 'medium' | 'high';
}

export interface LocalBrainReport {
  samplesUsed: number;
  epochsTrained: number;
  feedbackCount: number;
  energyMae: number | null;
  moodMae: number | null;
  accuracyPct: number | null;
  daysUntilPersonalized: number;
  predictedEnergy: number | null;
  predictedMood: number | null;
  confidenceLabel: 'learning' | 'warming_up' | 'personalized';
  burnoutRisk: number; // 0-100
  peakFocusWindow: string | null;
  weakestSubject: { name: string; code: string; logged: number; target: number; pct: number } | null;
  correlations: CorrelationResult[];
  insights: BrainInsight[];
  topInsight: BrainInsight;
  updateSignature: string;
  weights: {
    energy: BrainWeights;
    mood: BrainWeights;
  };
  categoryPrefs: Record<InsightCategory, number>;
  lastTrainedAt: string;
}

const STORAGE_KEY = 'lifeline_local_brain_v1';

const DEFAULT_WEIGHTS: BrainWeights = {
  bias: 5.2,
  sleep: 0.35,
  study: -0.05,
  workout: 0.012,
  gaming: -0.18,
};

const DEFAULT_PREFS: Record<InsightCategory, number> = {
  sleep: 0,
  study: 0,
  fitness: 0,
  hydration: 0,
  balance: 0,
  focus: 0,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round(v: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

function loadBrain(): PersistedBrain {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedBrain>;
      if (parsed.version === 1 && parsed.energyWeights && parsed.moodWeights) {
        return {
          version: 1,
          energyWeights: { ...DEFAULT_WEIGHTS, ...parsed.energyWeights },
          moodWeights: { ...DEFAULT_WEIGHTS, ...parsed.moodWeights },
          epochsTrained: Number(parsed.epochsTrained) || 0,
          lastTrainedAt: parsed.lastTrainedAt ?? new Date().toISOString(),
          lastDataSignature: parsed.lastDataSignature ?? '',
          categoryPrefs: { ...DEFAULT_PREFS, ...(parsed.categoryPrefs ?? {}) },
          feedbackCount: Number(parsed.feedbackCount) || 0,
          dismissedIds: Array.isArray(parsed.dismissedIds) ? parsed.dismissedIds.slice(-30) : [],
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    version: 1,
    energyWeights: { ...DEFAULT_WEIGHTS },
    moodWeights: { ...DEFAULT_WEIGHTS },
    epochsTrained: 0,
    lastTrainedAt: new Date().toISOString(),
    lastDataSignature: '',
    categoryPrefs: { ...DEFAULT_PREFS },
    feedbackCount: 0,
    dismissedIds: [],
  };
}

function saveBrain(brain: PersistedBrain): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(brain));
  } catch {
    // ignore quota errors
  }
}

export function resetLocalBrain(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Records user feedback so the contextual bandit learns what advice actually helps. */
export function recordInsightFeedback(
  insightId: string,
  category: InsightCategory,
  verdict: 'helpful' | 'dismissed'
): PersistedBrain {
  const brain = loadBrain();
  const delta = verdict === 'helpful' ? 1.2 : -1.0;
  brain.categoryPrefs[category] = round(clamp((brain.categoryPrefs[category] ?? 0) + delta, -6, 6), 2);
  brain.feedbackCount += 1;
  if (verdict === 'dismissed' && !brain.dismissedIds.includes(insightId)) {
    brain.dismissedIds = [...brain.dismissedIds.slice(-29), insightId];
  }
  brain.lastTrainedAt = new Date().toISOString();
  saveBrain(brain);
  return brain;
}

interface TrainingRow {
  sleep: number;   // hours (normalized later)
  study: number;   // hours
  workout: number; // minutes
  gaming: number;  // hours
  energy?: number; // 1-10
  mood?: number;   // 1-10
}

function buildTrainingDataset(state: LifelineState): TrainingRow[] {
  const rows: TrainingRow[] = [];

  for (const pt of state.weeklyTrends) {
    if (pt.sleepHours === null && pt.studyHours === null && pt.energy === null && pt.mood === null) continue;
    rows.push({
      sleep: pt.sleepHours ?? 7,
      study: pt.studyHours ?? 2,
      workout: pt.workoutMin ?? 0,
      gaming: pt.gamingHours ?? 0,
      energy: pt.energy ?? undefined,
      mood: pt.mood ?? undefined,
    });
  }

  // Also include today's live check-in & logs as the newest training example
  const today = todayISO();
  const latestSleep = state.sleepLogs[0];
  const latestCheckIn = state.checkIns[state.checkIns.length - 1];
  const todayStudyMin = state.activities
    .filter((a) => (a.date === today || a.date === state.activities[0]?.date) && (a.category === 'academics' || a.category === 'deep_work') && a.status === 'completed')
    .reduce((sum, a) => sum + a.durationMin, 0);
  const todayGamingMin = state.activities
    .filter((a) => (a.date === today || a.date === state.activities[0]?.date) && a.category === 'gaming' && a.status === 'completed')
    .reduce((sum, a) => sum + a.durationMin, 0);
  const todayWorkoutMin = state.workouts
    .filter((w) => w.date === today)
    .reduce((sum, w) => sum + w.durationMin, 0);

  if (latestCheckIn) {
    rows.push({
      sleep: latestSleep ? latestSleep.durationMin / 60 : 7,
      study: todayStudyMin / 60,
      workout: todayWorkoutMin,
      gaming: todayGamingMin / 60,
      energy: latestCheckIn.energy,
      mood: latestCheckIn.mood,
    });
  }

  return rows;
}

function predictScore(w: BrainWeights, r: Pick<TrainingRow, 'sleep' | 'study' | 'workout' | 'gaming'>): number {
  const raw = w.bias + w.sleep * (r.sleep - 7) + w.study * (r.study - 3) + w.workout * (r.workout / 30) + w.gaming * (r.gaming - 1);
  return clamp(raw, 1, 10);
}

/**
 * Tiny on-device Ridge Regression trained via gradient descent.
 * Updates weights safely with L2 regularization so small datasets don't overfit.
 */
function trainWeights(
  initial: BrainWeights,
  rows: TrainingRow[],
  targetKey: 'energy' | 'mood',
  steps = 40
): { weights: BrainWeights; mae: number | null; count: number } {
  const labeled = rows.filter((r) => typeof r[targetKey] === 'number');
  if (labeled.length < 2) {
    return { weights: initial, mae: null, count: labeled.length };
  }

  const w = { ...initial };
  const lr = 0.03;
  const reg = 0.04; // L2 penalty keeps weights gentle on tiny personal datasets

  for (let s = 0; s < steps; s++) {
    let gBias = 0;
    let gSleep = 0;
    let gStudy = 0;
    let gWorkout = 0;
    let gGaming = 0;

    for (const r of labeled) {
      const y = r[targetKey] as number;
      const xSleep = r.sleep - 7;
      const xStudy = r.study - 3;
      const xWorkout = r.workout / 30;
      const xGaming = r.gaming - 1;
      const pred = w.bias + w.sleep * xSleep + w.study * xStudy + w.workout * xWorkout + w.gaming * xGaming;
      const err = pred - y;

      gBias += err;
      gSleep += err * xSleep;
      gStudy += err * xStudy;
      gWorkout += err * xWorkout;
      gGaming += err * xGaming;
    }

    const n = labeled.length;
    w.bias -= lr * (gBias / n);
    w.sleep -= lr * (gSleep / n + reg * w.sleep);
    w.study -= lr * (gStudy / n + reg * w.study);
    w.workout -= lr * (gWorkout / n + reg * w.workout);
    w.gaming -= lr * (gGaming / n + reg * w.gaming);
  }

  // Clamp weights to realistic bounds
  w.bias = round(clamp(w.bias, 1, 10), 3);
  w.sleep = round(clamp(w.sleep, -1.5, 2.5), 3);
  w.study = round(clamp(w.study, -1.2, 1.2), 3);
  w.workout = round(clamp(w.workout, -1.0, 2.0), 3);
  w.gaming = round(clamp(w.gaming, -1.5, 1.0), 3);

  const mae =
    labeled.reduce((acc, r) => acc + Math.abs(predictScore(w, r) - (r[targetKey] as number)), 0) /
    labeled.length;

  return { weights: w, mae: round(mae, 2), count: labeled.length };
}

function pearson(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  if (n < 3) return null;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  if (den === 0) return null;
  return round(num / den, 2);
}

function computeCorrelations(rows: TrainingRow[]): CorrelationResult[] {
  const pairs: Array<{
    key: CorrelationResult['key'];
    label: string;
    a: keyof TrainingRow;
    b: keyof TrainingRow;
    pos: string;
    neg: string;
  }> = [
    { key: 'sleep_energy', label: 'Sleep and Energy', a: 'sleep', b: 'energy', pos: 'More sleep tends to raise your energy.', neg: 'Sleep and energy moved in opposite directions recently.' },
    { key: 'sleep_mood', label: 'Sleep and Mood', a: 'sleep', b: 'mood', pos: 'Better nights strongly match brighter moods.', neg: 'Mood dipped even on longer sleep nights.' },
    { key: 'sleep_study', label: 'Sleep and Study', a: 'sleep', b: 'study', pos: 'Longer sleep supports more study hours.', neg: 'Late study sessions may be cutting into your sleep.' },
    { key: 'gaming_study', label: 'Gaming and Study', a: 'gaming', b: 'study', pos: 'Gaming and study both rose together.', neg: 'More gaming usually means fewer study hours.' },
    { key: 'workout_mood', label: 'Workout and Mood', a: 'workout', b: 'mood', pos: 'Training days line up with better moods.', neg: 'Heavy workout days coincided with lower mood.' },
  ];

  const out: CorrelationResult[] = [];
  for (const p of pairs) {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const r of rows) {
      const av = r[p.a];
      const bv = r[p.b];
      if (typeof av === 'number' && typeof bv === 'number') {
        xs.push(av);
        ys.push(bv);
      }
    }
    const r = pearson(xs, ys);
    if (r === null) continue;
    out.push({
      key: p.key,
      label: p.label,
      r,
      samples: xs.length,
      summary: Math.abs(r) < 0.2 ? 'No strong link yet — keep logging to sharpen this.' : r > 0 ? p.pos : p.neg,
    });
  }
  return out.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
}

function findPeakFocusWindow(state: LifelineState): string | null {
  const bucket = new Map<number, number>();
  for (const act of state.activities) {
    if ((act.category === 'academics' || act.category === 'deep_work') && act.status === 'completed') {
      const hour = Number(act.startTime.split(':')[0]);
      if (!Number.isNaN(hour)) {
        bucket.set(hour, (bucket.get(hour) ?? 0) + act.durationMin);
      }
    }
  }
  if (bucket.size === 0) return null;
  let bestHour = 9;
  let bestMin = -1;
  bucket.forEach((mins, hr) => {
    if (mins > bestMin) {
      bestMin = mins;
      bestHour = hr;
    }
  });
  const endHour = (bestHour + 2) % 24;
  const fmt = (h: number) => `${String(h).padStart(2, '0')}:00`;
  return `${fmt(bestHour)}–${fmt(endHour)}`;
}

/**
 * Main entry point: runs entirely on-device, incrementally trains weights when data changes,
 * computes personal correlations, and returns ranked self-learning insights.
 */
export function runLocalBrain(state: LifelineState): LocalBrainReport {
  const rows = buildTrainingDataset(state);
  const brain = loadBrain();

  const signature = `${rows.length}:${state.activities.length}:${state.sleepLogs.length}:${state.checkIns.length}:${state.hydrationMl}:${state.workouts.length}:${state.meals.length}`;

  const energyFit = trainWeights(brain.energyWeights, rows, 'energy', signature !== brain.lastDataSignature ? 45 : 8);
  const moodFit = trainWeights(brain.moodWeights, rows, 'mood', signature !== brain.lastDataSignature ? 45 : 8);

  if (signature !== brain.lastDataSignature) {
    brain.energyWeights = energyFit.weights;
    brain.moodWeights = moodFit.weights;
    brain.epochsTrained += 1;
    brain.lastDataSignature = signature;
    brain.lastTrainedAt = new Date().toISOString();
    saveBrain(brain);
  }

  const latestRow = rows[rows.length - 1] ?? { sleep: 7, study: 2, workout: 0, gaming: 0 };
  const predictedEnergy = energyFit.count >= 2 ? round(predictScore(energyFit.weights, latestRow), 1) : null;
  const predictedMood = moodFit.count >= 2 ? round(predictScore(moodFit.weights, latestRow), 1) : null;

  const correlations = computeCorrelations(rows);
  const peakFocusWindow = findPeakFocusWindow(state);

  // Weakest subject vs weekly target
  let weakestSubject: LocalBrainReport['weakestSubject'] = null;
  if (state.subjects.length > 0) {
    const sorted = [...state.subjects].sort(
      (a, b) => a.loggedHoursThisWeek / a.targetHoursPerWeek - b.loggedHoursThisWeek / b.targetHoursPerWeek
    );
    const s = sorted[0];
    weakestSubject = {
      name: s.name,
      code: s.code,
      logged: s.loggedHoursThisWeek,
      target: s.targetHoursPerWeek,
      pct: Math.round((s.loggedHoursThisWeek / s.targetHoursPerWeek) * 100),
    };
  }

  // Burnout / fatigue risk score (0-100) from real signals only
  const sleepDays = state.weeklyTrends.filter((d) => d.sleepHours !== null).map((d) => d.sleepHours as number);
  const avgSleep = sleepDays.length > 0 ? sleepDays.reduce((a, b) => a + b, 0) / sleepDays.length : 7.5;
  const latestEnergy = state.checkIns[state.checkIns.length - 1]?.energy ?? 7;
  const missedCount = state.activities.filter((a) => a.status === 'missed').length;
  const risk =
    (avgSleep < 7 ? (7 - avgSleep) * 28 : 0) +
    (latestEnergy < 6 ? (6 - latestEnergy) * 12 : 0) +
    Math.min(25, missedCount * 8);
  const burnoutRisk = Math.round(clamp(risk, 0, 100));

  const confidence: BrainInsight['confidence'] =
    rows.length >= 6 ? 'high' : rows.length >= 3 ? 'medium' : 'low';
  const confidenceLabel: LocalBrainReport['confidenceLabel'] =
    rows.length >= 6 ? 'personalized' : rows.length >= 3 ? 'warming_up' : 'learning';

  // Generate candidate proactive insights
  const candidates: BrainInsight[] = [];

  if (sleepDays.length > 0 && avgSleep < 7) {
    candidates.push({
      id: `sleep-avg-${Math.round(avgSleep * 10)}`,
      category: 'sleep',
      title: 'Sleep debt building up',
      message: `Your recent sleep averages ${avgSleep.toFixed(1)}h across ${sleepDays.length} recorded nights. An extra 30–45 minutes tonight can lift tomorrow's focus and energy.`,
      evidence: `Avg ${avgSleep.toFixed(1)}h · Burnout risk ${burnoutRisk}%`,
      priority: 8 + (brain.categoryPrefs.sleep ?? 0),
      confidence,
    });
  }

  if (weakestSubject && weakestSubject.pct < 85) {
    candidates.push({
      id: `study-weak-${weakestSubject.code}`,
      category: 'study',
      title: `${weakestSubject.name} needs a touch`,
      message: `${weakestSubject.name} (${weakestSubject.code}) is at ${weakestSubject.pct}% of its weekly goal (${weakestSubject.logged}h / ${weakestSubject.target}h). A single 45-min block closes the gap.`,
      evidence: `${weakestSubject.logged}h logged of ${weakestSubject.target}h`,
      priority: 7.4 + (brain.categoryPrefs.study ?? 0),
      confidence,
    });
  }

  if (peakFocusWindow) {
    candidates.push({
      id: `focus-peak-${peakFocusWindow}`,
      category: 'focus',
      title: 'Your strongest focus window',
      message: `Based on completed deep work and study blocks, your brain performs best around ${peakFocusWindow}. Protect that slot for your hardest task.`,
      evidence: `Learned from ${state.activities.filter((a) => a.status === 'completed').length} completed blocks`,
      priority: 6.8 + (brain.categoryPrefs.focus ?? 0),
      confidence,
    });
  }

  const waterTarget = state.preferences.dailyWaterTargetMl || 2500;
  const waterPct = Math.round((state.hydrationMl / waterTarget) * 100);
  if (waterPct < 60) {
    candidates.push({
      id: `water-low-${Math.floor(waterPct / 10)}`,
      category: 'hydration',
      title: 'Hydration is trailing',
      message: `You're at ${state.hydrationMl} ml (${waterPct}% of your ${waterTarget} ml target). A quick glass of water right now helps steady alertness.`,
      evidence: `${waterTarget - state.hydrationMl} ml remaining`,
      priority: 6.2 + (brain.categoryPrefs.hydration ?? 0),
      confidence: 'high',
    });
  }

  const topCorr = correlations[0];
  if (topCorr && Math.abs(topCorr.r) >= 0.35) {
    const cat: InsightCategory = topCorr.key.includes('gaming')
      ? 'balance'
      : topCorr.key.includes('workout')
        ? 'fitness'
        : 'sleep';
    candidates.push({
      id: `corr-${topCorr.key}`,
      category: cat,
      title: `Pattern spotted: ${topCorr.label}`,
      message: topCorr.summary,
      evidence: `Correlation r = ${topCorr.r > 0 ? '+' : ''}${topCorr.r} (${topCorr.samples} days)`,
      priority: 7.2 + Math.abs(topCorr.r) + (brain.categoryPrefs[cat] ?? 0),
      confidence,
    });
  }

  // Always have at least one steady fallback insight
  if (candidates.length === 0) {
    candidates.push({
      id: 'steady-sync',
      category: 'focus',
      title: 'Everything looks steady',
      message: 'Keep logging your day — every check-in, meal, and study block trains your on-device model to spot sharper personal trends.',
      evidence: `${rows.length} days analyzed locally`,
      priority: 5 + (brain.categoryPrefs.focus ?? 0),
      confidence,
    });
  }

  // Rank by learned priority (and push dismissed ones down instead of erasing all)
  const ranked = [...candidates].sort((a, b) => {
    const aDim = brain.dismissedIds.includes(a.id) ? -4 : 0;
    const bDim = brain.dismissedIds.includes(b.id) ? -4 : 0;
    return b.priority + bDim - (a.priority + aDim);
  });

  const avgMae =
    energyFit.mae !== null && moodFit.mae !== null
      ? (energyFit.mae + moodFit.mae) / 2
      : energyFit.mae ?? moodFit.mae;
  const accuracyPct = avgMae !== null ? Math.round(clamp(100 - avgMae * 10, 0, 99)) : null;
  const daysUntilPersonalized = Math.max(0, 6 - rows.length);
  const topInsight = ranked[0];
  const updateSignature = `${topInsight.id}|${Math.round(burnoutRisk / 10)}|${rows.length}`;

  return {
    samplesUsed: rows.length,
    epochsTrained: brain.epochsTrained,
    feedbackCount: brain.feedbackCount,
    energyMae: energyFit.mae,
    moodMae: moodFit.mae,
    accuracyPct,
    daysUntilPersonalized,
    predictedEnergy,
    predictedMood,
    confidenceLabel,
    burnoutRisk,
    peakFocusWindow,
    weakestSubject,
    correlations,
    insights: ranked,
    topInsight,
    updateSignature,
    weights: {
      energy: energyFit.weights,
      mood: moodFit.weights,
    },
    categoryPrefs: brain.categoryPrefs,
    lastTrainedAt: brain.lastTrainedAt,
  };
}
