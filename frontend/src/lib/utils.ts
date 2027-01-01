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
  academics: { label: 'Academics', color: 'rgb(var(--accent-cyan))', bg: 'rgb(var(--accent-cyan) / 0.14)' },
  college: { label: 'College', color: 'rgb(var(--accent-sky))', bg: 'rgb(var(--accent-sky) / 0.14)' },
  deep_work: { label: 'Deep Work', color: 'rgb(var(--accent-violet))', bg: 'rgb(var(--accent-violet) / 0.14)' },
  exercise: { label: 'Exercise', color: 'rgb(var(--accent-mint))', bg: 'rgb(var(--accent-mint) / 0.14)' },
  gaming: { label: 'Gaming', color: 'rgb(var(--accent-amber))', bg: 'rgb(var(--accent-amber) / 0.14)' },
  entertainment: { label: 'Entertainment', color: 'rgb(var(--accent-violet))', bg: 'rgb(var(--accent-violet) / 0.12)' },
  social: { label: 'Social', color: 'rgb(var(--accent-rose))', bg: 'rgb(var(--accent-rose) / 0.14)' },
  personal: { label: 'Personal', color: 'rgb(var(--accent-slate))', bg: 'rgb(var(--accent-slate) / 0.12)' },
  sleep: { label: 'Sleep', color: 'rgb(var(--accent-indigo))', bg: 'rgb(var(--accent-indigo) / 0.14)' },
  travel: { label: 'Travel', color: 'rgb(var(--accent-slate))', bg: 'rgb(var(--accent-slate) / 0.12)' },
  other: { label: 'Other', color: 'rgb(var(--accent-slate))', bg: 'rgb(var(--accent-slate) / 0.12)' },
};

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--chart-tooltip-border)',
  borderRadius: 16,
  fontSize: 12,
  color: 'var(--text-primary)',
  backdropFilter: 'blur(12px)',
  boxShadow: '0 12px 32px rgba(11, 23, 38, 0.12)',
};
