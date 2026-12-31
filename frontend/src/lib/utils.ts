import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function calcDurationMin(start: string, end: string): number {
  const diff = timeToMinutes(end) - timeToMinutes(start);
  return diff > 0 ? diff : 0;
}

export const CATEGORY_META: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  academics: { label: 'Academics', color: '#00F0FF', bg: 'rgba(0,240,255,0.14)' },
  college: { label: 'College', color: '#38BDF8', bg: 'rgba(56,189,248,0.14)' },
  deep_work: { label: 'Deep Work', color: '#A855F7', bg: 'rgba(168,85,247,0.16)' },
  exercise: { label: 'Exercise', color: '#34D399', bg: 'rgba(52,211,153,0.15)' },
  gaming: { label: 'Gaming', color: '#FBBF24', bg: 'rgba(251,191,36,0.15)' },
  entertainment: { label: 'Entertainment', color: '#C084FC', bg: 'rgba(192,132,252,0.15)' },
  social: { label: 'Social', color: '#FB7185', bg: 'rgba(251,113,133,0.15)' },
  personal: { label: 'Personal', color: '#CBD5E1', bg: 'rgba(203,213,225,0.12)' },
  sleep: { label: 'Sleep', color: '#818CF8', bg: 'rgba(129,140,248,0.15)' },
  travel: { label: 'Travel', color: '#94A3B8', bg: 'rgba(148,163,184,0.12)' },
  other: { label: 'Other', color: '#64748B', bg: 'rgba(100,112,130,0.12)' },
};

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(11, 13, 23, 0.94)',
  border: '1px solid rgba(255, 255, 255, 0.16)',
  borderRadius: 16,
  fontSize: 12,
  color: '#ffffff',
  backdropFilter: 'blur(12px)',
};
