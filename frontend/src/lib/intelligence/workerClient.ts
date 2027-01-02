import type { LifelineState } from '@/types/lifeline';
import type { IntelligenceReport } from '@/lib/intelligence/types';
import { runIntelligencePipeline } from '@/lib/intelligence/index';

let workerInstance: Worker | null = null;
let nextRequestId = 1;

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (workerInstance) return workerInstance;
  try {
    workerInstance = new Worker(new URL('./intelligence.worker.ts', import.meta.url), {
      type: 'module',
    });
    return workerInstance;
  } catch {
    return null;
  }
}

/**
 * Runs the full local intelligence pipeline in a background Web Worker so the UI stays
 * silky smooth. Automatically falls back to the main thread if workers aren't available.
 */
export async function runIntelligenceInWorker(state: LifelineState): Promise<IntelligenceReport> {
  const worker = getWorker();
  if (!worker) {
    return runIntelligencePipeline(state);
  }

  return new Promise<IntelligenceReport>((resolve) => {
    const id = nextRequestId++;
    const timeout = window.setTimeout(() => {
      worker.removeEventListener('message', onMsg);
      runIntelligencePipeline(state).then(resolve);
    }, 4000);

    const onMsg = (
      event: MessageEvent<{ id: number; ok: boolean; report?: IntelligenceReport }>
    ) => {
      if (event.data?.id !== id) return;
      window.clearTimeout(timeout);
      worker.removeEventListener('message', onMsg);
      if (event.data.ok && event.data.report) {
        resolve(event.data.report);
      } else {
        runIntelligencePipeline(state).then(resolve);
      }
    };

    worker.addEventListener('message', onMsg);
    worker.postMessage({ id, state });
  });
}
