import type { SubscriptionPlan, UserPreferences } from '@/types/lifeline';

export function getActivePlan(prefs?: Pick<UserPreferences, 'subscriptionPlan'>): SubscriptionPlan {
  return prefs?.subscriptionPlan === 'pro' ? 'pro' : 'free';
}

export function isProPlan(prefs?: Pick<UserPreferences, 'subscriptionPlan'>): boolean {
  return getActivePlan(prefs) === 'pro';
}

export const FREE_FEATURES = [
  'Unlimited daily tracking across every life space',
  'Always-on Local Brain insights & patterns (offline)',
  'Personal memory vault + local JSON backup export',
  'Fastest offline browser AI (Llama 3.2 1B)',
  'Dark & Light modes with 6 dynamic color palettes',
];

export const PRO_FEATURES = [
  'Custom self-hosted Ollama server URL & model routing',
  'Larger offline browser AI models (Qwen 2.5 1.5B, SmolLM2 1.7B)',
  'Encrypted multi-device sync for logs, memories & learned weights',
  '90-day & annual trend reports with full CSV/JSON export',
  'Spoken Brain Pulse voice profiles & live alerts',
  'Full Orb customization (placement, size & connected morph)',
];

export const PRO_WEBLLM_MODEL_IDS = new Set([
  'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
  'SmolLM2-1.7B-Instruct-q4f16_1-MLC',
]);
