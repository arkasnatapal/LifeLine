import type { LifelineState } from '@/types/lifeline';
import type { PersonalAnomaly } from '@/lib/intelligence/types';

function stats(vals: number[]): { mean: number; std: number } | null {
  if (vals.length < 4) return null;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const variance = vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (vals.length - 1);
  const std = Math.sqrt(variance);
  if (std < 0.05) return null;
  return { mean, std };
}

function round(v: number, d = 2): number {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

/**
 * Detects unusual shifts compared against the user's OWN personal baseline (z-score).
 * Strictly non-medical and never invents generic thresholds when history is too short.
 */
export function runAnomalyEngine(state: LifelineState): PersonalAnomaly[] {
  const anomalies: PersonalAnomaly[] = [];
  const pts = state.weeklyTrends;

  const checks: Array<{
    domain: PersonalAnomaly['domain'];
    key: 'sleepHours' | 'mood' | 'energy' | 'studyHours';
    unit: string;
    label: string;
    lowNote: string;
    highNote: string;
  }> = [
    {
      domain: 'sleep',
      key: 'sleepHours',
      unit: 'h',
      label: 'Sleep duration shift',
      lowNote: 'Significantly shorter than your recent baseline.',
      highNote: 'Longer than your recent baseline — possible recovery catch-up.',
    },
    {
      domain: 'energy',
      key: 'energy',
      unit: '/10',
      label: 'Energy deviation',
      lowNote: 'Noticeably below your usual recorded energy.',
      highNote: 'Noticeably above your usual recorded energy.',
    },
    {
      domain: 'mood',
      key: 'mood',
      unit: '/10',
      label: 'Mood deviation',
      lowNote: 'Lower than your typical baseline. Consider a gentler day.',
      highNote: 'Higher than your typical baseline.',
    },
    {
      domain: 'study',
      key: 'studyHours',
      unit: 'h',
      label: 'Study load shift',
      lowNote: 'Much lower than your usual study pace.',
      highNote: 'Much higher than your usual study pace — watch recovery.',
    },
  ];

  for (const c of checks) {
    const series = pts
      .map((p) => p[c.key])
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    if (series.length < 4) continue;
    const baselineSeries = series.slice(0, -1);
    const observed = series[series.length - 1];
    const st = stats(baselineSeries);
    if (!st) continue;
    const z = (observed - st.mean) / st.std;
    if (Math.abs(z) >= 1.5) {
      anomalies.push({
        id: `anom-${c.domain}-${Math.round(observed * 10)}`,
        domain: c.domain,
        severity: Math.abs(z) >= 2.2 ? 'attention' : 'notice',
        title: c.label,
        detail: `${z < 0 ? c.lowNote : c.highNote} Latest: ${round(observed, 1)}${c.unit} vs baseline ${round(st.mean, 1)}${c.unit}.`,
        zScore: round(z, 2),
        baselineMean: round(st.mean, 2),
        observedValue: round(observed, 2),
      });
    }
  }

  return anomalies.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));
}
