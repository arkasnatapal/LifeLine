import type { LifelineState } from '@/types/lifeline';
import { todayISO } from '@/lib/utils';
import { runLocalBrain } from '@/lib/localBrain';

export interface DailyPulseMetrics {
  alignmentScore: number;      // 0-100, derived strictly from recorded info (NOT human worth)
  dataCompleteness: number;    // 0-100
  activityCompletionPct: number;
  completedActivities: number;
  totalActivities: number;
  sleepMinutes: number | null;
  energyScore: number | null;
  moodScore: number | null;
  studyMinutesToday: number;
  caloriesToday: number;
  proteinToday: number;
  containsAiEstimates: boolean;
}

export function computeDailyPulse(state: LifelineState): DailyPulseMetrics {
  const today = todayISO();
  const todayActs = state.activities.filter((a) => a.date === today || a.date === state.activities[0]?.date);
  const totalActivities = todayActs.length;
  const completedActivities = todayActs.filter((a) => a.status === 'completed').length;
  const activityCompletionPct =
    totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0;

  const latestSleep = state.sleepLogs[0] ?? null;
  const latestCheckIn = state.checkIns[state.checkIns.length - 1] ?? null;

  const studyMinutesToday = todayActs
    .filter((a) => (a.category === 'academics' || a.category === 'deep_work') && a.status === 'completed')
    .reduce((acc, a) => acc + a.durationMin, 0);

  const todayMeals = state.meals.filter((m) => m.date === today || state.meals.length > 0);
  const caloriesToday = todayMeals.reduce((acc, m) => acc + m.calories, 0);
  const proteinToday = todayMeals.reduce((acc, m) => acc + m.proteinG, 0);
  const containsAiEstimates = todayMeals.some((m) => m.sourceType === 'ai_estimated');

  // Data completeness: how many core signals are logged today
  const signals = [
    todayActs.length > 0,
    latestSleep !== null,
    latestCheckIn !== null,
    state.meals.length > 0,
    state.hydrationMl > 0,
  ];
  const dataCompleteness = Math.round((signals.filter(Boolean).length / signals.length) * 100);

  // Alignment score only averages signals that actually exist (missing != 0)
  const weightedParts: number[] = [];
  if (totalActivities > 0) weightedParts.push(activityCompletionPct);
  if (latestSleep) {
    const sleepPct = Math.min(100, Math.round((latestSleep.durationMin / 450) * 100));
    weightedParts.push(sleepPct);
  }
  if (latestCheckIn) {
    weightedParts.push(Math.round(((latestCheckIn.energy + latestCheckIn.mood) / 20) * 100));
  }
  if (state.hydrationMl > 0) {
    weightedParts.push(Math.min(100, Math.round((state.hydrationMl / state.preferences.dailyWaterTargetMl) * 100)));
  }

  const alignmentScore =
    weightedParts.length > 0
      ? Math.round(weightedParts.reduce((a, b) => a + b, 0) / weightedParts.length)
      : 0;

  return {
    alignmentScore,
    dataCompleteness,
    activityCompletionPct,
    completedActivities,
    totalActivities,
    sleepMinutes: latestSleep ? latestSleep.durationMin : null,
    energyScore: latestCheckIn ? latestCheckIn.energy : null,
    moodScore: latestCheckIn ? latestCheckIn.mood : null,
    studyMinutesToday,
    caloriesToday,
    proteinToday,
    containsAiEstimates,
  };
}

