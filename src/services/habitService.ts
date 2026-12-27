import type { Habit, HabitEntry } from '../types';
import { addDaysToDateOnly, getWeekday } from '../utils/dateUtils';

export function isHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  if (habit.isArchived || !habit.isActive) return false;
  if (dateStr < habit.startDate) return false;

  const weekday = getWeekday(dateStr);
  if (habit.frequency === 'daily') return true;
  if (habit.frequency === 'weekdays') return weekday >= 1 && weekday <= 5;
  return habit.selectedWeekdays.includes(weekday);
}

export function isEntryCompleted(habit: Habit, entry: HabitEntry | undefined): boolean {
  if (!entry) return false;
  if (entry.isRestDay) return false;
  if (habit.habitType === 'boolean') return entry.completed;
  if (entry.value === null || entry.value === undefined) return entry.completed;

  if (habit.habitType === 'max_limit') {
    return entry.value <= habit.targetValue;
  }
  return entry.value >= habit.targetValue;
}

export interface HabitStats {
  scheduledCount: number;
  completedCount: number;
  missingCount: number;
  restDaysCount: number;
  consistencyPercent: number | null;
  currentStreak: number;
  bestStreak: number;
}

/**
 * Calculates habit consistency across [startDate, endDate] inclusive.
 * Excludes future dates (> todayStr), unscheduled dates, and planned rest days.
 * Distinguishes missing entries from zero activity.
 */
export function calculateHabitStats(
  habit: Habit,
  entries: HabitEntry[],
  startDate: string,
  endDate: string,
  todayStr: string
): HabitStats {
  const entryMap = new Map(entries.map((e) => [e.date, e]));
  const effectiveEnd = endDate > todayStr ? todayStr : endDate;

  let scheduledCount = 0;
  let completedCount = 0;
  let missingCount = 0;
  let restDaysCount = 0;
  let runningStreak = 0;
  let bestStreak = 0;

  let cursor = startDate;
  while (cursor <= effectiveEnd) {
    if (isHabitScheduledOnDate(habit, cursor)) {
      const entry = entryMap.get(cursor);
      if (entry?.isRestDay) {
        restDaysCount += 1;
      } else {
        scheduledCount += 1;
        if (!entry) {
          missingCount += 1;
          runningStreak = 0;
        } else if (isEntryCompleted(habit, entry)) {
          completedCount += 1;
          runningStreak += 1;
          if (runningStreak > bestStreak) bestStreak = runningStreak;
        } else {
          runningStreak = 0;
        }
      }
    }
    cursor = addDaysToDateOnly(cursor, 1);
  }

  return {
    scheduledCount,
    completedCount,
    missingCount,
    restDaysCount,
    consistencyPercent:
      scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 1000) / 10 : null,
    currentStreak: runningStreak,
    bestStreak,
  };
}

export function calculateDailyConsistency(
  habits: Habit[],
  entriesForDate: HabitEntry[],
  dateStr: string,
  todayStr: string
): { completed: number; scheduled: number; percent: number | null } {
  if (dateStr > todayStr) return { completed: 0, scheduled: 0, percent: null };

  const entryMap = new Map(entriesForDate.map((e) => [e.habitId, e]));
  let scheduled = 0;
  let completed = 0;

  for (const habit of habits) {
    if (!isHabitScheduledOnDate(habit, dateStr)) continue;
    const entry = entryMap.get(habit.id);
    if (entry?.isRestDay) continue;
    scheduled += 1;
    if (isEntryCompleted(habit, entry)) completed += 1;
  }

  return {
    completed,
    scheduled,
    percent: scheduled > 0 ? Math.round((completed / scheduled) * 1000) / 10 : null,
  };
}
