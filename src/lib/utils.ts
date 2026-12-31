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
  academics: { label: 'Academics', color: '#70E7F5', bg: 'rgba(112,231,245,0.12)' },
  college: { label: 'College', color: '#6BC2F5', bg: 'rgba(107,194,245,0.12)' },
  deep_work: { label: 'Deep Work', color: '#9B8CFF', bg: 'rgba(155,140,255,0.12)' },
  exercise: { label: 'Exercise', color: '#8FE0B2', bg: 'rgba(143,224,178,0.12)' },
  gaming: { label: 'Gaming', color: '#E9B875', bg: 'rgba(233,184,117,0.12)' },
  entertainment: { label: 'Entertainment', color: '#C8A2F5', bg: 'rgba(200,162,245,0.12)' },
  social: { label: 'Social', color: '#F2A7C3', bg: 'rgba(242,167,195,0.12)' },
  personal: { label: 'Personal', color: '#A0B0C8', bg: 'rgba(160,176,200,0.12)' },
  sleep: { label: 'Sleep', color: '#6E7FE8', bg: 'rgba(110,127,232,0.12)' },
  travel: { label: 'Travel', color: '#929BAA', bg: 'rgba(146,155,170,0.12)' },
  other: { label: 'Other', color: '#647082', bg: 'rgba(100,112,130,0.12)' },
};
