import React from 'react';
import { motion } from 'framer-motion';

interface PageHeroProps {
  eyebrow: string;
  lead: string;
  accent: string;
  description?: string;
  right?: React.ReactNode;
}

/**
 * Editorial workspace header translating the landing page's Bricolage Grotesque +
 * Instrument Serif italic voice into every inner page.
 */
export function PageHero({ eyebrow, lead, accent, description, right }: PageHeroProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2"
    >
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-cyan">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_8px_#00F0FF]" />
          <span>{eyebrow}</span>
        </div>
        <h2 className="font-hero font-extrabold text-[clamp(1.75rem,3.2vw,2.75rem)] leading-[1.04] tracking-tight">
          {lead}{' '}
          <span className="font-editorial text-[1.12em] text-[var(--text-primary)]">
            {accent}
          </span>
        </h2>
        {description && (
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {right && <div className="flex items-center gap-3 shrink-0">{right}</div>}
    </motion.div>
  );
}

/**
 * Subtle concentric portal atmosphere inspired by the landing page's launch gates
 * and orbital wheel, rendered softly behind the app workspace.
 */
export function PortalAtmosphere() {
  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="animate-aurora absolute -top-44 left-[12%] h-[420px] w-[420px] rounded-full bg-cyan/[0.08] blur-[130px]" />
      <div className="animate-aurora absolute -bottom-44 right-[8%] h-[460px] w-[460px] rounded-full bg-sky-500/[0.11] blur-[140px]" />
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  subtitle,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center rounded-[2rem] border border-[var(--border-subtle)] bg-gradient-to-br from-cyan/[0.06] to-transparent">
      <div className="h-14 w-14 rounded-[40%] rotate-6 border border-cyan/30 bg-gradient-to-br from-cyan/25 to-sky-500/5 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-cyan" />
      </div>
      <h4 className="font-hero font-bold text-lg">{title}</h4>
      <p className="text-xs text-[var(--text-muted)] max-w-sm mt-1.5 leading-relaxed">{subtitle}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
