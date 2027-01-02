export type NavRoute =
  | 'overview'
  | 'my-day'
  | 'timeline'
  | 'academics'
  | 'fitness'
  | 'nutrition'
  | 'health'
  | 'journal'
  | 'relationships'
  | 'goals'
  | 'analytics'
  | 'intelligence'
  | 'companion'
  | 'settings';

export type ActivityCategory =
  | 'academics'
  | 'college'
  | 'deep_work'
  | 'exercise'
  | 'gaming'
  | 'entertainment'
  | 'social'
  | 'personal'
  | 'sleep'
  | 'travel'
  | 'other';

export type ActivityStatus = 'planned' | 'ongoing' | 'paused' | 'completed' | 'missed';

export interface Activity {
  id: string;
  title: string;
  category: ActivityCategory;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  durationMin: number;
  description?: string;
  tags: string[];
  isPlanned: boolean;
  status: ActivityStatus;
  moodBefore?: number;
  moodAfter?: number;
  energyBefore?: number;
  energyAfter?: number;
  date: string; // YYYY-MM-DD
}

export interface AcademicTopic {
  id: string;
  title: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'needs_revision';
  confidence: number; // 1-5
  notes?: string;
}

export interface AcademicSubject {
  id: string;
  name: string;
  code: string;
  color: string;
  targetHoursPerWeek: number;
  loggedHoursThisWeek: number;
  examDate?: string;
  topics: AcademicTopic[];
}

export interface StudySession {
  id: string;
  subjectId: string;
  topicTitle: string;
  plannedMin: number;
  actualMin: number;
  focusRating: number;
  date: string;
  notes?: string;
}

export interface WorkoutSet {
  id: string;
  reps: number;
  weightKg: number;
  isPr?: boolean;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  muscleGroup: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  title: string;
  focusArea: string;
  date: string;
  durationMin: number;
  rpe: number;
  exercises: WorkoutExercise[];
  notes?: string;
}

export interface Meal {
  id: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  title: string;
  time: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  sourceType: 'user_entered' | 'ai_estimated';
  date: string;
}

export interface SleepLog {
  id: string;
  date: string;
  sleepStart: string;
  sleepEnd: string;
  durationMin: number;
  quality: number; // 1-5
  sourceType: 'user_entered' | 'imported';
  notes?: string;
}

export interface CheckIn {
  id: string;
  date: string;
  time: string;
  mood: number; // 1-10
  energy: number; // 1-10
  stress?: number; // 1-10
  note?: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  content: string;
  moodLabel: string;
  isPrivate: boolean;
  allowAiRead: boolean;
  tags: string[];
  updatedAt: string;
}

export interface Person {
  id: string;
  name: string;
  relationType: string;
  birthday?: string;
  importantNote?: string;
  lastInteraction?: string;
}

export interface Interaction {
  id: string;
  personId: string;
  date: string;
  medium: 'in_person' | 'call' | 'message' | 'video';
  summary: string;
  feelingNote?: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  domain: 'academics' | 'fitness' | 'health' | 'nutrition' | 'personal' | 'career' | 'relationships';
  horizon: 'long_term' | 'monthly' | 'weekly';
  priority: 'low' | 'medium' | 'high';
  progressPct: number;
  targetDate: string;
  milestones: GoalMilestone[];
}

export interface TaskItem {
  id: string;
  title: string;
  category: ActivityCategory;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in_progress' | 'completed';
  estimatedMin: number;
  goalId?: string;
  isDailyFocus?: boolean;
}

export interface AiMemory {
  id: string;
  memoryType: 'profile' | 'preference' | 'goal' | 'episodic' | 'pattern' | 'relationship' | 'temporary';
  content: string;
  sourceType: 'explicit_user' | 'user_confirmed' | 'ai_observation';
  confirmationStatus: 'confirmed' | 'unconfirmed' | 'rejected';
  confidence: number;
  updatedAt: string;
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  contextUsed?: string[];
}

export interface VoicePreferences {
  voiceOutputEnabled: boolean;      // MUST default OFF
  autoSpeakResponses: boolean;      // MUST default OFF
  speakNotifications: boolean;      // MUST default OFF
  speakBrainUpdates?: boolean;      // Speak BrainPulsePopup aloud when it appears
  voiceInputEnabled: boolean;
  retainRawAudio: boolean;          // MUST default OFF
  speakingRate: number;             // 0.7 - 1.5
  preferredLanguage: string;
  selectedVoice: string;
}

