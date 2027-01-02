import type { LifelineState } from '@/types/lifeline';
import { intelligenceIdb } from '@/lib/intelligence/idb';
import { upsertMemory } from '@/lib/intelligence/memoryEngine';
import { runLocalBrain } from '@/lib/localBrain';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our', 'out',
  'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who',
  'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'what', 'when', 'where', 'which', 'will',
  'with', 'this', 'that', 'from', 'they', 'have', 'been', 'more', 'very', 'just', 'like', 'know',
  'make', 'want', 'need', 'help', 'tell', 'give', 'about', 'would', 'could', 'should', 'there',
  'their', 'them', 'then', 'than', 'some', 'into', 'also', 'feel', 'much', 'good', 'well', 'really',
  'today', 'please', 'thanks', 'thank', 'hello', 'hey', 'lifeline', 'going', 'doing', 'things',
]);

export interface KeywordRecord {
  word: string;
  count: number;
  lastSeen: string;
}

const KEYWORD_META_KEY = 'conversation_keywords';

export function extractKeywords(text: string, max = 6): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w));

  const counts = new Map<string, number>();
  for (const w of words) {
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([w]) => w);
}

/**
 * Extracts and persists recurring user keywords in IndexedDB so LIFELINE continuously
 * learns what topics matter most to the user and promotes strong patterns into memory.
 */
export async function learnKeywordsFromMessage(text: string): Promise<string[]> {
  const extracted = extractKeywords(text);
  if (extracted.length === 0) return [];

  try {
    const meta = await intelligenceIdb.getSyncMeta();
    const existing = Array.isArray(meta[KEYWORD_META_KEY])
      ? (meta[KEYWORD_META_KEY] as KeywordRecord[])
      : [];
    const map = new Map<string, KeywordRecord>(existing.map((k) => [k.word, k]));
    const now = new Date().toISOString();

    for (const word of extracted) {
      const prev = map.get(word);
      const nextCount = (prev?.count ?? 0) + 1;
      map.set(word, { word, count: nextCount, lastSeen: now });

      // Promote genuinely recurring user topics into local behavioural memory
      if (nextCount === 3) {
        await upsertMemory({
          category: 'contextual',
          content: `Frequently discusses "${word}" in companion conversations.`,
          tags: [word, 'topic'],
          source: 'engine_derived',
          status: 'unconfirmed',
          confidence: 0.72,
          consentScope: 'general',
        });
      }
    }

    const sorted = Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 60);

    await intelligenceIdb.putSyncMeta(KEYWORD_META_KEY, sorted);
  } catch {
    // Non-fatal: never block chat if storage fails
  }

  return extracted;
}

/**
 * Builds a complete, consent-respecting snapshot of every LIFELINE tab and feature
 * so WebLLM (and Ollama) understand the entire app and the user's real live state.
 */
