import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ThumbsDown, ThumbsUp, Volume2, X } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { recordInsightFeedback, runLocalBrain } from '@/lib/localBrain';
import { intelligenceIdb, recordFeedbackEvent } from '@/lib/intelligence';
import { learnQuietHours } from '@/lib/intelligence/predictionEngine';
import { getHourInTimezone, getTranslations } from '@/lib/i18n';
import { getSafeOrbPosition } from '@/components/AiOrb';
import '@/components/lifeline-glass.css';

const SEEN_KEY = 'lifeline_brain_last_popup_sig';

/* Drops statistics such as "(3 of 5 days)", "r=0.62" or "~80%" so the note reads like a sentence */
const plain = (text: string) =>
  text
    .replace(/\s*\([^)]*[\d=%][^)]*\)/g, '')
    .replace(/,?\s*\b(r|n|p)\s*=\s*-?\d*\.?\d+/gi, '')
    .replace(/~\s*(?=\d)/g, 'about ')
    .replace(/\s{2,}/g, ' ')
    .trim();

const moodFor = (energy: number) =>
  energy < 4 ? { word: 'Running low', tip: 'Keep it gentle. One small task is plenty.', bars: 1 }
  : energy < 6 ? { word: 'Steady', tip: 'Start with something light and build from there.', bars: 2 }
  : energy < 8 ? { word: 'Good', tip: 'A nice window for focused work.', bars: 3 }
  : { word: 'High', tip: 'Take on the thing that needs you most.', bars: 4 };

/* A small glass companion: it floats, blinks, and its mouth follows the mood & live speech */
function BrainAvatar({ energy, happy, speaking, sharedLayout }: { energy: number | null; happy: boolean; speaking: boolean; sharedLayout: boolean }) {
  const mouth = happy ? 'M23 39q9 11 18 0' : energy !== null && energy < 5 ? 'M25 43q7-4 14 0' : 'M25 40q7 6 14 0';
  return (
    <motion.div
      aria-hidden="true"
      layoutId={sharedLayout ? 'lifeline-buddy-avatar' : undefined}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      className="relative h-16 w-16 shrink-0"
      animate={{ y: speaking ? [0, -2, 0] : [0, -4, 0] }}
    >
      <motion.span
        className="absolute -inset-1 rounded-full blur-md"
        style={{
          background:
            'conic-gradient(rgb(var(--accent-cyan) / 0.55), rgb(var(--accent-cyan)), rgb(var(--accent-sky)), rgb(var(--accent-mint)), rgb(var(--accent-cyan) / 0.55))',
        }}
        animate={{ rotate: 360, scale: speaking ? [1, 1.16, 1] : 1, opacity: speaking ? [0.65, 0.95, 0.65] : 0.6 }}
        transition={{
          rotate: { duration: speaking ? 3 : 8, repeat: Infinity, ease: 'linear' },
          scale: { duration: 0.45, repeat: speaking ? Infinity : 0, ease: 'easeInOut' },
          opacity: { duration: 0.45, repeat: speaking ? Infinity : 0, ease: 'easeInOut' },
        }}
      />
      <svg viewBox="0 0 64 64" className="relative h-full w-full">
        <defs>
          <linearGradient id="bp-face" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgb(var(--accent-cyan))" stopOpacity="0.65" />
            <stop offset="55%" stopColor="rgb(var(--accent-cyan))" />
            <stop offset="100%" stopColor="rgb(var(--accent-sky))" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill="url(#bp-face)" stroke="#ffffffaa" />
        <ellipse cx="22" cy="15" rx="11" ry="6" fill="#fff" opacity="0.58" transform="rotate(-28 22 15)" />
        {[23, 41].map((x) => (
          <motion.ellipse key={x} cx={x} cy="30" rx="3.4" fill="#0b1220" fillOpacity="0.88" initial={{ ry: 4.6 }} animate={{ ry: [4.6, 4.6, 0.5, 4.6] }} transition={{ duration: 4, times: [0, 0.9, 0.95, 1], repeat: Infinity }} />
        ))}
        {speaking ? (
          <motion.ellipse cx="32" cy="42" rx="6.2" fill="#0b1220" fillOpacity="0.88" initial={{ ry: 2 }} animate={{ ry: [1.5, 6.2, 2.4, 5.2, 1.8] }} transition={{ duration: 0.48, repeat: Infinity, ease: 'easeInOut' }} />
        ) : (
          <motion.path initial={false} animate={{ d: mouth }} fill="none" stroke="#0b1220" strokeOpacity="0.88" strokeWidth="3" strokeLinecap="round" />
        )}
      </svg>
    </motion.div>
  );
}

