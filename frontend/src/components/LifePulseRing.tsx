import { motion } from 'framer-motion';
import type { DailyPulseMetrics } from '@/lib/analytics';

export function LifePulseRing({ pulse }: { pulse: DailyPulseMetrics }) {
  const size = 184;
  const stroke = 11;
  const radius = (size - stroke) / 2 - 6;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pulse.alignmentScore / 100);

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      {/* Subtle outer dashed orbital ring matching landing page wheel */}
      <div className="animate-slow-orbit absolute inset-1 rounded-full border border-dashed border-[var(--border-subtle)] pointer-events-none" />
      <svg
        width={size}
        height={size}
        className="-rotate-90 drop-shadow-[0_0_14px_rgba(0,240,255,0.28)]"
      >
        <defs>
          <linearGradient id="lifelinePulseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="55%" stopColor="#00F0FF" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#lifelinePulseGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.95, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--text-muted)]">
          In Sync
        </span>
        <span className="font-hero font-extrabold text-4xl leading-none mt-1 tracking-tight">
          {pulse.alignmentScore}
          <span className="text-base text-[var(--text-muted)] font-normal">%</span>
        </span>
        <span className="text-[10px] font-mono text-mint mt-1.5 px-2 py-0.5 rounded-full bg-mint/10 border border-mint/20">
          {pulse.dataCompleteness}% logged
        </span>
      </div>
    </div>
  );
}
