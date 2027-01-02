import type { UserPreferences } from '@/types/lifeline';
import type { MemoryCategory, PersistentMemory } from '@/lib/intelligence/types';
import { intelligenceIdb } from '@/lib/intelligence/idb';

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  a.forEach((t) => {
    if (b.has(t)) inter += 1;
  });
  return inter / (a.size + b.size - inter);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const den = Math.sqrt(na) * Math.sqrt(nb);
  return den === 0 ? 0 : dot / den;
}

export function isScopeAllowed(
  scope: PersistentMemory['consentScope'],
  consents: UserPreferences['consents']
): boolean {
  switch (scope) {
    case 'activities':
      return consents.aiAccessActivities;
    case 'academics':
      return consents.aiAccessAcademics;
    case 'fitness':
      return consents.aiAccessFitness;
    case 'nutrition':
      return consents.aiAccessNutrition;
    case 'health':
      return consents.aiAccessHealth;
    case 'journal':
      return consents.aiAccessJournal;
    case 'relationships':
      return consents.aiAccessRelationships;
    case 'general':
    default:
      return true;
  }
}

/**
 * Retrieves only the top-K relevant memories instead of dumping the entire user history.
 * Scores by: semantic cosine (when Level 2 embeddings exist) + keyword overlap + recency decay + confidence.
 */
export function retrieveRelevantMemories(
  memories: PersistentMemory[],
  query: string,
  consents: UserPreferences['consents'],
  opts?: { topK?: number; queryEmbedding?: number[]; categories?: MemoryCategory[] }
): Array<{ memory: PersistentMemory; score: number }> {
  const topK = opts?.topK ?? 5;
  const qTokens = tokenize(query);
  const nowMs = Date.now();

  const scored = memories
    .filter((m) => m.status !== 'rejected')
    .filter((m) => isScopeAllowed(m.consentScope, consents))
    .filter((m) => !opts?.categories || opts.categories.includes(m.category))
    .map((memory) => {
      const mTokens = tokenize(`${memory.content} ${memory.tags.join(' ')}`);
      const lexical = jaccardSimilarity(qTokens, mTokens);
      const semantic =
        opts?.queryEmbedding && memory.embedding
          ? Math.max(0, cosineSimilarity(opts.queryEmbedding, memory.embedding))
          : 0;
      const ageDays = Math.max(0, (nowMs - new Date(memory.updatedAt).getTime()) / 86_400_000);
      const recency = Math.exp(-ageDays / 30); // half-life ~21 days
      const statusBoost = memory.status === 'confirmed' ? 0.12 : 0;

      const relevance = memory.embedding && opts?.queryEmbedding ? 0.55 * semantic + 0.25 * lexical : 0.65 * lexical;
      const score = relevance + 0.2 * recency + 0.1 * memory.confidence + statusBoost;
      return { memory, score: Math.round(score * 1000) / 1000 };
    });

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}

/**
 * Deduplicates near-identical memories (keeps newest/highest-confidence entry).
 */
export function deduplicateMemories(memories: PersistentMemory[], threshold = 0.78): PersistentMemory[] {
  const kept: PersistentMemory[] = [];
  const sorted = [...memories].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  for (const cand of sorted) {
    const cTok = tokenize(cand.content);
    const isDup = kept.some(
      (k) => k.category === cand.category && jaccardSimilarity(tokenize(k.content), cTok) >= threshold
    );
    if (!isDup) kept.push(cand);
  }
  return kept;
}

export async function upsertMemory(
  input: Omit<PersistentMemory, 'id' | 'createdAt' | 'updatedAt' | 'lastAccessedAt' | 'accessCount'>
): Promise<PersistentMemory> {
  const existing = await intelligenceIdb.getAllMemories();
  const cTok = tokenize(input.content);
  const dup = existing.find(
    (m) => m.category === input.category && jaccardSimilarity(tokenize(m.content), cTok) >= 0.8
  );
  const now = new Date().toISOString();
  if (dup) {
    const updated: PersistentMemory = {
      ...dup,
      content: input.content,
      tags: Array.from(new Set([...dup.tags, ...input.tags])),
      confidence: Math.max(dup.confidence, input.confidence),
      status: input.status === 'confirmed' ? 'confirmed' : dup.status,
      updatedAt: now,
    };
    await intelligenceIdb.putMemory(updated);
    return updated;
  }

  const created: PersistentMemory = {
    ...input,
    id: `mem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    updatedAt: now,
    lastAccessedAt: now,
    accessCount: 0,
  };
  await intelligenceIdb.putMemory(created);
  return created;
}

export async function seedInitialMemoriesIfEmpty(
  legacyMemories: Array<{
    id: string;
    memoryType: string;
    content: string;
    sourceType: string;
    confirmationStatus: string;
    confidence: number;
    updatedAt: string;
  }>
): Promise<PersistentMemory[]> {
  const current = await intelligenceIdb.getAllMemories();
  if (current.length > 0) return current;

  const mapCategory = (t: string): MemoryCategory => {
    if (t === 'profile' || t === 'preference') return 'profile';
    if (t === 'goal') return 'goal';
    if (t === 'pattern') return 'behavioural';
    if (t === 'episodic' || t === 'relationship') return 'episodic';
    return 'contextual';
  };

  const migrated: PersistentMemory[] = legacyMemories.map((m) => ({
    id: m.id,
    category: mapCategory(m.memoryType),
    content: m.content,
    tags: [m.memoryType],
    source:
      m.sourceType === 'explicit_user'
        ? 'user_explicit'
        : m.sourceType === 'user_confirmed'
          ? 'user_confirmed'
          : 'engine_derived',
    status: m.confirmationStatus === 'confirmed' ? 'confirmed' : m.confirmationStatus === 'rejected' ? 'rejected' : 'unconfirmed',
    confidence: m.confidence,
    consentScope: m.memoryType === 'relationship' ? 'relationships' : 'general',
    createdAt: m.updatedAt,
    updatedAt: m.updatedAt,
    lastAccessedAt: m.updatedAt,
    accessCount: 0,
  }));

  await Promise.all(migrated.map((m) => intelligenceIdb.putMemory(m)));
  return migrated;
}
