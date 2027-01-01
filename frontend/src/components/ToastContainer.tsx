import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';

export function ToastContainer() {
  const { toasts } = useLifeline();

  return (
    <div className="ll-ui fixed w-max max-w-[92vw] bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.tone === 'warning'
              ? AlertTriangle
              : t.tone === 'info'
                ? Info
                : CheckCircle2;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[var(--bg-glass)] backdrop-blur-2xl border border-cyan/30 shadow-[0_18px_40px_-18px_#22d3ee88] text-xs font-semibold"
            >
              <Icon
                className={`w-3.5 h-3.5 ${
                  t.tone === 'warning'
                    ? 'text-amber'
                    : t.tone === 'info'
                      ? 'text-cyan'
                      : 'text-mint'
                }`}
              />
              <span>{t.title}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
