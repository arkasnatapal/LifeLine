import type {
  FeedbackEvent,
  ModelStateSnapshot,
  PersistentMemory,
  PredictionRecord,
} from '@/lib/intelligence/types';

const DB_NAME = 'lifeline_intelligence_db';
const DB_VERSION = 1;

export type StoreName =
  | 'memories'
  | 'modelStates'
  | 'predictionLog'
  | 'feedbackEvents'
  | 'syncMeta';

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!hasIndexedDb()) {
    return Promise.reject(new Error('IndexedDB unavailable in this environment.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('memories')) {
        const s = db.createObjectStore('memories', { keyPath: 'id' });
        s.createIndex('category', 'category', { unique: false });
        s.createIndex('status', 'status', { unique: false });
        s.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains('modelStates')) {
        db.createObjectStore('modelStates', { keyPath: 'modelName' });
      }
      if (!db.objectStoreNames.contains('predictionLog')) {
        const p = db.createObjectStore('predictionLog', { keyPath: 'id' });
        p.createIndex('modelName', 'modelName', { unique: false });
        p.createIndex('targetDate', 'targetDate', { unique: false });
      }
      if (!db.objectStoreNames.contains('feedbackEvents')) {
        const f = db.createObjectStore('feedbackEvents', { keyPath: 'id' });
        f.createIndex('category', 'category', { unique: false });
        f.createIndex('hourOfDay', 'hourOfDay', { unique: false });
      }
      if (!db.objectStoreNames.contains('syncMeta')) {
        db.createObjectStore('syncMeta', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Failed to open IndexedDB.'));
    };
  });
  return dbPromise;
}

async function getAll<T>(store: StoreName): Promise<T[]> {
  if (!hasIndexedDb()) return [];
  try {
    const db = await openDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function putItem<T>(store: StoreName, value: T): Promise<void> {
  if (!hasIndexedDb()) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function deleteItem(store: StoreName, key: string): Promise<void> {
  if (!hasIndexedDb()) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function clearStore(store: StoreName): Promise<void> {
  if (!hasIndexedDb()) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export const intelligenceIdb = {
  isAvailable: hasIndexedDb,
  getAllMemories: () => getAll<PersistentMemory>('memories'),
  putMemory: (m: PersistentMemory) => putItem('memories', m),
  deleteMemory: (id: string) => deleteItem('memories', id),
  clearMemories: () => clearStore('memories'),

  getAllModelStates: () => getAll<ModelStateSnapshot>('modelStates'),
  putModelState: (m: ModelStateSnapshot) => putItem('modelStates', m),

  getAllPredictions: () => getAll<PredictionRecord>('predictionLog'),
  putPrediction: (p: PredictionRecord) => putItem('predictionLog', p),

  getAllFeedback: () => getAll<FeedbackEvent>('feedbackEvents'),
  putFeedback: (f: FeedbackEvent) => putItem('feedbackEvents', f),

  getSyncMeta: async (): Promise<Record<string, unknown>> => {
    const rows = await getAll<{ key: string; value: unknown }>('syncMeta');
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  },
  putSyncMeta: (key: string, value: unknown) => putItem('syncMeta', { key, value }),

  async exportBundle() {
    const [memories, modelStates, predictionLog, feedbackEvents, syncMeta] = await Promise.all([
      getAll<PersistentMemory>('memories'),
      getAll<ModelStateSnapshot>('modelStates'),
      getAll<PredictionRecord>('predictionLog'),
      getAll<FeedbackEvent>('feedbackEvents'),
      this.getSyncMeta(),
    ]);
    return {
      schemaVersion: DB_VERSION,
      exportedAt: new Date().toISOString(),
      memories,
      modelStates,
      predictionLog,
      feedbackEvents,
      syncMeta,
    };
  },

  async clearAll(): Promise<void> {
    await Promise.all([
      clearStore('memories'),
      clearStore('modelStates'),
      clearStore('predictionLog'),
      clearStore('feedbackEvents'),
      clearStore('syncMeta'),
    ]);
  },
};