export function BrainPulsePopup() {
  const { state, appView, setActiveRoute, speakText, stopSpeaking, isSpeaking } = useLifeline();
  const proactivity = state.preferences.aiProactivity ?? 'gentle';
  const speakEnabled = Boolean(state.voice.voiceOutputEnabled && state.voice.speakBrainUpdates);

  const [rev, setRev] = useState(0);
  const [open, setOpen] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<'helpful' | 'dismissed' | null>(null);
  const [quietHours, setQuietHours] = useState<number[]>([]);
  const lastShownSigRef = useRef<string | null>(null);

  useEffect(() => {
    intelligenceIdb.getAllFeedback().then((rows) => setQuietHours(learnQuietHours(rows))).catch(() => undefined);
  }, [rev]);

  const brain = useMemo(() => runLocalBrain(state), [state, rev]);
  const insight = brain.topInsight;

  useEffect(() => {
    if (appView !== 'app') {
      setOpen(false);
      return;
    }
    if (proactivity === 'on_demand') return;
    if (quietHours.includes(new Date().getHours())) return;

    const sig = brain.updateSignature;
    let storedSig: string | null = null;
    try {
      storedSig = sessionStorage.getItem(SEEN_KEY);
    } catch {
      // ignore storage errors
    }

    const isInitialOpen = lastShownSigRef.current === null;
    const isNewDiscovery = sig !== lastShownSigRef.current && sig !== storedSig;

    // Gentle: pop once on entering, then only on new discoveries. Active: every new signature.
    const shouldPop = isInitialOpen ? storedSig !== sig || proactivity === 'active' : isNewDiscovery;
    if (!shouldPop) return;

    const timer = window.setTimeout(() => {
      lastShownSigRef.current = sig;
      try {
        sessionStorage.setItem(SEEN_KEY, sig);
      } catch {
        // ignore
      }
      setFeedbackSent(null);
      setOpen(true);
    }, isInitialOpen ? 1100 : 450);

    return () => window.clearTimeout(timer);
  }, [appView, brain.updateSignature, proactivity, quietHours]);

  useEffect(() => {
    const onShow = () => {
      setFeedbackSent(null);
      setRev((r) => r + 1);
      setOpen(true);
    };
    window.addEventListener('lifeline:show-brain-popup', onShow);
    return () => window.removeEventListener('lifeline:show-brain-popup', onShow);
  }, []);

  const handleClose = () => {
    stopSpeaking();
    setOpen(false);
  };

  const handleFeedback = (verdict: 'helpful' | 'dismissed') => {
    stopSpeaking();
    recordInsightFeedback(insight.id, insight.category, verdict);
    void recordFeedbackEvent(insight.id, insight.category, verdict);
    setFeedbackSent(verdict);
    setRev((r) => r + 1);
    window.setTimeout(() => setOpen(false), 900);
  };

  const badgeText =
    brain.confidenceLabel === 'personalized' ? 'Tuned to you' : brain.confidenceLabel === 'warming_up' ? 'Getting to know you' : 'Still learning your rhythm';

  const t = getTranslations(state.preferences.language);
  const hour = getHourInTimezone(new Date(), state.preferences.timezone);
  const rawHello = hour < 12 ? t.goodMorning : hour < 17 ? t.goodAfternoon : t.goodEvening;
  const hello = rawHello.replace(/[,،、]\s*$/, '');
  const energy = brain.predictedEnergy;
  const mood = energy !== null ? moodFor(energy) : null;

  const forSpeech = (s: string) =>
    s
      .replace(/[↔⇄]/g, ' and ')
      .replace(/[→⇒]/g, ' to ')
      .replace(/[–—]/g, ' to ')
      .replace(/·/g, ', ')
      .replace(/&/g, ' and ')
      .replace(/\s{2,}/g, ' ')
      .trim();

  const spokenText = forSpeech(
    `${hello}, ${state.preferences.displayName}. ${plain(insight.title)}. ${plain(insight.message)}${mood ? ` Expected energy is ${mood.word}. ${mood.tip}` : ''}`,
  );

  const lastSpokenRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open || appView !== 'app' || feedbackSent) {
      lastSpokenRef.current = null;
      return;
    }
    if (!speakEnabled) return;
    const key = `${insight.id}:${rev}`;
    if (lastSpokenRef.current === key) return;
    lastSpokenRef.current = key;
    speakText(spokenText);
  }, [open, appView, feedbackSent, speakEnabled, insight.id, rev, spokenText, speakText]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('lifeline:brain-popup-state', { detail: { open: open && appView === 'app' } }));
  }, [open, appView]);

  const connectToOrb = Boolean(state.preferences.aiOrbVisible && (state.preferences.aiOrbConnectPopup ?? true));
  const useSharedBuddy = connectToOrb && (state.preferences.aiOrbStyle ?? 'classic') === 'companion';
  const orbPos = getSafeOrbPosition(state.preferences.aiOrbPosition, state.preferences.layoutStyle);
  const popupPosClass = connectToOrb
    ? {
        'bottom-right': 'bottom-[8.75rem] lg:bottom-[5.5rem] left-3 right-3 sm:left-auto sm:right-5 sm:w-[372px]',
        'bottom-left': 'bottom-[8.75rem] lg:bottom-[5.5rem] left-3 right-3 sm:right-auto sm:left-5 sm:w-[372px]',
        'top-right': 'top-[8.75rem] left-3 right-3 sm:left-auto sm:right-5 sm:w-[372px]',
        'top-left': 'top-[8.75rem] left-3 right-3 sm:right-auto sm:left-5 sm:w-[372px]',
      }[orbPos]
    : 'top-[4.75rem] left-3 right-3 sm:left-auto sm:right-5 sm:w-[372px]';
  const originMap = { 'bottom-right': 'bottom right', 'bottom-left': 'bottom left', 'top-right': 'top right', 'top-left': 'top left' } as const;
  const origin = connectToOrb ? originMap[orbPos] : 'top right';
  const initX = connectToOrb ? (orbPos.includes('left') ? -24 : 24) : 60;
  const initY = connectToOrb ? (orbPos.includes('bottom') ? 28 : -24) : -10;

  return (
    <AnimatePresence>
      {open && appView === 'app' && (
        <motion.aside
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, x: initX, y: initY, scale: connectToOrb ? 0.55 : 0.9 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={{ opacity: 0, x: initX * 0.8, y: initY * 0.8, scale: connectToOrb ? 0.6 : 0.94 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          style={{ transformOrigin: origin }}
          className={`ll-ui fixed z-[45] text-[var(--text-primary)] ${popupPosClass}`}
        >
          <div className="lifeline-glass ll-modal relative max-h-[calc(100svh-10.5rem)] overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-5 text-[var(--text-primary)]">
            <motion.span
              aria-hidden="true"
              className="absolute inset-x-8 top-0 h-px"
              style={{
                background:
                  'linear-gradient(to right, transparent, rgb(var(--accent-cyan)), transparent)',
              }}
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 3, repeat: Infinity }}
            />
            <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-cyan/20 blur-3xl" />
            <div className="absolute right-3 top-3 z-10 flex items-center gap-1">
              <button type="button" onClick={() => speakText(spokenText, { force: true })} aria-label="Read life update aloud" title="Read aloud" className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--text-primary)]/[0.08] hover:text-cyan transition-colors">
                <Volume2 className="h-4 w-4" />
              </button>
              <button type="button" onClick={handleClose} aria-label="Close life update" className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--text-primary)]/[0.08] hover:text-[var(--text-primary)]">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Who is speaking */}
            <div className="relative flex items-center gap-4 pr-14">
              <BrainAvatar energy={energy} happy={feedbackSent === 'helpful'} speaking={isSpeaking} sharedLayout={useSharedBuddy} />
              <div className="min-w-0">
                <p className="font-hero text-base font-extrabold leading-tight text-[var(--text-primary)]">{hello}, {state.preferences.displayName}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{badgeText}</p>
              </div>
            </div>

            {feedbackSent ? (
              <p className="relative mt-4 rounded-2xl rounded-tl-md border border-cyan/30 bg-cyan/10 px-4 py-3 text-sm text-[var(--text-primary)]">
                {feedbackSent === 'helpful' ? 'Noted. I will prioritise tips like this.' : 'Got it. I will show fewer tips like this.'}
              </p>
            ) : (
              <>
                <div className="relative mt-4 rounded-3xl rounded-tl-md border border-cyan/25 bg-[var(--text-primary)]/[0.03] px-4 py-4">
                  <h4 className="font-hero text-base font-bold leading-snug text-[var(--text-primary)]">{plain(insight.title)}</h4>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                    {plain(insight.message).split(' ').map((word, i) => (
                      <motion.span key={`${insight.id}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + i * 0.03 }}>{word} </motion.span>
                    ))}
                  </p>
                </div>

                {mood && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="relative mt-3 flex items-center gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--text-primary)]/[0.03] px-4 py-3">
                    <div aria-hidden="true" className="flex h-10 items-end gap-1">
                      {[1, 2, 3, 4].map((n) => (
                        <motion.span
                          key={n}
                          initial={{ height: 4 }}
                          animate={{ height: 10 + n * 7 }}
                          transition={{ delay: 0.5 + n * 0.08, type: 'spring' }}
                          className={`w-2 rounded-full ${n <= mood.bars ? '' : 'bg-[var(--border-subtle)]'}`}
                          style={
                            n <= mood.bars
                              ? {
                                  background:
                                    'linear-gradient(to top, rgb(var(--accent-sky)), rgb(var(--accent-cyan)))',
                                  boxShadow: '0 0 10px rgb(var(--accent-cyan) / 0.45)',
                                }
                              : undefined
                          }
                        />
                      ))}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">Expected energy: <span className="text-cyan">{mood.word}</span></p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{mood.tip}</p>
                    </div>
                  </motion.div>
                )}

                <div className="relative mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button type="button" onClick={() => handleFeedback('helpful')} className="lifeline-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-xs">
                    <ThumbsUp className="h-3.5 w-3.5" /> Helpful
                  </button>
                  <button type="button" onClick={() => handleFeedback('dismissed')} className="lifeline-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-xs">
                    <ThumbsDown className="h-3.5 w-3.5" /> Less
                  </button>
                  <button type="button" onClick={() => { stopSpeaking(); setOpen(false); setActiveRoute('companion'); }} className="lifeline-btn-primary ml-auto inline-flex items-center gap-1 px-4 py-1.5 text-xs">
                    Ask AI <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
