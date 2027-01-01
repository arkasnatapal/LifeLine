import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Droplets, MessageSquareText, Moon, Plus, Search, Sun } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { NAV_ITEMS } from './AppShell';

export function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    setActiveRoute,
    setQuickCaptureOpen,
    addWater,
    state,
    updatePreferences,
  } = useLifeline();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!commandOpen) setQuery('');
  }, [commandOpen]);

  const actions = [
    {
      id: 'act-capture',
      label: 'Quick Capture (Activity, Meal, Mood, Task)',
      icon: Plus,
      run: () => setQuickCaptureOpen(true),
    },
    {
      id: 'act-water',
      label: 'Log +250 ml water',
      icon: Droplets,
      run: () => addWater(250),
    },
    {
      id: 'act-ai',
      label: 'Ask LIFELINE AI Companion',
      icon: MessageSquareText,
      run: () => setActiveRoute('companion'),
    },
    {
      id: 'act-theme',
      label: `Switch to ${state.preferences.theme === 'dark' ? 'Light' : 'Dark'} mode`,
      icon: state.preferences.theme === 'dark' ? Sun : Moon,
      run: () =>
        updatePreferences({ theme: state.preferences.theme === 'dark' ? 'light' : 'dark' }),
    },
  ];

  const q = query.trim().toLowerCase();
  const filteredActions = actions.filter((a) => a.label.toLowerCase().includes(q));
  const filteredRoutes = NAV_ITEMS.filter((r) => r.label.toLowerCase().includes(q));

  return (
    <AnimatePresence>
      {commandOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="ll-ui fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-black/70 backdrop-blur-md"
          onClick={() => setCommandOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg lifeline-glass ll-modal shadow-panel overflow-hidden"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--border-subtle)]">
              <Search className="w-4 h-4 text-cyan" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && setCommandOpen(false)}
                placeholder="Jump to a space or run an action…"
                className="flex-1 bg-transparent outline-none text-sm placeholder:text-[var(--text-muted)]"
              />
              <kbd className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.07] text-[var(--text-muted)]">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-3 space-y-4">
              {filteredActions.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] text-cyan">
                    Quick Actions
                  </div>
                  <div className="space-y-1 mt-1">
                    {filteredActions.map((a) => {
                      const Icon = a.icon;
                      return (
                        <button
                          key={a.id}
                          onClick={() => {
                            a.run();
                            setCommandOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm hover:bg-white/[0.07] text-left transition-colors"
                        >
                          <Icon className="w-4 h-4 text-cyan" />
                          <span>{a.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredRoutes.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--text-muted)]">
                    Spaces
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-1">
                    {filteredRoutes.map((r) => {
                      const Icon = r.icon;
                      return (
                        <button
                          key={r.id}
                          onClick={() => {
                            setActiveRoute(r.id);
                            setCommandOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] text-left transition-colors"
                        >
                          <Icon className="w-4 h-4" />
                          <span>{r.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredActions.length === 0 && filteredRoutes.length === 0 && (
                <div className="py-8 text-center text-sm text-[var(--text-muted)]">
                  No matching spaces or actions.
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
