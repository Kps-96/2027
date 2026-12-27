import type {
  AppSettings,
  CalendarOverride,
  DayClassification,
  TemplateDayType,
  TimeBlock,
} from '../types';
import {
  formatDateOnly,
  getDurationMinutes,
  parseDateOnly,
  timeToMinutes,
} from '../utils/dateUtils';

/**
 * Returns 1..5 representing which Saturday of the month this date is.
 * Uses the calendar day of month: days 1-7 => 1st, 8-14 => 2nd, etc.
 */
export function getSaturdayOccurrenceInMonth(dateStr: string): number {
  const date = parseDateOnly(dateStr);
  if (date.getDay() !== 6) return 0;
  return Math.ceil(date.getDate() / 7);
}

/**
 * Precedence:
 * 1. Manual date override (holiday, custom_working, personal_leave, extra_working_saturday)
 * 2. Saturday rotation (1st & 3rd working by default, 2nd/4th/5th leave)
 * 3. Fun Friday
 * 4. Monday-Thursday (standard working)
 * 5. Sunday
 */
export function classifyDate(
  dateStr: string,
  overridesMap: Map<string, CalendarOverride>,
  settings: Pick<AppSettings, 'workingSaturdays'>
): DayClassification {
  const override = overridesMap.get(dateStr);
  if (override) {
    if (override.overrideType === 'holiday' || override.overrideType === 'personal_leave') {
      return 'custom_holiday';
    }
    if (override.overrideType === 'custom_working' || override.overrideType === 'extra_working_saturday') {
      return 'custom_working';
    }
  }

  const date = parseDateOnly(dateStr);
  const weekday = date.getDay();

  if (weekday === 0) return 'sunday';
  if (weekday === 5) return 'fun_friday';
  if (weekday === 6) {
    const occurrence = getSaturdayOccurrenceInMonth(dateStr);
    return settings.workingSaturdays.includes(occurrence)
      ? 'working_saturday'
      : 'leave_saturday';
  }
  return 'standard_working';
}

export function getTemplateKeyForClassification(classification: DayClassification): TemplateDayType {
  switch (classification) {
    case 'fun_friday':
      return 'fun_friday';
    case 'working_saturday':
    case 'custom_working':
      return 'working_saturday';
    case 'leave_saturday':
      return 'leave_saturday';
    case 'sunday':
    case 'custom_holiday':
      return 'sunday';
    case 'standard_working':
    default:
      return 'standard_working';
  }
}

export function getClassificationMeta(classification: DayClassification): {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  isWorkDay: boolean;
} {
  switch (classification) {
    case 'standard_working':
      return {
        label: 'Standard Working Day',
        shortLabel: 'Work',
        badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
        dotClass: 'bg-blue-500',
        isWorkDay: true,
      };
    case 'fun_friday':
      return {
        label: 'Fun Friday',
        shortLabel: 'Fun Fri',
        badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
        dotClass: 'bg-violet-500',
        isWorkDay: true,
      };
    case 'working_saturday':
      return {
        label: 'Working Saturday',
        shortLabel: 'Work Sat',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
        dotClass: 'bg-amber-500',
        isWorkDay: true,
      };
    case 'leave_saturday':
      return {
        label: 'Leave Saturday',
        shortLabel: 'Leave Sat',
        badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
        dotClass: 'bg-emerald-500',
        isWorkDay: false,
      };
    case 'sunday':
      return {
        label: 'Sunday',
        shortLabel: 'Sun',
        badgeClass: 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300',
        dotClass: 'bg-green-500',
        isWorkDay: false,
      };
    case 'custom_holiday':
      return {
        label: 'Custom Holiday / Leave',
        shortLabel: 'Holiday',
        badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
        dotClass: 'bg-teal-500',
        isWorkDay: false,
      };
    case 'custom_working':
      return {
        label: 'Custom Working Day',
        shortLabel: 'Custom Work',
        badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
        dotClass: 'bg-orange-500',
        isWorkDay: true,
      };
  }
}

export interface YearDaySummary {
  totalDays: number;
  standardWorkingDays: number;
  funFridays: number;
  workingSaturdays: number;
  leaveSaturdays: number;
  totalSaturdays: number;
  sundays: number;
  customHolidays: number;
  customWorkingDays: number;
  totalPlannedLeaveDays: number;
  totalWorkingDays: number;
}

