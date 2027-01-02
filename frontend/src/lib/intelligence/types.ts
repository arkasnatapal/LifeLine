export type CapabilityLevel = 1 | 2 | 3;

export interface DeviceCapabilities {
  level: CapabilityLevel;
  webGpuAvailable: boolean;
  webGpuAdapterName: string | null;
  deviceMemoryGb: number | null;
  hardwareConcurrency: number | null;
  storageQuotaMb: number | null;
  storageUsageMb: number | null;
  indexedDbAvailable: boolean;
  serviceWorkerAvailable: boolean;
  webWorkerAvailable: boolean;
  tierReason: string;
}

export type MemoryCategory = 'profile' | 'episodic' | 'behavioural' | 'goal' | 'contextual';

export interface PersistentMemory {
  id: string;
  category: MemoryCategory;
  content: string;
  tags: string[];
  source: 'user_explicit' | 'user_confirmed' | 'engine_derived';
  status: 'confirmed' | 'unconfirmed' | 'rejected';
  confidence: number; // 0-1
  consentScope: 'activities' | 'academics' | 'fitness' | 'nutrition' | 'health' | 'journal' | 'relationships' | 'general';
  createdAt: string;
  updatedAt: string;
  lastAccessedAt: string;
  accessCount: number;
  /** Optional 384-dim embedding produced locally by Transformers.js (Level 2) */
  embedding?: number[];
}

export interface PredictionRecord {
  id: string;
  modelName: 'energy' | 'mood' | 'habit_completion' | 'sleep';
  modelVersion: number;
  targetDate: string; // YYYY-MM-DD
  predicted: number;
  actual: number | null;
  absError: number | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface FeedbackEvent {
  id: string;
  insightId: string;
  category: string;
  verdict: 'helpful' | 'dismissed' | 'accepted';
  hourOfDay: number; // 0-23 (learns quiet hours)
  createdAt: string;
}

export interface ModelStateSnapshot {
  modelName: string;
  version: number;
  weights: Record<string, number>;
  epochs: number;
  sampleCount: number;
  lastTrainedAt: string;
}

export interface BehaviouralProfile {
  productiveHours: Array<{ hour: number; minutes: number }>;
  peakWindow: string | null;
  sleepMeanHours: number | null;
  sleepConsistencyStdHours: number | null;
  activityConsistencyPct: number;
  postponedRatePct: number;
  habitDrift: 'improving' | 'steady' | 'declining' | 'insufficient_data';
  observations: string[];
}

export interface TrendWindowSummary {
  windowDays: 7 | 30 | 90;
  recordedDays: number;
  avgSleepHours: number | null;
  avgStudyHours: number | null;
  avgMood: number | null;
  avgEnergy: number | null;
  avgWorkoutMin: number | null;
  deltaFromBaseline: {
    sleepHours: number | null;
    studyHours: number | null;
    energy: number | null;
  };
}

export interface CorrelationFinding {
  key: string;
  label: string;
  r: number;
  samples: number;
  lagDays: 0 | 1;
  summary: string;
  isNonCausalNote: string;
}

export interface PersonalAnomaly {
  id: string;
  domain: 'sleep' | 'mood' | 'energy' | 'study' | 'routine';
  severity: 'notice' | 'attention';
  title: string;
  detail: string;
  zScore: number;
  baselineMean: number;
  observedValue: number;
}

export interface PredictionOutputs {
  nextDayEnergy: number | null;
  nextDayMood: number | null;
  habitCompletionProb: number | null; // 0-1
  missedGoalRisk: number | null; // 0-1
  predictedSleepHours: number | null;
  samplesUsed: number;
  modelVersion: number;
  outOfSampleEnergyMae: number | null;
  outOfSampleMoodMae: number | null;
  resolvedPredictionCount: number;
  confidenceStage: 'learning' | 'warming_up' | 'personalized';
  quietHours: number[]; // Hours where user frequently dismisses nudges
  acceptanceRatePct: number | null;
}

export interface IntelligenceReport {
  generatedAt: string;
  behavioural: BehaviouralProfile;
  trends: TrendWindowSummary[];
  correlations: CorrelationFinding[];
  anomalies: PersonalAnomaly[];
  predictions: PredictionOutputs;
  modelSnapshots: ModelStateSnapshot[];
}
