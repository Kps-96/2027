import type { DailyPlan, TaskItem } from '../types';
import { addDaysToDateOnly } from '../utils/dateUtils';

/**
 * Daily Streak & Tree Growth — business rules (chosen by the app owner):
 *
 * A day counts as one successful streak day when BOTH are true in the
 * Daily Planner records for that date:
 *   1. the day's Main Priority is filled in, AND
 *   2. at least one Top-3 task for that date is completed.
 *
 * Multiple completions on the same day still count once (dates are a set).
 * The current streak is "alive" while today is completed, or while only
 * today is still pending (yesterday completed). One fully missed day
 * resets the current streak to 0; the longest streak is always preserved.
 *
 * Preview note: this app plans for 2027 while the real today may be in
 * 2026. If the latest completed day is in the future relative to the real
 * today, the current streak is counted ending at that latest day so that
 * preview planning still grows the tree. Once real days catch up, the
 * normal today/yesterday anchoring takes over.
 */

export interface TreeStage {
  id: number;
  name: string;
  minStreak: number;
  tagline: string;
}

export const TREE_STAGES: TreeStage[] = [
  { id: 1, name: 'Seed', minStreak: 0, tagline: 'Every giant tree starts with a single seed.' },
  { id: 2, name: 'Sprout', minStreak: 2, tagline: 'Two days in — the first green shoots appear.' },
  { id: 3, name: 'Young Plant', minStreak: 7, tagline: 'One full week. The habit is taking root.' },
  { id: 4, name: 'Growing Tree', minStreak: 15, tagline: 'Branches are reaching out. Keep going.' },
  { id: 5, name: 'Mature Tree', minStreak: 30, tagline: 'A full month of consistency — this tree is strong.' },
  { id: 6, name: 'Flourishing Tree', minStreak: 60, tagline: 'Long-term achievement. Your tree is thriving.' },
];

export interface StreakMilestone {
  days: number;
  title: string;
  description: string;
}

export const STREAK_MILESTONES: StreakMilestone[] = [
  { days: 1, title: 'Seed planted', description: 'Day 1 — the streak begins.' },
  { days: 3, title: 'First sprout', description: 'Day 3 — growth milestone.' },
  { days: 7, title: 'Young plant', description: 'Day 7 — first major milestone.' },
  { days: 15, title: 'Growing tree', description: 'Day 15 — intermediate milestone.' },
  { days: 30, title: 'Mature tree', description: 'Day 30 — major growth milestone.' },
  { days: 60, title: 'Flourishing tree', description: 'Day 60 — advanced milestone.' },
  { days: 100, title: 'Legendary tree', description: 'Day 100 — special achievement.' },
];

export interface StageProgress {
  stage: TreeStage;
  nextStage: TreeStage | null;
  /** 0..1 progress from current stage threshold to the next stage. */
  progress: number;
  daysToNextStage: number | null;
}

export function getStageProgress(streakDays: number): StageProgress {
  let stage = TREE_STAGES[0];
  for (const candidate of TREE_STAGES) {
    if (streakDays >= candidate.minStreak) stage = candidate;
  }
  const nextStage = TREE_STAGES.find((s) => s.minStreak > streakDays) ?? null;
  if (!nextStage) {
    return { stage, nextStage: null, progress: 1, daysToNextStage: null };
  }
  const span = nextStage.minStreak - stage.minStreak;
  const progress = span > 0 ? Math.min(1, Math.max(0, (streakDays - stage.minStreak) / span)) : 1;
  return { stage, nextStage, progress, daysToNextStage: nextStage.minStreak - streakDays };
}

export function getTreeStage(streakDays: number): TreeStage {
  return getStageProgress(streakDays).stage;
}

/**
 * Dates (YYYY-MM-DD) that count as completed streak days, derived from
 * existing Daily Planner records — no separate tracking table is needed.
 */
export function getCompletedDayDates(plans: DailyPlan[], tasks: TaskItem[]): string[] {
  const top3DoneDates = new Set(
    tasks.filter((t) => t.isTopThree && t.status === 'completed').map((t) => t.scheduledDate)
  );
  return plans
    .filter((p) => p.mainPriority?.trim() && top3DoneDates.has(p.date))
    .map((p) => p.date);
}

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  totalCompletedDays: number;
  /** Sorted unique completed dates (YYYY-MM-DD). */
  completedDates: string[];
  lastCompletedDate: string | null;
  isTodayCompleted: boolean;
  /** True while today is completed, or today is still pending after a completed yesterday. */
  streakAlive: boolean;
  stage: TreeStage;
  nextStage: TreeStage | null;
  stageProgress: number;
  daysToNextStage: number | null;
  /** True when the current streak sits exactly on a milestone day. */
  isMilestoneDay: boolean;
}

export function computeStreak(completedDates: Iterable<string>, todayStr: string): StreakSummary {
  const unique = [...new Set(completedDates)].sort();
  const set = new Set(unique);
  const lastCompletedDate = unique.length > 0 ? unique[unique.length - 1] : null;

  // Longest run of consecutive calendar days anywhere in the history.
  let longestStreak = 0;
  let run = 0;
  let previous: string | null = null;
  for (const date of unique) {
    run = previous !== null && addDaysToDateOnly(previous, 1) === date ? run + 1 : 1;
    if (run > longestStreak) longestStreak = run;
    previous = date;
  }

  // Anchor for the current streak: today, else yesterday, else (preview
  // planning) the latest future completed day.
  let anchor: string | null = null;
  if (set.has(todayStr)) {
    anchor = todayStr;
  } else if (set.has(addDaysToDateOnly(todayStr, -1))) {
    anchor = addDaysToDateOnly(todayStr, -1);
  } else if (lastCompletedDate !== null && lastCompletedDate > todayStr) {
    anchor = lastCompletedDate;
  }

  let currentStreak = 0;
  let cursor = anchor;
  while (cursor !== null && set.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateOnly(cursor, -1);
  }

  const { stage, nextStage, progress, daysToNextStage } = getStageProgress(currentStreak);

  return {
    currentStreak,
    longestStreak,
    totalCompletedDays: unique.length,
    completedDates: unique,
    lastCompletedDate,
    isTodayCompleted: set.has(todayStr),
    streakAlive: anchor !== null,
    stage,
    nextStage,
    stageProgress: progress,
    daysToNextStage,
    isMilestoneDay: STREAK_MILESTONES.some((m) => m.days === currentStreak),
  };
}
