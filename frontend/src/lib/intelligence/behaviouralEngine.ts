import type { LifelineState } from '@/types/lifeline';
import type { BehaviouralProfile } from '@/lib/intelligence/types';

function mean(vals: number[]): number | null {
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function stdDev(vals: number[]): number | null {
  const m = mean(vals);
  if (m === null || vals.length < 2) return null;
  const variance = vals.reduce((acc, v) => acc + (v - m) ** 2, 0) / (vals.length - 1);
  return Math.sqrt(variance);
}

function round(v: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

/**
 * Computes behavioural patterns from actual recorded logs without generic guesses.
 */
export function runBehaviouralEngine(state: LifelineState): BehaviouralProfile {
  const hourBuckets = new Map<number, number>();
  let completedCount = 0;
  let missedOrPaused = 0;

  for (const act of state.activities) {
    if (act.status === 'completed') {
      completedCount += 1;
      if (act.category === 'academics' || act.category === 'deep_work') {
        const hr = Number(act.startTime.split(':')[0]);
        if (!Number.isNaN(hr) && hr >= 0 && hr <= 23) {
          hourBuckets.set(hr, (hourBuckets.get(hr) ?? 0) + act.durationMin);
        }
      }
    } else if (act.status === 'missed' || act.status === 'paused') {
      missedOrPaused += 1;
    }
  }

  // Fallback to all completed activities if no academics/deep_work blocks are completed yet
  if (hourBuckets.size === 0) {
    for (const act of state.activities) {
      if (act.status === 'completed') {
        const hr = Number(act.startTime.split(':')[0]);
        if (!Number.isNaN(hr) && hr >= 0 && hr <= 23) {
          hourBuckets.set(hr, (hourBuckets.get(hr) ?? 0) + act.durationMin);
        }
      }
    }
  }

  const productiveHours = Array.from(hourBuckets.entries())
    .map(([hour, minutes]) => ({ hour, minutes }))
    .sort((a, b) => b.minutes - a.minutes);

  let peakWindow: string | null = null;
  if (productiveHours.length > 0) {
    const h = productiveHours[0].hour;
    peakWindow = `${String(h).padStart(2, '0')}:00–${String((h + 2) % 24).padStart(2, '0')}:00`;
  }

  const sleepHours = [
    ...state.sleepLogs.map((s) => s.durationMin / 60),
    ...state.weeklyTrends.filter((d) => d.sleepHours !== null).map((d) => d.sleepHours as number),
  ];
  const sleepMean = mean(sleepHours);
  const sleepStd = stdDev(sleepHours);

  const totalEval = completedCount + missedOrPaused;
  const activityConsistencyPct = totalEval > 0 ? Math.round((completedCount / totalEval) * 100) : 0;
  const postponedRatePct = totalEval > 0 ? Math.round((missedOrPaused / totalEval) * 100) : 0;

  // Compare first half vs second half of recorded study/energy trend to spot drift
  const studySeries = state.weeklyTrends
    .map((d) => d.studyHours)
    .filter((v): v is number => v !== null);
  let habitDrift: BehaviouralProfile['habitDrift'] = 'insufficient_data';
  if (studySeries.length >= 4) {
    const mid = Math.floor(studySeries.length / 2);
    const early = mean(studySeries.slice(0, mid)) ?? 0;
    const recent = mean(studySeries.slice(mid)) ?? 0;
    if (recent - early >= 0.6) habitDrift = 'improving';
    else if (early - recent >= 0.6) habitDrift = 'declining';
    else habitDrift = 'steady';
  }

  const observations: string[] = [];
  if (peakWindow) {
    observations.push(`Strongest recorded deep-work/study window clusters around ${peakWindow}.`);
  }
  if (sleepMean !== null && sleepStd !== null) {
    observations.push(
      sleepStd > 1.2
        ? `Sleep duration swings noticeably (±${round(sleepStd, 1)}h around ${round(sleepMean, 1)}h).`
        : `Sleep schedule is relatively steady (±${round(sleepStd, 1)}h around ${round(sleepMean, 1)}h).`
    );
  }
  if (postponedRatePct >= 25 && totalEval >= 3) {
    observations.push(`${postponedRatePct}% of logged blocks were paused or missed — lighter block sizing may help.`);
  }
  if (habitDrift === 'improving') {
    observations.push('Study consistency trended upward in recent recorded days.');
  } else if (habitDrift === 'declining') {
    observations.push('Study consistency dipped compared to earlier recorded days.');
  }

  return {
    productiveHours,
    peakWindow,
    sleepMeanHours: sleepMean !== null ? round(sleepMean, 2) : null,
    sleepConsistencyStdHours: sleepStd !== null ? round(sleepStd, 2) : null,
    activityConsistencyPct,
    postponedRatePct,
    habitDrift,
    observations,
  };
}
