import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Brain, Check, Copy, Mic, MicOff, Plus, Sparkles, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { computeDailyPulse } from '@/lib/analytics';
import { formatMinutes } from '@/lib/utils';
import '@/components/lifeline-glass.css';

const FOLLOW_UPS = ['What should I do next?', 'Help me plan tonight.', 'What pattern do you see?'];
const SOURCES = [
  ['aiAccessActivities', 'Timeline'], ['aiAccessAcademics', 'Study'], ['aiAccessFitness', 'Fitness'], ['aiAccessNutrition', 'Nutrition'],
  ['aiAccessHealth', 'Health'], ['aiAccessJournal', 'Journal'], ['aiAccessRelationships', 'People'],
] as const;
const CSS = `
.cp-msg { animation: cp-in .45s cubic-bezier(.2,.9,.3,1) both; }
.cp-orb { background: var(--brand-orb-grad); animation: cp-spin 9s linear infinite, cp-morph 7s ease-in-out infinite; }
html.light .cp-orb { box-shadow: 0 16px 40px -14px rgb(var(--accent-cyan) / 0.45); }
.cp-dot { animation: cp-dot 1.1s ease-in-out infinite; }
@keyframes cp-in { from { opacity:0; transform:translateY(14px); } }
@keyframes cp-spin { to { rotate:360deg; } }
@keyframes cp-morph { 0%,100% { border-radius:42% 58% 55% 45%; } 50% { border-radius:58% 42% 40% 60%; } }
@keyframes cp-dot { 50% { opacity:.25; transform:translateY(-4px); } }
.cp-still * { animation:none!important; }
@media (prefers-reduced-motion:reduce) { .cp-msg,.cp-orb,.cp-dot { animation:none!important; } }
`;

const QUICK_PROMPTS = [
  ['Reset my afternoon', 'I wasted most of my afternoon gaming.'],
  ['Low motivation', 'I feel unmotivated today.'],
  ['Review my week', 'How productive was my week?'],
  ['Study priorities', 'Which subject needs more attention?'],
];

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
};

const CHAT_KEY = 'lifeline-chat-start'; // id of the last message before the current chat

const iconBtn = 'h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/[0.07] transition-colors';

