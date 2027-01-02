import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  AcademicSubject,
  Activity,
  AiMemory,
  AiMessage,
  CheckIn,
  Goal,
  Interaction,
  JournalEntry,
  LifelineState,
  Meal,
  NavRoute,
  Person,
  SleepLog,
  StudySession,
  TaskItem,
  ToastMessage,
  UserPreferences,
  VoicePreferences,
  Workout,
} from '@/types/lifeline';
import { INITIAL_EMPTY_STATE } from '@/data/seedData';
import { buildLocalAiReply } from '@/lib/analytics';
import { generateWebLlmReply, getWebLlmState } from '@/lib/intelligence/webllm';
import { buildFullAppContext, learnKeywordsFromMessage } from '@/lib/intelligence/contextBuilder';
import { getLocale } from '@/lib/i18n';
import { apiUrl } from '@/lib/api';
import { getVoiceProfile, pickSpeechVoice } from '@/lib/voices';
import { todayISO, uid } from '@/lib/utils';

const STORAGE_KEY = 'lifeline_state_v1';
const AUTH_KEY = 'lifeline_session_v1';
const TOKEN_KEY = 'lifeline_jwt_v1';

export type AppView = 'landing' | 'login' | 'signup' | 'onboarding' | 'app';

interface LifelineContextValue {
  state: LifelineState;
  appView: AppView;
  setAppView: (v: AppView) => void;
  isAuthenticated: boolean;
  completeAuth: (
    email: string,
    displayName?: string,
    opts?: { token?: string; onboardingCompleted?: boolean; preferences?: Partial<UserPreferences>; avatarUrl?: string | null }
  ) => void;
  completeOnboarding: (patch: Partial<UserPreferences>) => void;
  signOut: () => void;
  enableMfa: (secret: string, recoveryCodes: string[]) => void;
  disableMfa: () => void;
  activeRoute: NavRoute;
  setActiveRoute: (r: NavRoute) => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  quickCaptureOpen: boolean;
  setQuickCaptureOpen: (v: boolean) => void;
  toasts: ToastMessage[];
  notify: (title: string, tone?: ToastMessage['tone']) => void;
  // Activities
  addActivity: (act: Omit<Activity, 'id'>) => void;
  updateActivityStatus: (id: string, status: Activity['status']) => void;
  deleteActivity: (id: string) => void;
  // Academics
  addSubject: (s: Omit<AcademicSubject, 'id' | 'loggedHoursThisWeek' | 'topics'>) => void;
  addStudySession: (s: Omit<StudySession, 'id'>) => void;
  cycleTopicStatus: (subjectId: string, topicId: string) => void;
  // Fitness
  addWorkout: (w: Omit<Workout, 'id'>) => void;
  // Nutrition
  addMeal: (m: Omit<Meal, 'id'>) => void;
  addWater: (ml: number) => void;
  // Health
  addSleepLog: (s: Omit<SleepLog, 'id'>) => void;
  addCheckIn: (c: Omit<CheckIn, 'id'>) => void;
  // Journal
  addJournalEntry: (j: Omit<JournalEntry, 'id' | 'updatedAt'>) => void;
  toggleJournalAiAccess: (id: string) => void;
  deleteJournalEntry: (id: string) => void;
  // Relationships
  addPerson: (p: Omit<Person, 'id'>) => void;
  addInteraction: (i: Omit<Interaction, 'id'>) => void;
  // Goals & Tasks
  addGoal: (g: Omit<Goal, 'id'>) => void;
  toggleMilestone: (goalId: string, milestoneId: string) => void;
  addTask: (t: Omit<TaskItem, 'id'>) => void;
  toggleTaskComplete: (id: string) => void;
  // AI Companion & Memory
  sendAiMessage: (content: string) => void;
  addMemory: (m: Omit<AiMemory, 'id' | 'updatedAt'>) => void;
  confirmMemory: (id: string) => void;
  deleteMemory: (id: string) => void;
  // Settings & Voice
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  updateConsent: (key: keyof UserPreferences['consents'], value: boolean) => void;
  updateVoice: (patch: Partial<VoicePreferences>) => void;
  speakText: (text: string, opts?: { force?: boolean; voiceId?: string }) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
  resetDemoData: () => void;
  importFullState: (data: LifelineState) => void;
}

