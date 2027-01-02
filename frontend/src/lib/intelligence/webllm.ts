/**
 * Lazy-loaded WebLLM engine (100% browser-native WebGPU inference — zero Ollama or cloud API required).
 * Uses dynamic `import('@mlc-ai/web-llm')` so the main app bundle stays light and startup is never blocked.
 */

export interface WebLlmModelOption {
  id: string;
  label: string;
  sizeLabel: string;
  vramNote: string;
}

export const WEBLLM_MODELS: WebLlmModelOption[] = [
  {
    id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC',
    label: 'Llama 3.2 1B (Fastest)',
    sizeLabel: '~700 MB',
    vramNote: 'Best for laptops & light GPUs',
  },
  {
    id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
    label: 'Qwen 2.5 1.5B (Balanced)',
    sizeLabel: '~950 MB',
    vramNote: 'Strong reasoning & everyday chat',
  },
  {
    id: 'SmolLM2-1.7B-Instruct-q4f16_1-MLC',
    label: 'SmolLM2 1.7B (Compact)',
    sizeLabel: '~1.0 GB',
    vramNote: 'Good general personal assistant',
  },
];

export type WebLlmStatus = 'idle' | 'loading' | 'ready' | 'error' | 'unsupported';

export interface WebLlmState {
  status: WebLlmStatus;
  modelId: string | null;
  progress: number; // 0-1
  progressText: string;
  error: string | null;
}

type WebLlmEngineLike = {
  chat: {
    completions: {
      create: (req: {
        messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
        temperature?: number;
        max_tokens?: number;
      }) => Promise<{ choices?: Array<{ message?: { content?: string | null } }> }>;
    };
  };
  unload?: () => Promise<void>;
};

let engine: WebLlmEngineLike | null = null;
let loadSessionId = 0;
let currentState: WebLlmState = {
  status: 'idle',
  modelId: null,
  progress: 0,
  progressText: '',
  error: null,
};

const listeners = new Set<(s: WebLlmState) => void>();

function emit(patch: Partial<WebLlmState>) {
  currentState = { ...currentState, ...patch };
  listeners.forEach((fn) => fn(currentState));
}

export function getWebLlmState(): WebLlmState {
  return currentState;
}

export function subscribeWebLlm(fn: (s: WebLlmState) => void): () => void {
  listeners.add(fn);
  fn(currentState);
  return () => listeners.delete(fn);
}

export function isWebGpuSupported(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

export async function cancelWebLlmDownload(): Promise<void> {
  loadSessionId += 1;
  try {
    if (engine?.unload) await engine.unload();
  } catch {
    // ignore unload issues
  }
  engine = null;
  emit({
    status: 'idle',
    modelId: null,
    progress: 0,
    progressText: 'Download cancelled.',
    error: null,
  });
}

export async function loadWebLlmModel(
  modelId: string = WEBLLM_MODELS[0].id
): Promise<boolean> {
  if (!isWebGpuSupported()) {
    emit({
      status: 'unsupported',
      progress: 0,
      progressText: '',
      error: 'WebGPU is not available in this browser. Use Local Brain or self-hosted Ollama instead.',
    });
    return false;
  }

  if (currentState.status === 'ready' && currentState.modelId === modelId && engine) {
    return true;
  }

  const session = ++loadSessionId;
  emit({
    status: 'loading',
    modelId,
    progress: 0.02,
    progressText: 'Initializing browser AI engine…',
    error: null,
  });

  try {
    const webllm = await import('@mlc-ai/web-llm');
    if (session !== loadSessionId) return false;
    if (engine?.unload) {
      await engine.unload().catch(() => undefined);
    }
    const created = (await webllm.CreateMLCEngine(modelId, {
      initProgressCallback: (report: { progress?: number; text?: string }) => {
        if (session !== loadSessionId) return;
        emit({
          status: 'loading',
          modelId,
          progress: Math.max(0, Math.min(1, report.progress ?? 0)),
          progressText: report.text || 'Loading model…',
        });
      },
    })) as unknown as WebLlmEngineLike;

    if (session !== loadSessionId) {
      await created.unload?.().catch(() => undefined);
      return false;
    }

    engine = created;
    emit({
      status: 'ready',
      modelId,
      progress: 1,
      progressText: 'Ready to chat offline on your device.',
      error: null,
    });
    return true;
  } catch (err) {
    if (session !== loadSessionId) return false;
    engine = null;
    emit({
      status: 'error',
      progress: 0,
      progressText: '',
      error: err instanceof Error ? err.message : 'Failed to load offline model.',
    });
    return false;
  }
}

export async function unloadWebLlmModel(): Promise<void> {
  try {
    if (engine?.unload) await engine.unload();
  } catch {
    // ignore unload issues
  }
  engine = null;
  emit({
    status: 'idle',
    modelId: null,
    progress: 0,
    progressText: 'Model unloaded from memory.',
    error: null,
  });
}

const TONE_GUIDE: Record<string, string> = {
  calm_supportive: 'Tone: calm, grounded, empathetic, and reassuring without sounding cheesy.',
  concise_direct: 'Tone: sharp, direct, practical, and zero fluff.',
  analytical: 'Tone: objective, clear, structured reasoning focused on evidence and patterns.',
  warm_conversational: 'Tone: warm, friendly, natural human conversation like a trusted friend.',
};

const VERBOSITY_GUIDE: Record<string, string> = {
  brief: 'Length: keep it tight — 1 to 3 short sentences.',
  balanced: 'Length: natural medium response — clear and helpful without rambling.',
  detailed: 'Length: give a thorough, nuanced answer covering practical details and trade-offs.',
};

export async function generateWebLlmReply(
  userPrompt: string,
  contextSummary: string,
  opts?: { tone?: string; verbosity?: string; maxTokens?: number }
): Promise<string | null> {
  if (!engine || currentState.status !== 'ready') return null;
  const toneLine = TONE_GUIDE[opts?.tone ?? 'calm_supportive'] ?? TONE_GUIDE.calm_supportive;
  const lenLine = VERBOSITY_GUIDE[opts?.verbosity ?? 'balanced'] ?? VERBOSITY_GUIDE.balanced;
  const maxTokens = opts?.verbosity === 'brief' ? 140 : opts?.verbosity === 'detailed' ? 460 : 300;

  try {
    const res = await engine.chat.completions.create({
      messages: [
        {
          role: 'system',
          content:
            'You are LIFELINE, the user’s privacy-first personal life companion. ' +
            'You know every feature and tab inside LIFELINE and have the user’s real live context below. ' +
            'Answer exactly what the user asks — helpful, specific, and human. ' +
            `${toneLine} ${lenLine} ` +
            'Write in natural flowing prose by default; only use bullet points when a list genuinely makes steps or comparisons clearer — NEVER force bullets on every answer. ' +
            'Never invent numbers, never claim access to data marked not logged or excluded, and never give medical diagnoses.\n\n' +
            `LIVE APP & USER CONTEXT:\n${contextSummary}`,
        },
        { role: 'user', content: userPrompt },
      ],
      temperature: opts?.tone === 'analytical' ? 0.35 : 0.65,
      max_tokens: opts?.maxTokens ?? maxTokens,
    });
    return res.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}