export interface SecurityPreferences {
  mfaEnabled: boolean;          // Optional by design: OFF by default
  mfaSecret: string | null;
  recoveryCodes: string[];
  lastSignedInAt: string | null;
}

export type AccentPalette = 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'indigo';
export type LayoutStyle = 'sidebar' | 'dock' | 'topbar' | 'rail';
export type CardStyle = 'glass' | 'flat' | 'wire' | 'soft';
export type CornerStyle = 'rounded' | 'sharp' | 'pill';
export type AtmosphereStyle = 'aurora' | 'grid' | 'dots' | 'stars' | 'mesh' | 'waves' | 'pure';
export type BlurIntensity = 'low' | 'medium' | 'high';
export type FontPair = 'editorial' | 'modern' | 'mono';
export type AiOrbStyle = 'classic' | 'companion' | 'core' | 'pill' | 'minimal';
export type AiOrbPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
export type AiOrbSize = 'sm' | 'md' | 'lg';
export type AiEngineMode = 'local_brain' | 'webllm' | 'ollama';
export type SubscriptionPlan = 'free' | 'pro';

export interface UserPreferences {
  displayName: string;
  email: string;
  avatarUrl?: string | null;
  timezone: string;
  theme: 'dark' | 'light';
  accentPalette?: AccentPalette;
  layoutStyle?: LayoutStyle;
  cardStyle?: CardStyle;
  cornerStyle?: CornerStyle;
  atmosphereStyle?: AtmosphereStyle;
  blurIntensity?: BlurIntensity;
  fontPair?: FontPair;
  cursorGlow?: boolean;
  glowBorders?: boolean;
  onboardingCompleted?: boolean;
  language?: 'en' | 'hi' | 'es' | 'fr' | 'ja';
  aiVerbosity?: 'brief' | 'balanced' | 'detailed';
  aiProactivity?: 'on_demand' | 'gentle' | 'active';
  aiExplainContext?: boolean;
  aiAutoSuggestPatterns?: boolean;
  aiEngine?: AiEngineMode;
  webllmModel?: string;
  ollamaUrl?: string;
  subscriptionPlan?: SubscriptionPlan;
  clockFormat?: '12h' | '24h';
  fontScale?: 'small' | 'default' | 'large';
  weekStartsOn?: 'monday' | 'sunday';
  compactMode?: boolean;
  showDemoBanner?: boolean;
  reducedMotion: boolean;
  aiTone: 'calm_supportive' | 'concise_direct' | 'analytical' | 'warm_conversational';
  aiOrbVisible: boolean;
  aiOrbStyle?: AiOrbStyle;
  aiOrbPosition?: AiOrbPosition;
  aiOrbSize?: AiOrbSize;
  aiOrbConnectPopup?: boolean;
  dailyWaterTargetMl: number;
  dailyCalorieTarget: number;
  dailyProteinTargetG: number;
  dailyStudyTargetMin: number;
  primaryFocus: string;
  security: SecurityPreferences;
  consents: {
    aiAccessActivities: boolean;
    aiAccessAcademics: boolean;
    aiAccessFitness: boolean;
    aiAccessNutrition: boolean;
    aiAccessHealth: boolean;
    aiAccessJournal: boolean;
    aiAccessRelationships: boolean;
  };
}

export interface ToastMessage {
  id: string;
  title: string;
  tone?: 'info' | 'success' | 'warning';
}

export interface WeeklyMetricPoint {
  day: string;
  sleepHours: number | null;
  studyHours: number | null;
  mood: number | null;
  energy: number | null;
  workoutMin: number | null;
  gamingHours: number | null;
  calories: number | null;
}

export interface LifelineState {
  isDemoData: boolean;
  preferences: UserPreferences;
  voice: VoicePreferences;
  activities: Activity[];
  subjects: AcademicSubject[];
  studySessions: StudySession[];
  workouts: Workout[];
  meals: Meal[];
  hydrationMl: number;
  sleepLogs: SleepLog[];
  checkIns: CheckIn[];
  journalEntries: JournalEntry[];
  people: Person[];
  interactions: Interaction[];
  goals: Goal[];
  tasks: TaskItem[];
  memories: AiMemory[];
  messages: AiMessage[];
  weeklyTrends: WeeklyMetricPoint[];
}
