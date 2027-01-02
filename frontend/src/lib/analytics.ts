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

  // Project knowledge base — prominent, structured pro answers
  if (/^(hi|hello|hey|yo|good morning|good afternoon|good evening)\b/.test(lower.trim())) {
    return {
      reply:
        `**Hey ${state.preferences.displayName}!** Ready to help you stay sharp and balanced.\n\n` +
        `- **Ask about your day:** energy, sleep, study load, or progress\n` +
        `- **Get a quick plan:** break down tonight or pick your top priority\n` +
        `- **Explore LIFELINE:** themes, voices, privacy, offline AI, or plans\n\n` +
        `What's on your mind right now?`,
      contextUsed,
    };
  }

  if (lower.includes('what is lifeline') || lower.includes('about lifeline') || lower.includes('who are you') || lower.includes('what can you do') || lower.includes('help')) {
    return {
      reply:
        `**LIFELINE is your private, local-first personal operating system.**\n\n` +
        `- **All your life in one place:** Timeline, Academics, Fitness, Nutrition, Health, Journal, Relationships & Goals\n` +
        `- **Learns privately on-device:** Spots your best focus hours, sleep/energy links, and routine shifts without cloud AI\n` +
        `- **Two companion modes:** Full **Chat** and hands-free **Voice** right here\n` +
        `- **Full customization:** Dark/Light themes, 6 color palettes, layouts, voices & floating AI orb\n\n` +
        `Want a quick walkthrough of your week or a tip on where to start?`,
      contextUsed,
    };
  }

  if (lower.includes('privac') || lower.includes('secure') || lower.includes('cloud') || lower.includes('safe') || lower.includes('data')) {
    return {
      reply:
        `**Your data belongs strictly to you — local-first by default.**\n\n` +
        `- **Stored on your device:** Logs, memories, and learned weights stay inside your browser (IndexedDB)\n` +
        `- **Private scopes:** Journal & Relationships stay excluded from AI unless you opt in\n` +
        `- **Full control:** Inspect, confirm, delete, or export a JSON backup anytime in **Settings → Data & Session**\n\n` +
        `You can adjust per-area AI permissions under **Settings → Privacy & Security**.`,
      contextUsed,
    };
  }

  if (lower.includes('theme') || lower.includes('color') || lower.includes('dark') || lower.includes('light') || lower.includes('layout') || lower.includes('personaliz') || lower.includes('orb') || lower.includes('buddy') || lower.includes('background')) {
    return {
      reply:
        `**Customize every visual detail in Settings → Personalization.**\n\n` +
        `- **Themes & Palettes:** Dark/Light mode + 6 dynamic accent palettes\n` +
        `- **Layouts:** Classic Sidebar, Compact Rail, Dock, or Top Bar\n` +
        `- **Atmosphere:** 7 backgrounds, card surfaces, corner geometry, blur & fonts\n` +
        `- **Floating AI Orb:** 5 animated styles (including **Buddy**), corner placement, size & connected popup animations`,
      contextUsed,
    };
  }

  if (lower.includes('voice') || lower.includes('speak') || lower.includes('audio') || lower.includes('sound') || lower.includes('talk')) {
    return {
      reply:
        `**LIFELINE supports full voice-in and voice-out.**\n\n` +
        `- **Switch to Voice mode** right in the toolbar above to talk hands-free\n` +
        `- **4 Voice Profiles:** Aria, Maya, Orion & Leo with adjustable speed in **Settings → Voice**\n` +
        `- **Live Brain Pulse Voice:** Toggle *Speak Live Life Updates* so the Buddy talks to you when updates arrive`,
      contextUsed,
    };
  }

  if (lower.includes('language') || lower.includes('translate') || lower.includes('hindi') || lower.includes('spanish') || lower.includes('french') || lower.includes('japanese')) {
    return {
      reply:
        `**Change the entire app language anytime in Settings → General → Language.**\n\n` +
        `- Supports **English, Hindi, Spanish, French, and Japanese**\n` +
        `- Updates menus, buttons, cards, and greetings dynamically — and restores exact English when switched back`,
      contextUsed,
    };
  }

  if (lower.includes('webllm') || lower.includes('ollama') || lower.includes('offline') || lower.includes('browser ai') || lower.includes('engine')) {
    return {
      reply:
        `**Choose your AI engine in Settings → Targets & AI:**\n\n` +
        `- **Local Brain (Default):** Instant, offline, 0 MB download, grounded in your real logs\n` +
        `- **Browser AI (WebLLM):** Real GPU chat model inside Chrome/Edge — no Ollama install required\n` +
        `- **Self-Hosted (Ollama · Pro):** Connect your own server URL with automatic Local Brain fallback`,
      contextUsed,
    };
  }

  if (/\b(pro|premium|price|pricing|plan|plans|subscription|free)\b/.test(lower)) {
    return {
      reply:
        `**LIFELINE keeps core tracking & local AI free forever.**\n\n` +
        `- **Free ($0):** Unlimited tracking, Local Brain insights, memory vault, JSON backups, themes & **Llama 3.2 1B** offline AI\n` +
        `- **Pro ($6/mo or $49/yr):** Custom **Ollama** server URL, larger offline models (**Qwen 2.5 1.5B**, **SmolLM2 1.7B**), encrypted multi-device sync, 90-day exports & full voice/orb extras\n\n` +
        `Compare or preview plans in **Settings → Data & Session**.`,
      contextUsed,
    };
  }

  if (lower.includes('track') || lower.includes('log') || lower.includes('how to use') || lower.includes('feature') || lower.includes('page')) {
    return {
      reply:
        `**Quickest way to run your day with LIFELINE:**\n\n` +
        `- Tap **Log Something** (or press **Ctrl/Cmd + K**) to add activities, meals, water, mood, or tasks in seconds\n` +
        `- Open **Overview** for today's Pulse & live Brain updates\n` +
        `- Check **Intelligence** to see your best focus hours, patterns, and what LIFELINE remembers`,
      contextUsed,
    };
  }

  if (lower.includes('gam') || lower.includes('wast') || lower.includes('distract')) {
    const corr = brain.correlations.find((c) => c.key === 'gaming_study');
    const corrNote = corr && Math.abs(corr.r) >= 0.25 ? `- **Pattern noticed:** ${corr.summary}\n` : '';
    const peakNote = brain.peakFocusWindow ? `- **Best focus slot:** Protect **${brain.peakFocusWindow}** for your hardest work\n` : '';
    return {
      reply:
        `**No guilt — let's salvage tonight cleanly.**\n\n` +
        `${corrNote}${peakNote}` +
        `- **Pick one small win:** Do a single focused **25–30 minute** block on your top priority\n` +
        `- **Reschedule the rest:** Move non-essential tasks to tomorrow so you still finish the day calmly\n\n` +
        `Want to pick one task to knock out right now?`,
      contextUsed,
    };
  }

  if (lower.includes('unmotivat') || lower.includes('tired') || lower.includes('burn') || lower.includes('stress')) {
    const sleepNote = pulse.sleepMinutes
      ? `You logged **${(pulse.sleepMinutes / 60).toFixed(1)}h of sleep**.`
      : 'No sleep entry is logged yet today.';
    const tiredNote =
      brain.burnoutRisk >= 45
        ? '- **Recovery check:** Your recent week looks draining — scaling back is the smart move\n'
        : '';
    return {
      reply:
        `**Low-energy days happen — shrink the target, don't force it.**\n\n` +
        `- **Today's signal:** ${sleepNote}\n` +
        `${tiredNote}` +
        `${forecastLine ? `- **Outlook:** ${forecastLine}\n` : ''}` +
        `- **Reset in 5 minutes:** Drink a glass of water, stretch, and choose one tiny **15-minute** step\n\n` +
        `What feels easiest to start with right now?`,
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
        ? `- **Data gap:** ${missingNutrition} day(s) of nutrition data are missing, excluded rather than treated as zero.\n`
        : '';
    const topCorr = brain.correlations[0];
    const corrNote = topCorr && Math.abs(topCorr.r) >= 0.25 ? `- **Key pattern:** ${topCorr.summary}\n` : '';
    const subjectNote = brain.weakestSubject
      ? `- **Needs attention:** **${brain.weakestSubject.name}** (${brain.weakestSubject.pct}% of weekly goal)\n`
      : '';
    return {
      reply:
        `**Weekly snapshot from your real logs:**\n\n` +
        `- **Study logged:** ${totalStudy} hrs\n` +
        `- **Average sleep:** ${avgSleep} hrs across ${validSleepDays.length} recorded night(s)\n` +
        `${missingNote}${corrNote}${subjectNote}` +
        `${forecastLine ? `\n${forecastLine}` : ''}`,
      contextUsed,
    };
  }

  if (lower.includes('study') || lower.includes('exam') || lower.includes('subject') || lower.includes('verilog')) {
    const behind = brain.weakestSubject;
    if (behind) {
      const peakNote = brain.peakFocusWindow ? `- **Best time:** Schedule it around **${brain.peakFocusWindow}**\n` : '';
      return {
        reply:
          `**Top study priority: ${behind.name} (${behind.code})**\n\n` +
          `- **Progress:** ${behind.logged}h of ${behind.target}h (**${behind.pct}%** of weekly goal)\n` +
          `${peakNote}` +
          `- **Next move:** A single **45-minute** focused revision block closes a big chunk of the gap\n\n` +
          `Want me to wait while you log it?`,
        contextUsed,
      };
    }
  }

  return {
    reply:
      `**Here's where things stand right now:**\n\n` +
      `- **Blocks done:** ${pulse.completedActivities} of ${pulse.totalActivities}` +
      `${pulse.energyScore ? ` · Energy **${pulse.energyScore}/10**` : ''}\n` +
      `- **Top focus tip:** **${brain.topInsight.title}** — ${brain.topInsight.message}\n\n` +
      `Ask me to plan tonight, review your week, or explain any LIFELINE feature.`,
    contextUsed,
  };
}