export function buildLocalAiReply(userInput: string, state: LifelineState): { reply: string; contextUsed: string[] } {
  const lower = userInput.toLowerCase();
  const pulse = computeDailyPulse(state);
  const brain = runLocalBrain(state);
  const contextUsed: string[] = ['local-brain'];

  if (state.preferences.consents.aiAccessActivities) contextUsed.push('activities');
  if (state.preferences.consents.aiAccessHealth) contextUsed.push('health');
  if (state.preferences.consents.aiAccessAcademics) contextUsed.push('academics');

  const forecastLine =
    brain.predictedEnergy !== null && brain.predictedMood !== null
      ? `Based on your recent sleep, study, workout, and downtime, your energy looks like around ${brain.predictedEnergy}/10 and mood around ${brain.predictedMood}/10.`
      : '';

  if (lower.includes('gam') || lower.includes('wast') || lower.includes('distract')) {
    const corr = brain.correlations.find((c) => c.key === 'gaming_study');
    const corrNote = corr && Math.abs(corr.r) >= 0.25 ? ` ${corr.summary}` : '';
    const peakNote = brain.peakFocusWindow ? ` You usually do your best focus around ${brain.peakFocusWindow}.` : '';
    return {
      reply: `That's completely okay. Let's look at what happened rather than judging the day.${corrNote}${peakNote} Would you like to keep just one easy 30-minute block and move the rest to tomorrow?`,
      contextUsed,
    };
  }

  if (lower.includes('unmotivat') || lower.includes('tired') || lower.includes('burn') || lower.includes('stress')) {
    const sleepNote = pulse.sleepMinutes
      ? `You logged ${(pulse.sleepMinutes / 60).toFixed(1)} hours of sleep.`
      : 'There is no sleep entry logged yet today.';
    const tiredNote =
      brain.burnoutRisk >= 45
        ? ' Your recent week looks a bit draining, so going lighter makes sense.'
        : '';
    return {
      reply: `Some days are heavier than others, and you don't need to fix everything at once. ${sleepNote}${tiredNote} ${forecastLine} What's one tiny 15-minute step — or a glass of water and a short walk — that would feel lighter right now?`,
      contextUsed,
    };
  }

  if (lower.includes('week') || lower.includes('productiv') || lower.includes('report') || lower.includes('progress') || lower.includes('trend') || lower.includes('learn')) {
    const validSleepDays = state.weeklyTrends.filter((d) => d.sleepHours !== null);
    const avgSleep =
      validSleepDays.length > 0
        ? (validSleepDays.reduce((a, b) => a + (b.sleepHours ?? 0), 0) / validSleepDays.length).toFixed(1)
        : '—';
    const totalStudy = state.weeklyTrends.reduce((a, b) => a + (b.studyHours ?? 0), 0).toFixed(1);
    const missingNutrition = state.weeklyTrends.filter((d) => d.calories === null).length;
    const missingNote =
      missingNutrition > 0
        ? ` Note: ${missingNutrition} day(s) of nutrition data are missing, excluded rather than treated as zero.`
        : '';
    const topCorr = brain.correlations[0];
    const corrNote = topCorr && Math.abs(topCorr.r) >= 0.25 ? ` Pattern we noticed: ${topCorr.summary}` : '';
    const subjectNote = brain.weakestSubject
      ? ` ${brain.weakestSubject.name} is at ${brain.weakestSubject.pct}% of its weekly goal.`
      : '';
    return {
      reply: `Here's your week from your own logs: ${totalStudy}h of study and ${avgSleep}h average sleep across ${validSleepDays.length} recorded nights.${missingNote}${corrNote}${subjectNote} ${forecastLine}`,
      contextUsed,
    };
  }

  if (lower.includes('study') || lower.includes('exam') || lower.includes('subject') || lower.includes('verilog')) {
    const behind = brain.weakestSubject;
    if (behind) {
      const peakNote = brain.peakFocusWindow ? ` Your peak focus window is ${brain.peakFocusWindow}.` : '';
      return {
        reply: `Right now, ${behind.name} (${behind.code}) is furthest below its weekly target (${behind.logged}h of ${behind.target}h, ${behind.pct}%).${peakNote} Would you like to schedule a 45-minute revision block? I'll wait for your confirmation before changing your plan.`,
        contextUsed,
      };
    }
  }

  return {
    reply: `I'm running locally on your device. Today you've completed ${pulse.completedActivities} of ${pulse.totalActivities} logged blocks${pulse.energyScore ? ` with energy at ${pulse.energyScore}/10` : ''}. ${brain.topInsight.title}: ${brain.topInsight.message}`,
    contextUsed,
  };
}