const LifelineContext = createContext<LifelineContextValue | null>(null);

function loadInitialState(): LifelineState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LifelineState;
      if (parsed && parsed.preferences && Array.isArray(parsed.activities) && !parsed.isDemoData) {
        return {
          ...INITIAL_EMPTY_STATE,
          ...parsed,
          preferences: {
            ...INITIAL_EMPTY_STATE.preferences,
            ...parsed.preferences,
            security: parsed.preferences.security ?? INITIAL_EMPTY_STATE.preferences.security,
            consents: {
              ...INITIAL_EMPTY_STATE.preferences.consents,
              ...(parsed.preferences.consents ?? {}),
            },
          },
          voice: {
            ...INITIAL_EMPTY_STATE.voice,
            ...(parsed.voice ?? {}),
          },
        };
      }
    }
  } catch {
    // Fallback cleanly to empty live state
  }
  return INITIAL_EMPTY_STATE;
}

export function LifelineProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LifelineState>(loadInitialState);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [appView, setAppView] = useState<AppView>(() => {
    try {
      const authed = localStorage.getItem(AUTH_KEY) === 'true';
      if (!authed) return 'landing';
      return state.preferences.onboardingCompleted ? 'app' : 'onboarding';
    } catch {
      return 'landing';
    }
  });
  const [activeRoute, setActiveRoute] = useState<NavRoute>('overview');
  const [commandOpen, setCommandOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues gracefully
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', state.preferences.theme === 'dark');
    root.classList.toggle('light', state.preferences.theme === 'light');
    root.classList.toggle('reduced-motion', state.preferences.reducedMotion);
    root.classList.toggle('compact-mode', Boolean(state.preferences.compactMode));
    root.dataset.palette = state.preferences.accentPalette ?? 'cyan';
    root.dataset.layout = state.preferences.layoutStyle ?? 'sidebar';
    root.dataset.card = state.preferences.cardStyle ?? 'glass';
    root.dataset.corners = state.preferences.cornerStyle ?? 'rounded';
    root.dataset.atmosphere = state.preferences.atmosphereStyle ?? 'aurora';
    root.dataset.blur = state.preferences.blurIntensity ?? 'medium';
    root.dataset.font = state.preferences.fontPair ?? 'editorial';
    root.classList.toggle('glow-borders', Boolean(state.preferences.glowBorders));
    root.lang = state.preferences.language ?? 'en';
    const scale = state.preferences.fontScale ?? 'default';
    root.style.fontSize = scale === 'small' ? '14.5px' : scale === 'large' ? '17.5px' : '';
  }, [
    state.preferences.theme,
    state.preferences.reducedMotion,
    state.preferences.accentPalette,
    state.preferences.layoutStyle,
    state.preferences.cardStyle,
    state.preferences.cornerStyle,
    state.preferences.atmosphereStyle,
    state.preferences.blurIntensity,
    state.preferences.fontPair,
    state.preferences.glowBorders,
    state.preferences.language,
    state.preferences.compactMode,
    state.preferences.fontScale,
  ]);

  const notify = useCallback((title: string, tone: ToastMessage['tone'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const speakTimerRef = useRef<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Pre-warm system speech voices so the very first click picks the right gender/profile.
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length) voicesRef.current = list;
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    setIsSpeaking(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakText = useCallback(
    (text: string, opts?: { force?: boolean; voiceId?: string }) => {
      if (!opts?.force && !state.voice.voiceOutputEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

      const synth = window.speechSynthesis;
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
        speakTimerRef.current = null;
      }

      const wasBusy = synth.speaking || synth.pending;
      synth.cancel();

      const runSpeak = () => {
        const available = synth.getVoices();
        const voices = available.length ? available : voicesRef.current;
        if (available.length) voicesRef.current = available;

        const profile = getVoiceProfile(opts?.voiceId ?? state.voice.selectedVoice);
        const locale = getLocale(state.preferences.language);
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = Math.max(0.6, Math.min(1.8, state.voice.speakingRate * profile.rateMultiplier));
        utter.pitch = profile.pitch;
        utter.lang = locale;
        const match = pickSpeechVoice(profile, locale, voices);
        if (match) {
          utter.voice = match;
          utter.lang = match.lang || locale;
        }
        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        synth.speak(utter);
      };

      const hasVoicesNow = synth.getVoices().length > 0 || voicesRef.current.length > 0;
      if (!hasVoicesNow) {
        let done = false;
        const once = () => {
          if (done) return;
          done = true;
          synth.removeEventListener('voiceschanged', once);
          runSpeak();
        };
        synth.addEventListener('voiceschanged', once);
        speakTimerRef.current = window.setTimeout(once, 250);
        return;
      }

      // Brief delay after cancel() prevents Chromium from reusing the previous voice.
      speakTimerRef.current = window.setTimeout(runSpeak, wasBusy ? 35 : 0);
    },
    [state.voice, state.preferences.language]
  );

  // Activities
  const addActivity = useCallback(
    (act: Omit<Activity, 'id'>) => {
      setState((prev) => ({
        ...prev,
        activities: [...prev.activities, { ...act, id: uid('act') }].sort((a, b) =>
          a.startTime.localeCompare(b.startTime)
        ),
      }));
      notify(`Logged "${act.title}"`);
    },
    [notify]
  );

  const updateActivityStatus = useCallback(
    (id: string, status: Activity['status']) => {
      setState((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => (a.id === id ? { ...a, status } : a)),
      }));
      notify(`Activity marked ${status}`, 'info');
    },
    [notify]
  );

  const deleteActivity = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        activities: prev.activities.filter((a) => a.id !== id),
      }));
      notify('Activity removed', 'info');
    },
    [notify]
  );

  // Academics
  const addSubject = useCallback(
    (s: Omit<AcademicSubject, 'id' | 'loggedHoursThisWeek' | 'topics'>) => {
      setState((prev) => ({
        ...prev,
        subjects: [
          ...prev.subjects,
          { ...s, id: uid('sub'), loggedHoursThisWeek: 0, topics: [] },
        ],
      }));
      notify(`Added subject: ${s.name}`);
    },
    [notify]
  );

  const addStudySession = useCallback(
    (s: Omit<StudySession, 'id'>) => {
      setState((prev) => ({
        ...prev,
        studySessions: [{ ...s, id: uid('ss') }, ...prev.studySessions],
        subjects: prev.subjects.map((sub) =>
          sub.id === s.subjectId
            ? { ...sub, loggedHoursThisWeek: Number((sub.loggedHoursThisWeek + s.actualMin / 60).toFixed(1)) }
            : sub
        ),
      }));
      notify('Study session recorded');
    },
    [notify]
  );

  const cycleTopicStatus = useCallback((subjectId: string, topicId: string) => {
    const order: Array<'not_started' | 'in_progress' | 'needs_revision' | 'completed'> = [
      'not_started',
      'in_progress',
      'needs_revision',
      'completed',
    ];
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((sub) =>
        sub.id !== subjectId
          ? sub
          : {
              ...sub,
              topics: sub.topics.map((t) => {
                if (t.id !== topicId) return t;
                const next = order[(order.indexOf(t.status) + 1) % order.length];
                return { ...t, status: next };
              }),
            }
      ),
    }));
  }, []);

  // Fitness
  const addWorkout = useCallback(
    (w: Omit<Workout, 'id'>) => {
      setState((prev) => ({ ...prev, workouts: [{ ...w, id: uid('wo') }, ...prev.workouts] }));
      notify(`Saved workout "${w.title}"`);
    },
    [notify]
  );

  // Nutrition
  const addMeal = useCallback(
    (m: Omit<Meal, 'id'>) => {
      setState((prev) => ({ ...prev, meals: [{ ...m, id: uid('meal') }, ...prev.meals] }));
      notify(`Logged ${m.mealType}: ${m.title}`);
    },
    [notify]
  );

  const addWater = useCallback(
    (ml: number) => {
      setState((prev) => ({ ...prev, hydrationMl: Math.max(0, prev.hydrationMl + ml) }));
      notify(`Added ${ml} ml water`);
    },
    [notify]
  );

  // Health
  const addSleepLog = useCallback(
    (s: Omit<SleepLog, 'id'>) => {
      setState((prev) => ({ ...prev, sleepLogs: [{ ...s, id: uid('sl') }, ...prev.sleepLogs] }));
      notify('Sleep entry saved');
    },
    [notify]
  );

  const addCheckIn = useCallback(
    (c: Omit<CheckIn, 'id'>) => {
      setState((prev) => ({ ...prev, checkIns: [...prev.checkIns, { ...c, id: uid('ci') }] }));
      notify('Check-in recorded');
    },
    [notify]
  );

  // Journal
  const addJournalEntry = useCallback(
    (j: Omit<JournalEntry, 'id' | 'updatedAt'>) => {
      setState((prev) => ({
        ...prev,
        journalEntries: [
          { ...j, id: uid('j'), updatedAt: new Date().toISOString() },
          ...prev.journalEntries,
        ],
      }));
      notify('Journal entry saved privately');
    },
    [notify]
  );

  const toggleJournalAiAccess = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((j) =>
        j.id === id ? { ...j, allowAiRead: !j.allowAiRead } : j
      ),
    }));
  }, []);

  const deleteJournalEntry = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.filter((j) => j.id !== id),
      }));
      notify('Entry deleted', 'info');
    },
    [notify]
  );

  // Relationships
  const addPerson = useCallback(
    (p: Omit<Person, 'id'>) => {
      setState((prev) => ({ ...prev, people: [{ ...p, id: uid('p') }, ...prev.people] }));
      notify(`Added ${p.name}`);
    },
    [notify]
  );

  const addInteraction = useCallback(
    (i: Omit<Interaction, 'id'>) => {
      setState((prev) => ({
        ...prev,
        interactions: [{ ...i, id: uid('int') }, ...prev.interactions],
        people: prev.people.map((p) =>
          p.id === i.personId ? { ...p, lastInteraction: i.date } : p
        ),
      }));
      notify('Interaction recorded');
    },
    [notify]
  );

  // Goals & Tasks
  const addGoal = useCallback(
    (g: Omit<Goal, 'id'>) => {
      setState((prev) => ({ ...prev, goals: [{ ...g, id: uid('g') }, ...prev.goals] }));
      notify(`Goal created: ${g.title}`);
    },
    [notify]
  );

  const toggleMilestone = useCallback((goalId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const milestones = g.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        );
        const pct = milestones.length
          ? Math.round((milestones.filter((m) => m.completed).length / milestones.length) * 100)
          : g.progressPct;
        return { ...g, milestones, progressPct: pct };
      }),
    }));
  }, []);

  const addTask = useCallback(
    (t: Omit<TaskItem, 'id'>) => {
      setState((prev) => ({ ...prev, tasks: [{ ...t, id: uid('tk') }, ...prev.tasks] }));
      notify(`Task added: ${t.title}`);
    },
    [notify]
  );

  const toggleTaskComplete = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, status: t.status === 'completed' ? 'todo' : 'completed' } : t
      ),
    }));
  }, []);

  // AI Companion (supports local_brain, lazy WebLLM, and optional self-hosted Ollama)
  const sendAiMessage = useCallback(
    (content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      // Extract & learn recurring conversation keywords for personal intelligence
      void learnKeywordsFromMessage(trimmed);
      const fullContext = buildFullAppContext(state);
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userMsg: AiMessage = {
        id: uid('msg'),
        role: 'user',
        content: trimmed,
        timestamp: nowTime,
      };
      const { reply: localReply, contextUsed } = buildLocalAiReply(trimmed, state);
      const aiMsgId = uid('msg');
      const engine = state.preferences.aiEngine ?? 'local_brain';
      const useWebLlm = engine === 'webllm' && getWebLlmState().status === 'ready';
      const useOllama = engine === 'ollama';

      const initialContent = useWebLlm || useOllama ? '__TYPING__' : localReply;

      const aiMsg: AiMessage = {
        id: aiMsgId,
        role: 'assistant',
        content: initialContent,
        timestamp: nowTime,
        contextUsed: useWebLlm ? [...contextUsed, 'webllm'] : useOllama ? [...contextUsed, 'ollama'] : contextUsed,
      };
      setState((prev) => ({ ...prev, messages: [...prev.messages, userMsg, aiMsg] }));

      if (!useWebLlm && !useOllama) {
        if (state.voice.voiceOutputEnabled && state.voice.autoSpeakResponses) {
          speakText(localReply);
        }
        return;
      }

      const replaceReply = (finalText: string) => {
        setState((prev) => ({
          ...prev,
          messages: prev.messages.map((m) => (m.id === aiMsgId ? { ...m, content: finalText } : m)),
        }));
        if (state.voice.voiceOutputEnabled && state.voice.autoSpeakResponses) {
          speakText(finalText);
        }
      };

      if (useWebLlm) {
        void generateWebLlmReply(trimmed, fullContext, {
          tone: state.preferences.aiTone,
          verbosity: state.preferences.aiVerbosity,
        }).then((llmReply) => {
          replaceReply(llmReply || localReply);
        });
        return;
      }

      if (useOllama) {
        void fetch(apiUrl('/api/ai/chat'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            contextSummary: fullContext,
            tone: state.preferences.aiTone,
            verbosity: state.preferences.aiVerbosity ?? 'balanced',
            ollamaUrl: state.preferences.ollamaUrl || undefined,
            allowedScopes: contextUsed,
          }),
          signal: AbortSignal.timeout(32000),
        })
          .then(async (res) => {
            if (!res.ok) throw new Error('Backend unavailable');
            const data = (await res.json()) as { reply?: string | null };
            replaceReply(data.reply?.trim() || localReply);
          })
          .catch(() => {
            replaceReply(localReply);
          });
      }
    },
    [state, speakText]
  );

  const addMemory = useCallback(
    (m: Omit<AiMemory, 'id' | 'updatedAt'>) => {
      setState((prev) => ({
        ...prev,
        memories: [{ ...m, id: uid('mem'), updatedAt: todayISO() }, ...prev.memories],
      }));
      notify('Memory saved');
    },
    [notify]
  );

  const confirmMemory = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        memories: prev.memories.map((m) =>
          m.id === id ? { ...m, confirmationStatus: 'confirmed', sourceType: 'user_confirmed' } : m
        ),
      }));
      notify('Memory confirmed');
    },
    [notify]
  );

  const deleteMemory = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, memories: prev.memories.filter((m) => m.id !== id) }));
      notify('Memory deleted', 'info');
    },
    [notify]
  );

  // Settings & Voice
  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setState((prev) => ({ ...prev, preferences: { ...prev.preferences, ...patch } }));
  }, []);

  const updateConsent = useCallback(
    (key: keyof UserPreferences['consents'], value: boolean) => {
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          consents: { ...prev.preferences.consents, [key]: value },
        },
      }));
      notify('AI context permission updated', 'info');
    },
    [notify]
  );

  const updateVoice = useCallback((patch: Partial<VoicePreferences>) => {
    setState((prev) => ({ ...prev, voice: { ...prev.voice, ...patch } }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(INITIAL_EMPTY_STATE);
    notify('All data cleared', 'info');
  }, [notify]);

  const importFullState = useCallback(
    (data: LifelineState) => {
      if (!data || !data.preferences || !Array.isArray(data.activities)) {
        notify('Invalid backup file format', 'warning');
        return;
      }
      setState({
        ...INITIAL_EMPTY_STATE,
        ...data,
        isDemoData: false,
        preferences: {
          ...INITIAL_EMPTY_STATE.preferences,
          ...data.preferences,
        },
        voice: {
          ...INITIAL_EMPTY_STATE.voice,
          ...(data.voice ?? {}),
        },
      });
      notify('Backup restored successfully');
    },
    [notify]
  );

  const completeAuth = useCallback(
    (
      email: string,
      displayName?: string,
      opts?: { token?: string; onboardingCompleted?: boolean; preferences?: Partial<UserPreferences>; avatarUrl?: string | null }
    ) => {
      const normalized = email.trim().toLowerCase();
      try {
        localStorage.setItem(AUTH_KEY, 'true');
        if (opts?.token) localStorage.setItem(TOKEN_KEY, opts.token);
      } catch {
        // ignore storage restrictions
      }

      const isDifferentUser = state.preferences.email.trim().toLowerCase() !== normalized;
      if (isDifferentUser) {
        try {
          localStorage.removeItem('lifeline_local_brain_v1');
        } catch {
          // ignore
        }
      }

      const base = isDifferentUser ? INITIAL_EMPTY_STATE : state;
      const doneOnboarding = Boolean(opts?.onboardingCompleted);

      setIsAuthenticated(true);
      setActiveRoute('overview');
      setState({
        ...base,
        isDemoData: false,
        preferences: {
          ...base.preferences,
          ...(opts?.preferences ?? {}),
          email: normalized,
          displayName: displayName?.trim() || opts?.preferences?.displayName || base.preferences.displayName,
          avatarUrl: opts?.avatarUrl ?? base.preferences.avatarUrl ?? null,
          onboardingCompleted: doneOnboarding,
          security: {
            ...base.preferences.security,
            lastSignedInAt: new Date().toISOString(),
          },
        },
      });
      if (!doneOnboarding) {
        setAppView('onboarding');
      } else {
        setAppView('app');
        notify('Welcome back to LIFELINE');
      }
    },
    [notify, state]
  );

  const completeOnboarding = useCallback(
    (patch: Partial<UserPreferences>) => {
      const nextPrefs = {
        ...state.preferences,
        ...patch,
        onboardingCompleted: true,
      };
      setState((prev) => ({
        ...prev,
        isDemoData: false,
        preferences: {
          ...prev.preferences,
          ...patch,
          onboardingCompleted: true,
        },
      }));
      // Sync completed onboarding details into Neon Postgres
      try {
        const token = localStorage.getItem(TOKEN_KEY);
        if (token) {
          void fetch(apiUrl('/api/profile/sync'), {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ preferences: nextPrefs }),
          });
        }
      } catch {
        // Non-fatal: still persisted locally
      }
      setActiveRoute('overview');
      setAppView('app');
      notify('Your LIFELINE is ready');
    },
    [notify, state.preferences]
  );

  // Automatically sync preference changes to Neon when signed in with a real JWT
  useEffect(() => {
    if (!isAuthenticated) return;
    let token: string | null = null;
    try {
      token = localStorage.getItem(TOKEN_KEY);
    } catch {
      return;
    }
    if (!token) return;
    const t = window.setTimeout(() => {
      void fetch(apiUrl('/api/profile/sync'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ preferences: state.preferences }),
      }).catch(() => undefined);
    }, 600);
    return () => window.clearTimeout(t);
  }, [isAuthenticated, state.preferences]);

  const signOut = useCallback(() => {
    try {
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('lifeline_local_brain_v1');
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
    setState(INITIAL_EMPTY_STATE);
    setAppView('landing');
    notify('Signed out safely', 'info');
  }, [notify]);

  const enableMfa = useCallback(
    (secret: string, recoveryCodes: string[]) => {
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          security: {
            ...prev.preferences.security,
            mfaEnabled: true,
            mfaSecret: secret,
            recoveryCodes,
          },
        },
      }));
      notify('MFA enabled for your account');
    },
    [notify]
  );

  const disableMfa = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        security: {
          ...prev.preferences.security,
          mfaEnabled: false,
          mfaSecret: null,
          recoveryCodes: [],
        },
      },
    }));
    notify('MFA disabled', 'info');
  }, [notify]);

  return (
    <LifelineContext.Provider
      value={{
        state,
        appView,
        setAppView,
        isAuthenticated,
        completeAuth,
        completeOnboarding,
        signOut,
        enableMfa,
        disableMfa,
        activeRoute,
        setActiveRoute,
        commandOpen,
        setCommandOpen,
        quickCaptureOpen,
        setQuickCaptureOpen,
        toasts,
        notify,
        addActivity,
        updateActivityStatus,
        deleteActivity,
        addSubject,
        addStudySession,
        cycleTopicStatus,
        addWorkout,
        addMeal,
        addWater,
        addSleepLog,
        addCheckIn,
        addJournalEntry,
        toggleJournalAiAccess,
        deleteJournalEntry,
        addPerson,
        addInteraction,
        addGoal,
        toggleMilestone,
        addTask,
        toggleTaskComplete,
        sendAiMessage,
        addMemory,
        confirmMemory,
        deleteMemory,
        updatePreferences,
        updateConsent,
        updateVoice,
        speakText,
        stopSpeaking,
        isSpeaking,
        resetDemoData,
        importFullState,
      }}
    >
      {children}
    </LifelineContext.Provider>
  );
}

export function useLifeline() {
  const ctx = useContext(LifelineContext);
  if (!ctx) throw new Error('useLifeline must be used inside LifelineProvider');
  return ctx;
}
