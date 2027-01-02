import type { LifelineState } from '@/types/lifeline';
import { runIntelligencePipeline } from '@/lib/intelligence/index';

self.onmessage = async (event: MessageEvent<{ id: number; state: LifelineState }>) => {
  const { id, state } = event.data;
  try {
    const report = await runIntelligencePipeline(state);
    self.postMessage({ id, ok: true, report });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : 'Intelligence worker error',
    });
  }
};