export function calculateYearDaySummary(
  year: number,
  overrides: CalendarOverride[],
  settings: Pick<AppSettings, 'workingSaturdays'>
): YearDaySummary {
  const overridesMap = new Map(overrides.map((o) => [o.date, o]));
  const summary: YearDaySummary = {
    totalDays: 0,
    standardWorkingDays: 0,
    funFridays: 0,
    workingSaturdays: 0,
    leaveSaturdays: 0,
    totalSaturdays: 0,
    sundays: 0,
    customHolidays: 0,
    customWorkingDays: 0,
    totalPlannedLeaveDays: 0,
    totalWorkingDays: 0,
  };

  const cursor = new Date(year, 0, 1, 12, 0, 0, 0);
  while (cursor.getFullYear() === year) {
    const dateStr = formatDateOnly(cursor);
    const cls = classifyDate(dateStr, overridesMap, settings);
    summary.totalDays += 1;
    if (cursor.getDay() === 6) summary.totalSaturdays += 1;

    switch (cls) {
      case 'standard_working':
        summary.standardWorkingDays += 1;
        summary.totalWorkingDays += 1;
        break;
      case 'fun_friday':
        summary.funFridays += 1;
        summary.totalWorkingDays += 1;
        break;
      case 'working_saturday':
        summary.workingSaturdays += 1;
        summary.totalWorkingDays += 1;
        break;
      case 'leave_saturday':
        summary.leaveSaturdays += 1;
        summary.totalPlannedLeaveDays += 1;
        break;
      case 'sunday':
        summary.sundays += 1;
        summary.totalPlannedLeaveDays += 1;
        break;
      case 'custom_holiday':
        summary.customHolidays += 1;
        summary.totalPlannedLeaveDays += 1;
        break;
      case 'custom_working':
        summary.customWorkingDays += 1;
        summary.totalWorkingDays += 1;
        break;
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  return summary;
}

export interface TimeConflict {
  type: 'overlap' | 'sleep_violation' | 'office_conflict';
  message: string;
  blockIds: string[];
}

/**
 * Expand a time block into [start, end] minute intervals within a 0..1440 day
 * (overnight blocks are split into [start, 1440] and [0, end]).
 */
function toDayIntervals(startTime: string, endTime: string): Array<[number, number]> {
  const s = timeToMinutes(startTime);
  const e = timeToMinutes(endTime);
  if (e > s) return [[s, e]];
  if (e < s) return [[s, 1440], [0, e]];
  return [];
}

function intervalsOverlap(a: [number, number], b: [number, number]): boolean {
  return a[0] < b[1] && b[0] < a[1];
}

export function detectTimeBlockConflicts(
  blocks: TimeBlock[],
  sleepTargetHours: number
): TimeConflict[] {
  const conflicts: TimeConflict[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const a = blocks[i];
    const aIntervals = toDayIntervals(a.startTime, a.endTime);

    if (a.category === 'sleep') {
      const sleepHours = getDurationMinutes(a.startTime, a.endTime) / 60;
      if (sleepHours < sleepTargetHours) {
        conflicts.push({
          type: 'sleep_violation',
          message: `Sleep block "${a.title}" is ${sleepHours.toFixed(1)}h, below your ${sleepTargetHours}h target.`,
          blockIds: [a.id],
        });
      }
    }

    for (let j = i + 1; j < blocks.length; j++) {
      const b = blocks[j];
      const bIntervals = toDayIntervals(b.startTime, b.endTime);
      const overlaps = aIntervals.some((ai) => bIntervals.some((bi) => intervalsOverlap(ai, bi)));

      if (overlaps) {
        const isOffice = a.category === 'office' || b.category === 'office';
        const isSleep = a.category === 'sleep' || b.category === 'sleep';
        conflicts.push({
          type: isOffice ? 'office_conflict' : isSleep ? 'sleep_violation' : 'overlap',
          message: `"${a.title}" (${a.startTime}–${a.endTime}) overlaps with "${b.title}" (${b.startTime}–${b.endTime}).`,
          blockIds: [a.id, b.id],
        });
      }
    }
  }

  return conflicts;
}