export function CompanionPage() {
  const { state, sendAiMessage, confirmMemory, deleteMemory, speakText, stopSpeaking, notify } = useLifeline();
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const recognition = useRef<Recognition | null>(null);

  const [away, setAway] = useState(false);
  const pulse = computeDailyPulse(state);
  const toBottom = () => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const signals = [
    ['Sleep', pulse.sleepMinutes ? formatMinutes(pulse.sleepMinutes) : 'Not logged'],
    ['Energy', pulse.energyScore !== null ? `${pulse.energyScore}/10` : 'Not logged'],
    ['Mood', pulse.moodScore !== null ? `${pulse.moodScore}/10` : 'Not logged'],
    ['Blocks done', `${pulse.completedActivities}/${pulse.totalActivities}`],
  ];
  const [startAfter, setStartAfter] = useState(() => {
    try { return localStorage.getItem(CHAT_KEY) ?? ''; } catch { return ''; }
  });
  const messages = state.messages.slice(state.messages.findIndex((m) => String(m.id) === startAfter) + 1);
  const hasEarlier = messages.length < state.messages.length;
  const isNew = !messages.some((m) => m.role === 'user');
  const last = messages[messages.length - 1];

  const openFrom = (id: string) => {
    setStartAfter(id);
    try { localStorage.setItem(CHAT_KEY, id); } catch { /* storage blocked: lasts until reload */ }
  };
  const newChat = () => {
    const previous = state.messages[state.messages.length - 1];
    if (previous) openFrom(String(previous.id));
    setInput('');
    stopSpeaking();
    field.current?.focus();
  };
  const pending = state.memories.filter((m) => m.confirmationStatus !== 'confirmed').length;

  // Keep the newest message in view
  useEffect(() => {
    const el = scroller.current;
    if (el && !isNew) el.scrollTo({ top: el.scrollHeight, behavior: state.preferences.reducedMotion ? 'auto' : 'smooth' });
  }, [messages.length, isNew, state.preferences.reducedMotion]);

  // Grow the composer with its text
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  useEffect(() => () => recognition.current?.stop(), []);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;
    sendAiMessage(input);
    setInput('');
  };

  // Microphone permission is requested only on an explicit click
  const toggleMic = () => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      notify('Browser speech recognition is unavailable here. Text chat works fully.', 'info');
      return;
    }
    if (listening) {
      recognition.current?.stop();
      setListening(false);
      return;
    }
    try {
      const rec = new SpeechRec();
      recognition.current = rec;
      rec.lang = state.voice.preferredLanguage;
      rec.interimResults = false;
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript ?? '';
        if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      rec.onerror = () => {
        setListening(false);
        notify('Microphone access was not granted or encountered an error.', 'warning');
      };
      rec.onend = () => setListening(false);
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => notify('Copied to clipboard', 'info'),
      () => notify('Could not copy the message.', 'warning'),
    );
  };

  return (
    <div className={`ll-ui flex gap-4 max-lg:fixed max-lg:inset-x-0 max-lg:top-16 max-lg:bottom-[4.75rem] max-lg:z-20 max-lg:bg-[var(--bg-main)] lg:relative lg:h-[calc(100svh-8.5rem)] lg:min-h-[26rem] ${state.preferences.reducedMotion ? 'cp-still' : ''}`}>
      <style>{CSS}</style>
      <div className="lifeline-glass relative flex flex-1 min-w-0 flex-col overflow-hidden px-3 md:px-5 pt-2 lg:pt-3 pb-2 max-lg:!rounded-none max-lg:!border-0 max-lg:![background:transparent] max-lg:!shadow-none max-lg:![backdrop-filter:none]">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-cyan/15 blur-3xl" />
      {/* Slim toolbar */}
      <div className="flex items-center justify-between pb-2 lg:pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="h-2 w-2 rounded-full bg-cyan shadow-[0_0_10px_#22d3ee]" />
          LIFELINE Companion
        </div>
        <div className="flex items-center gap-1">
          {state.voice.voiceOutputEnabled && (
            <button onClick={stopSpeaking} className={iconBtn} aria-label="Stop audio" title="Stop audio"><VolumeX className="w-4 h-4" /></button>
          )}
          <button onClick={newChat} disabled={isNew} className={`${iconBtn} border border-cyan/30 !text-cyan disabled:opacity-40`} aria-label="New chat" title="New chat">
            <Plus className="w-4 h-4" />
          </button>
          <button onClick={() => setMemoryOpen(true)} className="lifeline-btn-ghost py-1.5 px-3.5 text-xs">
            <Brain className="w-4 h-4 text-cyan" /> Memory
            {pending > 0 && (
              <span
                className="min-w-5 rounded-full px-1.5 text-[10px] font-bold"
                style={{ background: 'var(--brand-btn-grad)', color: 'var(--brand-btn-fg)' }}
              >
                {pending}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Conversation */}
      <div ref={scroller} onScroll={(e) => { const t = e.currentTarget; setAway(t.scrollHeight - t.scrollTop - t.clientHeight > 160); }} className="relative flex-1 overflow-y-auto">
        <div className={`mx-auto max-w-3xl px-1 py-4 lg:py-6 space-y-5 lg:space-y-7 ${isNew ? 'max-lg:min-h-full max-lg:flex max-lg:flex-col max-lg:justify-center' : ''}`} aria-live="polite">
          {isNew && (
            <div className="text-center pt-2 md:pt-10">
              <div aria-hidden="true" className="relative mx-auto h-20 w-20 lg:h-28 lg:w-28">
                <div className="cp-orb absolute inset-0 blur-2xl opacity-60" />
                <div className="cp-orb absolute inset-2" />
                <Sparkles className="absolute inset-0 m-auto w-8 h-8" style={{ color: 'var(--brand-btn-fg)' }} />
              </div>
              <p className="mt-6 text-sm text-[var(--text-muted)]">{hello}, {state.preferences.displayName}</p>
              <h1 className="mt-1 font-hero font-extrabold text-3xl md:text-5xl tracking-tighter">
                What’s on your{' '}
                <span
                  className="font-editorial tracking-normal bg-clip-text text-transparent pr-1"
                  style={{ backgroundImage: 'linear-gradient(95deg, var(--hero-accent-from), var(--hero-accent-to))' }}
                >
                  mind?
                </span>
              </h1>
              <div className="mt-7 hidden lg:grid grid-cols-2 gap-3 text-left">
                {QUICK_PROMPTS.map(([label, prompt]) => (
                  <button key={label} onClick={() => sendAiMessage(prompt)} className="lifeline-card p-4 text-left">
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="block mt-1 text-xs text-[var(--text-muted)]">{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasEarlier && (
            <button onClick={() => openFrom('')} className="mx-auto block text-xs text-[var(--text-muted)] hover:text-cyan underline underline-offset-4">Show earlier messages</button>
          )}

          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="cp-msg flex flex-col items-end gap-1">
                <p className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-lg border border-cyan/30 bg-gradient-to-br from-cyan/20 to-sky/10 px-5 py-3 text-[15px] leading-relaxed">{msg.content}</p>
                <span className="text-[11px] text-[var(--text-muted)]">{msg.timestamp}</span>
              </div>
            ) : (
              <div key={msg.id} className="cp-msg flex gap-3.5">
                <div
                  className="hidden sm:flex h-8 w-8 shrink-0 rounded-full items-center justify-center"
                  style={{ background: 'var(--brand-btn-grad)' }}
                >
                  <Sparkles className="w-4 h-4" style={{ color: 'var(--brand-btn-fg)' }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-7">{msg.content}</p>
                  {msg.contextUsed && msg.contextUsed.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                      Used
                      {msg.contextUsed.map((c) => <span key={c} className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5">{c}</span>)}
                    </div>
                  )}
                  <div className="mt-1 -ml-2 flex items-center">
                    <button onClick={() => copy(msg.content)} className={iconBtn} aria-label="Copy reply" title="Copy"><Copy className="w-3.5 h-3.5" /></button>
                    {state.voice.voiceOutputEnabled && (
                      <button onClick={() => speakText(msg.content)} className={iconBtn} aria-label="Speak reply" title="Speak"><Volume2 className="w-3.5 h-3.5" /></button>
                    )}
                    <span className="ml-2 text-[11px] text-[var(--text-muted)]">{msg.timestamp}</span>
                  </div>
                </div>
              </div>
            ),
          )}

          {!isNew && last?.role === 'user' && (
            <div className="flex items-center gap-1.5 sm:pl-12" aria-label="Companion is replying">
              {[0, 1, 2].map((d) => <span key={d} className="cp-dot h-2 w-2 rounded-full bg-cyan" style={{ animationDelay: `${d * 0.15}s` }} />)}
            </div>
          )}
          {!isNew && last && last.role !== 'user' && (
            <div className="cp-msg flex flex-wrap gap-2 sm:pl-12">
              {FOLLOW_UPS.map((f) => <button key={f} onClick={() => sendAiMessage(f)} className="rounded-full border border-cyan/25 bg-cyan/[0.07] px-3.5 py-1.5 text-xs hover:bg-cyan/20 transition-colors">{f}</button>)}
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="relative mx-auto w-full max-w-3xl pt-2">
        {away && !isNew && (
          <button onClick={toBottom} aria-label="Jump to latest" className="lifeline-btn-ghost absolute -top-11 left-1/2 -translate-x-1/2 h-9 w-9 !p-0 flex items-center justify-center bg-[var(--bg-surface)]"><ArrowDown className="w-4 h-4" /></button>
        )}
        {isNew && (
          <div className="lg:hidden -mx-3 mb-2 flex gap-2 overflow-x-auto px-3 pb-1 snap-x [scrollbar-width:none]">
            {QUICK_PROMPTS.map(([label, prompt]) => (
              <button key={label} onClick={() => sendAiMessage(prompt)} className="snap-start shrink-0 w-44 rounded-2xl border border-cyan/25 bg-cyan/[0.07] p-3 text-left active:scale-95 transition-transform">
                <span className="block text-sm font-semibold">{label}</span>
                <span className="mt-0.5 block text-xs text-[var(--text-muted)] line-clamp-2">{prompt}</span>
              </button>
            ))}
          </div>
        )}
        <form onSubmit={handleSend} className="lifeline-glass flex items-end gap-2 p-2">
          <button type="button" onClick={toggleMic} aria-pressed={listening} aria-label="Voice input" className={`${iconBtn} ${listening ? 'bg-cyan/20 !text-cyan animate-pulse' : ''}`}>
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <textarea
            ref={field}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia('(pointer: coarse)').matches) handleSend(e);
            }}
            placeholder="Message LIFELINE…"
            aria-label="Message"
            className="flex-1 min-w-0 resize-none bg-transparent py-2 text-base lg:text-[15px] leading-5 !outline-none placeholder:text-[var(--text-muted)]"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send"
            style={{ background: 'var(--brand-btn-grad)', color: 'var(--brand-btn-fg)' }}
            className="h-9 w-9 shrink-0 rounded-full flex items-center justify-center disabled:opacity-30 transition-opacity"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </form>
        <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]"><span className="hidden lg:inline">Enter to send, Shift + Enter for a new line. </span>Not medical advice.</p>
      </div>

      </div>

      {/* Context panel: what the companion can draw on */}
      <aside className="hidden xl:flex w-72 shrink-0 flex-col gap-4 overflow-y-auto">
        <div className="lifeline-card p-5">
          <h3 className="font-hero font-bold">Your day so far</h3>
          <dl className="mt-3 divide-y divide-[var(--border-subtle)] text-sm">
            {signals.map(([k, v]) => <div key={k} className="flex justify-between py-2.5"><dt className="text-[var(--text-muted)]">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}
          </dl>
        </div>
        <div className="lifeline-card p-5">
          <h3 className="font-hero font-bold">Allowed context</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {SOURCES.map(([key, label]) => {
              const on = state.preferences.consents[key];
              return <span key={key} className={`rounded-full border px-3 py-1 text-xs ${on ? 'border-cyan/40 bg-cyan/10 text-cyan' : 'border-[var(--border-subtle)] text-[var(--text-muted)] line-through'}`}>{label}</span>;
            })}
          </div>
          <p className="mt-3 text-xs text-[var(--text-muted)]">Change these in Settings.</p>
        </div>
      </aside>

      {/* Memory drawer */}
      {memoryOpen && (
        <div className="absolute inset-0 z-20 flex items-end lg:items-stretch justify-end bg-black/50 backdrop-blur-sm" onClick={() => setMemoryOpen(false)} onKeyDown={(e) => e.key === 'Escape' && setMemoryOpen(false)}>
          <aside role="dialog" aria-label="Memory" onClick={(e) => e.stopPropagation()} className="lifeline-glass ll-modal max-h-[85%] lg:max-h-none lg:h-full w-full lg:max-w-sm overflow-y-auto p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-hero font-bold">Memory</h3>
              <button autoFocus onClick={() => setMemoryOpen(false)} className={iconBtn} aria-label="Close memory"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-[var(--text-muted)]">Confirm or delete what the companion remembers. Nothing counts as fact without your approval.</p>
            {state.memories.length === 0 && <p className="py-8 text-center text-sm text-[var(--text-muted)]">No memories yet.</p>}
            {state.memories.map((mem) => (
              <div key={mem.id} className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.04] p-4">
                <p className="text-sm leading-relaxed">{mem.content}</p>
                <p className="mt-2 text-[11px] capitalize text-[var(--text-muted)]">{mem.memoryType} · {mem.sourceType.replace('_', ' ')} · {mem.confirmationStatus}</p>
                <div className="mt-3 flex gap-2">
                  {mem.confirmationStatus !== 'confirmed' && (
                    <button onClick={() => confirmMemory(mem.id)} className="inline-flex items-center gap-1 rounded-full bg-cyan/15 border border-cyan/30 px-3 py-1 text-xs font-semibold text-cyan"><Check className="w-3.5 h-3.5" /> Confirm</button>
                  )}
                  <button onClick={() => deleteMemory(mem.id)} className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs text-[var(--text-muted)] hover:text-amber"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                </div>
              </div>
            ))}
          </aside>
        </div>
      )}
    </div>
  );
}
