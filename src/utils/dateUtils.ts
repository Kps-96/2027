import { format, differenceInCalendarDays, addDays } from 'date-fns';
import type { TimeFormat } from '../types';

/**
 * Parse a date-only string (YYYY-MM-DD) into a local Date at noon
 * to avoid any UTC/DST midnight shift bugs.
 */
export function parseDateOnly(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function formatDateOnly(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayInTimezone(timezone = 'Asia/Kolkata'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to local date
  }
  return formatDateOnly(new Date());
}

export function getDefault2027Date(timezone = 'Asia/Kolkata'): string {
  const today = getTodayInTimezone(timezone);
  if (today.startsWith('2027-')) return today;
  return '2027-01-01';
}

export function addDaysToDateOnly(dateStr: string, days: number): string {
  return formatDateOnly(addDays(parseDateOnly(dateStr), days));
}

export function getWeekday(dateStr: string): number {
  return parseDateOnly(dateStr).getDay(); // 0=Sun..6=Sat
}

export function formatDisplayDate(dateStr: string, pattern = 'EEE, dd MMM yyyy'): string {
  return format(parseDateOnly(dateStr), pattern);
}

export function formatTimeDisplay(hhmm: string, timeFormat: TimeFormat): string {
  if (!hhmm || !hhmm.includes(':')) return hhmm;
  if (timeFormat === '24h') return hhmm;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${period}`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function getDurationMinutes(startTime: string, endTime: string): number {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (end >= start) return end - start;
  // Overnight (e.g. 22:30 -> 05:30)
  return 24 * 60 - start + end;
}

export function get2027YearProgress(dateStr: string): {
  daysElapsed: number;
  daysRemaining: number;
  percent: number;
  is2027: boolean;
} {
  const start = parseDateOnly('2027-01-01');
  const end = parseDateOnly('2027-12-31');
  const current = parseDateOnly(dateStr);

  if (current < start) {
    return { daysElapsed: 0, daysRemaining: 365, percent: 0, is2027: false };
  }
  if (current > end) {
    return { daysElapsed: 365, daysRemaining: 0, percent: 100, is2027: false };
  }

  const elapsed = differenceInCalendarDays(current, start) + 1;
  const remaining = 365 - elapsed;
  return {
    daysElapsed: elapsed,
    daysRemaining: remaining,
    percent: Math.round((elapsed / 365) * 1000) / 10,
    is2027: true,
  };
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}
