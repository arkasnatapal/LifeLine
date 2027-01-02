import type { LifelineState } from '@/types/lifeline';
import type { FeedbackEvent, IntelligenceReport, PredictionRecord } from '@/lib/intelligence/types';
import { intelligenceIdb } from '@/lib/intelligence/idb';
import { runBehaviouralEngine } from '@/lib/intelligence/behaviouralEngine';
import { runTrendEngine } from '@/lib/intelligence/trendEngine';
import { runPredictionEngine } from '@/lib/intelligence/predictionEngine';
import { runAnomalyEngine } from '@/lib/intelligence/anomalyEngine';
import { todayISO } from '@/lib/utils';

function avgAbsError(records: PredictionRecord[]): number | null {
  const valid = records.filter((r) => typeof r.absError === 'number');
  if (!valid.length) return null;
  const mean = valid.reduce((a, b) => a + (b.absError as number), 0) / valid.length;
  return Math.round(mean * 100) / 100;
}

/**
 * Full hybrid local intelligence pipeline (Level 1 — runs entirely offline in the browser).
 * - Resolves past predictions against real recorded check-ins for honest out-of-sample MAE.
 * - Trains incremental online models and persists updated parameter snapshots to IndexedDB.
 */
export async function runIntelligencePipeline(state: LifelineState): Promise<IntelligenceReport> {
  const [priorModels, existingPredictions, feedback] = await Promise.all([
    intelligenceIdb.getAllModelStates(),
    intelligenceIdb.getAllPredictions(),
    intelligenceIdb.getAllFeedback(),
  ]);

  // 1. Resolve open predictions when today's real check-in exists (honest out-of-sample scoring)
  const today = todayISO();
  const latestCheckIn = state.checkIns[state.checkIns.length - 1];
  const resolvedList: PredictionRecord[] = [];

  for (const p of existingPredictions) {
    if (p.actual === null && p.targetDate === today && latestCheckIn) {
      const actual =
        p.modelName === 'energy'
          ? latestCheckIn.energy
          : p.modelName === 'mood'
            ? latestCheckIn.mood
            : null;
      if (actual !== null) {
        const updated: PredictionRecord = {
          ...p,
          actual,
          absError: Math.round(Math.abs(p.predicted - actual) * 100) / 100,
          resolvedAt: new Date().toISOString(),
        };
        await intelligenceIdb.putPrediction(updated);
        resolvedList.push(updated);
        continue;
      }
    }
    resolvedList.push(p);
  }

  const energyMae = avgAbsError(resolvedList.filter((p) => p.modelName === 'energy'));
  const moodMae = avgAbsError(resolvedList.filter((p) => p.modelName === 'mood'));
  const resolvedCount = resolvedList.filter((p) => p.actual !== null).length;

  // 2. Run modular analytical & online ML engines
  const behavioural = runBehaviouralEngine(state);
  const { trends, correlations } = runTrendEngine(state);
  const anomalies = runAnomalyEngine(state);
  const { outputs, snapshots } = runPredictionEngine(
    state,
    priorModels,
    feedback,
    energyMae,
    moodMae,
    resolvedCount
  );

  // 3. Persist updated model parameters & log tomorrow's prediction once per day
  await Promise.all(snapshots.map((s) => intelligenceIdb.putModelState(s)));

  const hasTodayEnergyPred = resolvedList.some((p) => p.modelName === 'energy' && p.targetDate === today);
  if (!hasTodayEnergyPred && outputs.nextDayEnergy !== null) {
    await intelligenceIdb.putPrediction({
      id: `pred_energy_${today}`,
      modelName: 'energy',
      modelVersion: outputs.modelVersion,
      targetDate: today,
      predicted: outputs.nextDayEnergy,
      actual: null,
      absError: null,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    });
  }

  const hasTodayMoodPred = resolvedList.some((p) => p.modelName === 'mood' && p.targetDate === today);
  if (!hasTodayMoodPred && outputs.nextDayMood !== null) {
    await intelligenceIdb.putPrediction({
      id: `pred_mood_${today}`,
      modelName: 'mood',
      modelVersion: outputs.modelVersion,
      targetDate: today,
      predicted: outputs.nextDayMood,
      actual: null,
      absError: null,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    behavioural,
    trends,
    correlations,
    anomalies,
    predictions: outputs,
    modelSnapshots: snapshots,
  };
}

export async function recordFeedbackEvent(
  insightId: string,
  category: string,
  verdict: FeedbackEvent['verdict']
): Promise<void> {
  await intelligenceIdb.putFeedback({
    id: `fb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    insightId,
    category,
    verdict,
    hourOfDay: new Date().getHours(),
    createdAt: new Date().toISOString(),
  });
}

export { intelligenceIdb } from '@/lib/intelligence/idb';
export { detectDeviceCapabilities } from '@/lib/intelligence/capabilities';
export {
  deduplicateMemories,
  retrieveRelevantMemories,
  seedInitialMemoriesIfEmpty,
  upsertMemory,
} from '@/lib/intelligence/memoryEngine';
export * from '@/lib/intelligence/types';
