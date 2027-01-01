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
      <svg
        width={size}
        height={size}
        className="-rotate-90"
        style={{ filter: 'drop-shadow(0 0 14px rgb(var(--accent-cyan) / 0.24))' }}
      >
        <defs>
          <linearGradient id="lifelinePulseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: 'var(--pulse-from)' }} />
            <stop offset="55%" style={{ stopColor: 'var(--pulse-mid)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--pulse-to)' }} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="color-mix(in srgb, var(--text-primary) 10%, transparent)"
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
        <span className="text-[10px] font-mono text-cyan mt-1.5 px-2 py-0.5 rounded-full bg-cyan/10 border border-cyan/20">
          {pulse.dataCompleteness}% logged
        </span>
      </div>
    </div>
  );
}
