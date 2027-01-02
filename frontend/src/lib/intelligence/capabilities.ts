import type { DeviceCapabilities } from '@/lib/intelligence/types';

type GpuLike = {
  requestAdapter?: () => Promise<{ name?: string; info?: { description?: string; device?: string } } | null>;
};

type NavigatorWithGpu = Omit<Navigator, 'gpu'> & {
  gpu?: GpuLike;
  deviceMemory?: number;
};

/**
 * Probes real browser/device capabilities to assign LIFELINE's honest intelligence tier:
 *   Level 1: Pure TypeScript analytics, trends, anomalies, online ML & IndexedDB memory (always works)
 *   Level 2: Lightweight local embeddings (Transformers.js) when RAM/storage/workers permit
 *   Level 3: Optional WebGPU-accelerated local LLM (WebLLM) when WebGPU + enough RAM/storage exist
 */
export async function detectDeviceCapabilities(): Promise<DeviceCapabilities> {
  const nav = (typeof navigator !== 'undefined' ? navigator : undefined) as NavigatorWithGpu | undefined;
  const indexedDbAvailable = typeof indexedDB !== 'undefined';
  const serviceWorkerAvailable = Boolean(nav && 'serviceWorker' in nav);
  const webWorkerAvailable = typeof Worker !== 'undefined';
  const deviceMemoryGb = typeof nav?.deviceMemory === 'number' ? nav.deviceMemory : null;
  const hardwareConcurrency = typeof nav?.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null;

  let storageQuotaMb: number | null = null;
  let storageUsageMb: number | null = null;
  if (nav?.storage?.estimate) {
    try {
      const est = await nav.storage.estimate();
      storageQuotaMb = typeof est.quota === 'number' ? Math.round(est.quota / (1024 * 1024)) : null;
      storageUsageMb = typeof est.usage === 'number' ? Math.round((est.usage / (1024 * 1024)) * 10) / 10 : null;
    } catch {
      // ignore permission/private-mode errors
    }
  }

  let webGpuAvailable = false;
  let webGpuAdapterName: string | null = null;
  if (nav?.gpu?.requestAdapter) {
    try {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) {
        webGpuAvailable = true;
        webGpuAdapterName = adapter.info?.description || adapter.info?.device || adapter.name || 'WebGPU Adapter';
      }
    } catch {
      webGpuAvailable = false;
    }
  }

  const enoughForLevel2 =
    indexedDbAvailable &&
    webWorkerAvailable &&
    (deviceMemoryGb === null || deviceMemoryGb >= 2) &&
    (storageQuotaMb === null || storageQuotaMb >= 250);

  const enoughForLevel3 =
    webGpuAvailable &&
    enoughForLevel2 &&
    (deviceMemoryGb === null || deviceMemoryGb >= 6) &&
    (storageQuotaMb === null || storageQuotaMb >= 2500);

  const level: 1 | 2 | 3 = enoughForLevel3 ? 3 : enoughForLevel2 ? 2 : 1;
  const tierReason =
    level === 3
      ? 'WebGPU adapter, worker threads, and sufficient storage detected for optional local LLM.'
      : level === 2
        ? 'Supports fast local analytics and optional lightweight embeddings (WebGPU LLM unavailable or constrained).'
        : 'Running lightweight local TypeScript intelligence for maximum compatibility and battery life.';

  return {
    level,
    webGpuAvailable,
    webGpuAdapterName,
    deviceMemoryGb,
    hardwareConcurrency,
    storageQuotaMb,
    storageUsageMb,
    indexedDbAvailable,
    serviceWorkerAvailable,
    webWorkerAvailable,
    tierReason,
  };
}
