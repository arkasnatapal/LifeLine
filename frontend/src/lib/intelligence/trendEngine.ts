import type { LifelineState, WeeklyMetricPoint } from '@/types/lifeline';
import type { CorrelationFinding, TrendWindowSummary } from '@/lib/intelligence/types';

function avgOrNull(vals: Array<number | null | undefined>): number | null {
  const valid = vals.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (!valid.length) return null;
  return Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 100) / 100;
}

function pearson(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  if (n < 3) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const den = Math.sqrt(dx2 * dy2);
  if (den === 0) return null;
  return Math.round((num / den) * 100) / 100;
}

function buildWindow(points: WeeklyMetricPoint[], windowDays: 7 | 30 | 90, baseline: TrendWindowSummary | null): TrendWindowSummary {
  const slice = points.slice(-windowDays);
  const avgSleepHours = avgOrNull(slice.map((p) => p.sleepHours));
  const avgStudyHours = avgOrNull(slice.map((p) => p.studyHours));
  const avgMood = avgOrNull(slice.map((p) => p.mood));
  const avgEnergy = avgOrNull(slice.map((p) => p.energy));
  const avgWorkoutMin = avgOrNull(slice.map((p) => p.workoutMin));

  const recordedDays = slice.filter(
    (p) => p.sleepHours !== null || p.studyHours !== null || p.mood !== null || p.energy !== null
  ).length;

  return {
    windowDays,
    recordedDays,
    avgSleepHours,
    avgStudyHours,
    avgMood,
    avgEnergy,
    avgWorkoutMin,
    deltaFromBaseline: {
      sleepHours:
        baseline && avgSleepHours !== null && baseline.avgSleepHours !== null
          ? Math.round((avgSleepHours - baseline.avgSleepHours) * 100) / 100
          : null,
      studyHours:
        baseline && avgStudyHours !== null && baseline.avgStudyHours !== null
          ? Math.round((avgStudyHours - baseline.avgStudyHours) * 100) / 100
          : null,
      energy:
        baseline && avgEnergy !== null && baseline.avgEnergy !== null
          ? Math.round((avgEnergy - baseline.avgEnergy) * 100) / 100
          : null,
    },
  };
}

/**
 * Calculates 7/30/90-day trend windows and same-day + lagged correlations.
 * Never treats missing (NULL) logs as zero and explicitly labels correlations as non-causal.
 */
export function runTrendEngine(state: LifelineState): {
  trends: TrendWindowSummary[];
  correlations: CorrelationFinding[];
} {
  const pts = state.weeklyTrends;
  const w90 = buildWindow(pts, 90, null);
  const w30 = buildWindow(pts, 30, w90);
  const w7 = buildWindow(pts, 7, w90);

  const nonCausalNote = 'Statistical correlation only — does not prove causation.';

  const specs: Array<{
    key: string;
    label: string;
    lagDays: 0 | 1;
    a: keyof WeeklyMetricPoint;
    b: keyof WeeklyMetricPoint;
    pos: string;
    neg: string;
  }> = [
    { key: 'sleep_energy', label: 'Sleep and Energy', lagDays: 0, a: 'sleepHours', b: 'energy', pos: 'Longer sleep aligns with higher recorded energy.', neg: 'Sleep and energy moved in opposite directions recently.' },
    { key: 'sleep_next_energy', label: 'Prior Sleep and Next-Day Energy', lagDays: 1, a: 'sleepHours', b: 'energy', pos: 'Longer sleep tends to be followed by higher next-day energy.', neg: 'Higher sleep preceded slightly lower next-day energy in this sample.' },
    { key: 'sleep_mood', label: 'Sleep and Mood', lagDays: 0, a: 'sleepHours', b: 'mood', pos: 'Better nights align with brighter logged mood.', neg: 'Mood dipped even on longer sleep nights.' },
    { key: 'gaming_study', label: 'Gaming and Study', lagDays: 0, a: 'gamingHours', b: 'studyHours', pos: 'Gaming and study both rose together.', neg: 'Higher gaming hours align with fewer study hours.' },
    { key: 'workout_mood', label: 'Workout and Mood', lagDays: 0, a: 'workoutMin', b: 'mood', pos: 'Training days align with stronger mood ratings.', neg: 'Heavier workout days coincided with lower mood.' },
  ];

  const correlations: CorrelationFinding[] = [];
  for (const s of specs) {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < pts.length - s.lagDays; i++) {
      const av = pts[i][s.a];
      const bv = pts[i + s.lagDays][s.b];
      if (typeof av === 'number' && typeof bv === 'number') {
        xs.push(av);
        ys.push(bv);
      }
    }
    const r = pearson(xs, ys);
    if (r === null) continue;
    correlations.push({
      key: s.key,
      label: s.label,
      r,
      samples: xs.length,
      lagDays: s.lagDays,
      summary: Math.abs(r) < 0.2 ? 'No strong pattern observed yet.' : r > 0 ? s.pos : s.neg,
      isNonCausalNote: nonCausalNote,
    });
  }

  correlations.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
  return { trends: [w7, w30, w90], correlations };
}