export function buildFullAppContext(state: LifelineState): string {
  const p = state.preferences;
  const c = p.consents;
  const brain = runLocalBrain(state);

  const lines: string[] = [
    `USER: ${p.displayName} | Focus: ${p.primaryFocus} | Timezone: ${p.timezone} | Language: ${p.language ?? 'en'}`,
    `TARGETS: Study ${p.dailyStudyTargetMin}m | Water ${p.dailyWaterTargetMl}ml | Calories ${p.dailyCalorieTarget}kcal | Protein ${p.dailyProteinTargetG}g`,
    `APP FEATURES: Overview, My Day, Timeline, Academics, Fitness, Nutrition, Health, Journal, Relationships, Goals, Analytics, Intelligence, AI Companion (Chat & Voice modes), Settings (General, Personalization with 6 palettes/4 layouts/7 backgrounds/5 AI orbs, Targets & AI Engine switcher [Local Brain, WebLLM, Ollama], Voice [Aria/Maya/Orion/Leo], Privacy & Security [MFA QR, active devices], Data & Session [Free vs Pro plan, JSON backup]).`,
  ];

  if (c.aiAccessActivities) {
    const done = state.activities.filter((a) => a.status === 'completed').length;
    const recentActs = state.activities.slice(0, 6).map((a) => `${a.startTime} ${a.title} (${a.status})`).join('; ');
    const openTasks = state.tasks.filter((t) => t.status !== 'completed').slice(0, 5).map((t) => t.title).join('; ');
    lines.push(`ACTIVITIES: ${done}/${state.activities.length} done. Recent: ${recentActs || 'none yet'}. Open tasks: ${openTasks || 'none'}.`);
  }

  if (c.aiAccessAcademics) {
    const subs = state.subjects.map((s) => `${s.name} (${s.code}): ${s.loggedHoursThisWeek}/${s.targetHoursPerWeek}h`).join('; ');
    lines.push(`ACADEMICS: ${subs || 'no subjects added yet'}.`);
  }

  if (c.aiAccessFitness) {
    const wCount = state.workouts.length;
    const latestW = state.workouts[0];
    lines.push(`FITNESS: ${wCount} workout(s) logged.${latestW ? ` Latest: ${latestW.title} (${latestW.durationMin}m, RPE ${latestW.rpe}).` : ''}`);
  }

  if (c.aiAccessNutrition) {
    const kcal = state.meals.reduce((s, m) => s + m.calories, 0);
    const pro = state.meals.reduce((s, m) => s + m.proteinG, 0);
    lines.push(`NUTRITION: ${state.meals.length} meal(s), ${kcal}kcal, ${pro}g protein, ${state.hydrationMl}ml water.`);
  }

  if (c.aiAccessHealth) {
    const latestSleep = state.sleepLogs[0];
    const latestCheck = state.checkIns[state.checkIns.length - 1];
    lines.push(
      `HEALTH: Sleep=${latestSleep ? `${(latestSleep.durationMin / 60).toFixed(1)}h (q${latestSleep.quality}/5)` : 'not logged'}, ` +
        `Mood=${latestCheck ? `${latestCheck.mood}/10` : 'not logged'}, ` +
        `Energy=${latestCheck ? `${latestCheck.energy}/10` : 'not logged'}.`
    );
  }

  if (state.goals.length > 0) {
    const gs = state.goals.slice(0, 5).map((g) => `${g.title} (${g.progressPct}%)`).join('; ');
    lines.push(`GOALS: ${gs}.`);
  }

  if (c.aiAccessJournal && state.journalEntries.length > 0) {
    const recentJ = state.journalEntries.slice(0, 2).map((j) => `${j.date} ${j.title}: ${j.content.slice(0, 140)}`).join(' | ');
    lines.push(`JOURNAL (consented): ${recentJ}`);
  }

  if (c.aiAccessRelationships && state.people.length > 0) {
    lines.push(`RELATIONSHIPS (consented): ${state.people.slice(0, 5).map((pItem) => `${pItem.name} (${pItem.relationType})`).join(', ')}.`);
  }

  lines.push(
    `INTELLIGENCE: Peak focus=${brain.peakFocusWindow ?? 'learning'}, ` +
      `Predicted energy=${brain.predictedEnergy ?? 'n/a'}, ` +
      `Fatigue risk=${brain.burnoutRisk}%, ` +
      `Top insight="${brain.topInsight.title}: ${brain.topInsight.message}".`
  );

  return lines.join('\n');
}

/**
 * Generates contextual, topic-aware follow-up suggestion chips for the Companion page.
 */
export function getContextualSuggestions(lastUserText = '', lastReplyText = ''): string[] {
  const combined = `${lastUserText} ${lastReplyText}`.toLowerCase();

  if (/(sleep|tired|fatigue|exhaust|burn|rest|wake|bed)/.test(combined)) {
    return ['Help me plan a calm wind-down', 'How is my sleep affecting energy?', 'Adjust tonight lightly'];
  }
  if (/(study|exam|subject|verilog|notes|focus|learn|college|revision)/.test(combined)) {
    return ['Which subject needs attention?', 'Give me a 45-min focus plan', 'When is my peak focus time?'];
  }
  if (/(workout|gym|fitness|exercise|run|protein|meal|calorie|water|food)/.test(combined)) {
    return ['Check my protein & water targets', 'Plan a quick recovery routine', 'Summarize my fitness trend'];
  }
  if (/(gam|distract|procrastin|scroll|waste|focus)/.test(combined)) {
    return ['Salvage the rest of today', 'Set one tiny 25-min win', 'What pattern do you see?'];
  }
  if (/(theme|color|dark|light|orb|buddy|voice|setting|language|pro|plan|ollama|webllm)/.test(combined)) {
    return ['Compare Free vs Pro', 'How does Browser AI work?', 'Explain privacy settings'];
  }
  if (/(goal|habit|plan|week|progress|analytics)/.test(combined)) {
    return ['Review my week honestly', 'Which goal is slipping?', 'What should I prioritize next?'];
  }

  return ['Plan my next hour', 'Review my week', 'What pattern do you see?'];
}
