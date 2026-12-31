import React, { useState } from 'react';
import {
  Check,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';

const QUICK_PROMPTS = [
  'I wasted most of my afternoon gaming.',
  'I feel unmotivated today.',
  'How productive was my week?',
  'Which subject needs more attention?',
];

export function CompanionPage() {
  const {
    state,
    sendAiMessage,
    confirmMemory,
    deleteMemory,
    speakText,
    stopSpeaking,
    notify,
  } = useLifeline();

  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;
    sendAiMessage(input);
    setInput('');
  };

  // Microphone permission requested ONLY on explicit click
  const toggleMic = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      notify('Browser speech recognition is unavailable here. Text chat works fully.', 'info');
      return;
    }

    if (listening) {
      setListening(false);
      return;
    }

    try {
      const rec = new (SpeechRec as new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      })();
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[72vh]">
      {/* Chat Workspace */}
      <div className="lg:col-span-8 lifeline-card flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-cyan/15 border border-cyan/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-cyan" />
            </div>
            <div>
              <div className="text-sm font-semibold">LIFELINE Companion</div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Text-first · Voice output {state.voice.voiceOutputEnabled ? 'enabled' : 'OFF (default)'}
              </div>
            </div>
          </div>
          {state.voice.voiceOutputEnabled && (
            <button onClick={stopSpeaking} className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1">
              <VolumeX className="w-3.5 h-3.5" /> Stop Audio
            </button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {state.messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-cyan/15 border border-cyan/30 text-[var(--text-primary)]'
                    : 'bg-white/[0.04] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                }`}
              >
                <p>{msg.content}</p>
                <div className="flex items-center justify-between gap-3 mt-2 pt-1.5 border-t border-white/5 text-[10px] font-mono text-[var(--text-muted)]">
                  <span>
                    {msg.timestamp}
                    {msg.contextUsed && msg.contextUsed.length > 0 && ` · context: ${msg.contextUsed.join(', ')}`}
                  </span>
                  {msg.role === 'assistant' && state.voice.voiceOutputEnabled && (
                    <button
                      onClick={() => speakText(msg.content)}
                      className="text-cyan hover:underline inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3" /> Speak
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Prompts & Composer */}
        <div className="p-4 border-t border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => sendAiMessage(q)}
                className="text-[11px] px-3 py-1.5 rounded-full bg-white/[0.035] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-cyan/30 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMic}
              title="Voice input (requests microphone only on click)"
              className={`p-2.5 rounded-xl border transition-colors ${
                listening
                  ? 'bg-cyan/20 border-cyan text-cyan animate-pulse'
                  : 'border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Share what's on your mind…"
              className="lifeline-input flex-1"
            />
            <button type="submit" className="lifeline-btn-primary py-2.5 px-4">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Transparent Memory Inspector */}
      <aside className="lg:col-span-4 lifeline-card p-5 space-y-4">
        <div>
          <h3 className="font-display font-semibold text-base">AI Memory Controls</h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Inspect, confirm, or delete memories. Inferences are never treated as confirmed facts without your approval.
          </p>
        </div>

        <div className="space-y-3">
          {state.memories.map((mem) => (
            <div key={mem.id} className="p-3.5 rounded-xl bg-white/[0.025] border border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                <span className="text-violet">{mem.memoryType}</span>
                <span
                  className={`px-2 py-0.5 rounded-full ${
                    mem.confirmationStatus === 'confirmed'
                      ? 'bg-mint/15 text-mint'
                      : 'bg-amber/15 text-amber'
                  }`}
                >
                  {mem.confirmationStatus}
                </span>
              </div>
              <p className="text-xs leading-relaxed">{mem.content}</p>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  source: {mem.sourceType.replace('_', ' ')}
                </span>
                <div className="flex gap-1">
                  {mem.confirmationStatus !== 'confirmed' && (
                    <button
                      onClick={() => confirmMemory(mem.id)}
                      className="p-1.5 rounded-lg bg-mint/10 text-mint hover:bg-mint/20"
                      title="Confirm observation"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteMemory(mem.id)}
                    className="p-1.5 rounded-lg hover:bg-white/5 text-[var(--text-muted)] hover:text-amber"
                    title="Delete memory"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
