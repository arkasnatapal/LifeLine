import { describe, expect, it } from 'vitest';
import { INITIAL_DEMO_STATE, INITIAL_EMPTY_STATE } from '@/data/seedData';
import { computeDailyPulse, buildLocalAiReply } from '@/lib/analytics';
import { runBehaviouralEngine } from '@/lib/intelligence/behaviouralEngine';
import { runTrendEngine } from '@/lib/intelligence/trendEngine';
import { learnQuietHours, runPredictionEngine } from '@/lib/intelligence/predictionEngine';
import { runAnomalyEngine } from '@/lib/intelligence/anomalyEngine';
import { deduplicateMemories, retrieveRelevantMemories } from '@/lib/intelligence/memoryEngine';
import type { PersistentMemory } from '@/lib/intelligence/types';

describe('LIFELINE Local Intelligence Engine', () => {
  it('detects peak focus window and consistency from recorded activities', () => {
    const profile = runBehaviouralEngine(INITIAL_DEMO_STATE);
    expect(profile.activityConsistencyPct).toBeGreaterThanOrEqual(0);
    expect(profile.activityConsistencyPct).toBeLessThanOrEqual(100);
    expect(profile.productiveHours.length).toBeGreaterThan(0);
    expect(profile.peakWindow).toMatch(/^\d{2}:00–\d{2}:00$/);
  });

  it('computes 7/30/90-day trend windows and non-causal correlations', () => {
    const { trends, correlations } = runTrendEngine(INITIAL_DEMO_STATE);
    expect(trends.map((t) => t.windowDays)).toEqual([7, 30, 90]);
    for (const c of correlations) {
      expect(c.r).toBeGreaterThanOrEqual(-1);
      expect(c.r).toBeLessThanOrEqual(1);
      expect(c.isNonCausalNote.toLowerCase()).toContain('causation');
    }
  });

  it('updates online ML weights and handles cold-start users safely', () => {
    const emptyState = {
      ...INITIAL_DEMO_STATE,
      weeklyTrends: [],
      goals: [],
    };
    const cold = runPredictionEngine(emptyState, [], [], null, null, 0);
    expect(cold.outputs.confidenceStage).toBe('learning');
    expect(cold.outputs.nextDayEnergy).toBeNull();

    const trained = runPredictionEngine(INITIAL_DEMO_STATE, [], [], 0.8, 0.9, 4);
    expect(trained.snapshots.length).toBe(3);
    expect(trained.outputs.samplesUsed).toBeGreaterThan(0);
    expect(trained.outputs.outOfSampleEnergyMae).toBe(0.8);
  });

  it('learns quiet hours when user repeatedly dismisses nudges at an hour', () => {
    const now = new Date().toISOString();
    const quiet = learnQuietHours([
      { id: '1', insightId: 'a', category: 'study', verdict: 'dismissed', hourOfDay: 22, createdAt: now },
      { id: '2', insightId: 'b', category: 'sleep', verdict: 'dismissed', hourOfDay: 22, createdAt: now },
      { id: '3', insightId: 'c', category: 'focus', verdict: 'helpful', hourOfDay: 9, createdAt: now },
    ]);
    expect(quiet).toContain(22);
    expect(quiet).not.toContain(9);
  });

  it('detects anomalies against personal baseline', () => {
    const state = {
      ...INITIAL_DEMO_STATE,
      weeklyTrends: [
        { day: 'D1', sleepHours: 7.5, studyHours: 3, mood: 7, energy: 7, workoutMin: 40, gamingHours: 1, calories: 2200 },
        { day: 'D2', sleepHours: 7.6, studyHours: 3, mood: 7, energy: 7, workoutMin: 40, gamingHours: 1, calories: 2200 },
        { day: 'D3', sleepHours: 7.4, studyHours: 3, mood: 7, energy: 7, workoutMin: 40, gamingHours: 1, calories: 2200 },
        { day: 'D4', sleepHours: 7.5, studyHours: 3, mood: 7, energy: 7, workoutMin: 40, gamingHours: 1, calories: 2200 },
        { day: 'D5', sleepHours: 3.5, studyHours: 3, mood: 7, energy: 7, workoutMin: 40, gamingHours: 1, calories: 2200 },
      ],
    };
    const anomalies = runAnomalyEngine(state);
    expect(anomalies.some((a) => a.domain === 'sleep')).toBe(true);
  });

  it('retrieves relevant memories respecting consent and deduplicates entries', () => {
    const now = new Date().toISOString();
    const memories: PersistentMemory[] = [
      {
        id: 'm1',
        category: 'goal',
        content: 'Prepare Verilog FSM notes for digital exam',
        tags: ['academics', 'verilog'],
        source: 'user_explicit',
        status: 'confirmed',
        confidence: 1,
        consentScope: 'academics',
        createdAt: now,
        updatedAt: now,
        lastAccessedAt: now,
        accessCount: 0,
      },
      {
        id: 'm2',
        category: 'episodic',
        content: 'Private journal reflection about stressful day',
        tags: ['journal'],
        source: 'user_explicit',
        status: 'confirmed',
        confidence: 1,
        consentScope: 'journal',
        createdAt: now,
        updatedAt: now,
        lastAccessedAt: now,
        accessCount: 0,
      },
      {
        id: 'm3',
        category: 'goal',
        content: 'Prepare Verilog FSM notes for digital exam',
        tags: ['verilog'],
        source: 'engine_derived',
        status: 'unconfirmed',
        confidence: 0.7,
        consentScope: 'academics',
        createdAt: now,
        updatedAt: now,
        lastAccessedAt: now,
        accessCount: 0,
      },
    ];

    const deduped = deduplicateMemories(memories);
    expect(deduped.length).toBe(2);

    const results = retrieveRelevantMemories(memories, 'verilog exam', {
      ...INITIAL_DEMO_STATE.preferences.consents,
      aiAccessJournal: false,
      aiAccessAcademics: true,
    });
    expect(results.some((r) => r.memory.id === 'm2')).toBe(false);
    expect(results[0]?.memory.id).toBe('m1');
  });

  it('handles INITIAL_EMPTY_STATE cleanly across analytics and engines with zero crashes', () => {
    expect(INITIAL_EMPTY_STATE.isDemoData).toBe(false);
    expect(INITIAL_EMPTY_STATE.activities.length).toBe(0);
    expect(INITIAL_EMPTY_STATE.subjects.length).toBe(0);

    const pulse = computeDailyPulse(INITIAL_EMPTY_STATE);
    expect(pulse.alignmentScore).toBe(0);
    expect(pulse.dataCompleteness).toBe(0);

    const reply = buildLocalAiReply('How was my week?', INITIAL_EMPTY_STATE);
    expect(reply.reply.length).toBeGreaterThan(0);

    const profile = runBehaviouralEngine(INITIAL_EMPTY_STATE);
    expect(profile.habitDrift).toBe('insufficient_data');

    const anomalies = runAnomalyEngine(INITIAL_EMPTY_STATE);
    expect(anomalies.length).toBe(0);
  });
});
