import { useId } from 'react';
import { cn } from '@/lib/utils';

interface LifelineLogoProps {
  className?: string;
  /**
   * "badge" renders the full liquid-glass squircle app icon (adapts to the active theme palette).
   * "mark" renders only the Sync Orbit + central AI spark glyph.
   */
  variant?: 'badge' | 'mark';
}

export function LifelineLogo({ className, variant = 'badge' }: LifelineLogoProps) {
  const uid = useId().replace(/:/g, '');
  const arcId = `ll-arc-${uid}`;
  const sparkId = `ll-spark-${uid}`;
  const rimId = `ll-rim-${uid}`;

  if (variant === 'mark') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={cn('shrink-0', className)}
      >
        <circle cx="32" cy="32" r="20" stroke="currentColor" strokeOpacity="0.18" strokeWidth="4" />
        <path
          d="M 17.86 17.86 A 20 20 0 1 1 22.61 49.66"
          stroke="currentColor"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <ellipse
          cx="32"
          cy="32"
          rx="15"
          ry="7.2"
          transform="rotate(-26 32 32)"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />
        <path
          d="M 32 21 C 33.8 28.9 35.1 30.2 43 32 C 35.1 33.8 33.8 35.1 32 43 C 30.2 35.1 28.9 33.8 21 32 C 28.9 30.2 30.2 28.9 32 21 Z"
          fill="currentColor"
        />
        <circle cx="13.46" cy="39.49" r="2.6" fill="currentColor" />
        <circle cx="47.76" cy="19.69" r="2.1" fill="currentColor" />
      </svg>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-flex items-center justify-center shrink-0 rounded-[24%] overflow-hidden shadow-[0_6px_18px_-6px_rgb(var(--accent-cyan)/0.55)]',
        className,
      )}
      style={{ background: 'var(--brand-btn-grad)' }}
    >
      <svg viewBox="0 0 64 64" fill="none" className="h-full w-full">
        <defs>
          <linearGradient id={arcId} x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--brand-btn-fg)' }} stopOpacity="0.95" />
            <stop offset="100%" style={{ stopColor: 'var(--brand-btn-fg)' }} stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id={sparkId} x1="22" y1="22" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--brand-btn-fg)' }} stopOpacity="1" />
            <stop offset="100%" style={{ stopColor: 'var(--brand-btn-fg)' }} stopOpacity="0.82" />
          </linearGradient>
          <linearGradient id={rimId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" stroke={`url(#${rimId})`} strokeWidth="1.5" />
        <circle cx="32" cy="32" r="17.5" stroke="var(--brand-btn-fg)" strokeOpacity="0.18" strokeWidth="3.2" />
        <path
          d="M 19.63 19.63 A 17.5 17.5 0 1 1 23.78 47.46"
          stroke={`url(#${arcId})`}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <ellipse
          cx="32"
          cy="32"
          rx="13.8"
          ry="6.6"
          transform="rotate(-26 32 32)"
          stroke="var(--brand-btn-fg)"
          strokeOpacity="0.34"
          strokeWidth="1"
        />
        <path
          d="M 32 22 C 33.6 29.2 34.8 30.4 42 32 C 34.8 33.6 33.6 34.8 32 42 C 30.4 34.8 29.2 33.6 22 32 C 29.2 30.4 30.4 29.2 32 22 Z"
          fill={`url(#${sparkId})`}
        />
        <circle cx="15.77" cy="38.56" r="2.2" style={{ fill: 'var(--brand-btn-fg)' }} />
        <circle cx="45.79" cy="21.22" r="1.8" style={{ fill: 'var(--brand-btn-fg)' }} />
      </svg>
    </span>
  );
}
