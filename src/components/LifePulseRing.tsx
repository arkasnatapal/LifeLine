import { motion } from 'framer-motion';
import type { DailyPulseMetrics } from '@/lib/analytics';

export function LifePulseRing({ pulse }: { pulse: DailyPulseMetrics }) {
  const size = 168;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pulse.alignmentScore / 100);

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="lifelinePulseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#70E7F5" />
            <stop offset="55%" stopColor="#9B8CFF" />
            <stop offset="100%" stopColor="#8FE0B2" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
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
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">
          Alignment
        </span>
        <span className="font-display font-bold text-4xl leading-none mt-1">
          {pulse.alignmentScore}
          <span className="text-base text-[var(--text-muted)] font-normal">%</span>
        </span>
        <span className="text-[10px] font-mono text-mint mt-1.5">
          {pulse.dataCompleteness}% logged
        </span>
      </div>
    </div>
  );
}
