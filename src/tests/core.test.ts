import { describe, expect, it } from 'vitest';
import {
  calculateYearDaySummary,
  classifyDate,
  detectTimeBlockConflicts,
  getSaturdayOccurrenceInMonth,
} from '../services/scheduleService';
import { calculateDailyConsistency, calculateHabitStats } from '../services/habitService';
import { validateBackupJson } from '../services/backupService';
import { getDurationMinutes } from '../utils/dateUtils';
import {
  STREAK_MILESTONES,
  computeStreak,
  getCompletedDayDates,
  getTreeStage,
} from '../services/streakService';
import { GOVT_HOLIDAYS_2027 } from '../database/govtHolidays2027';
import type { CalendarOverride, DailyPlan, Habit, HabitEntry, TaskItem, TimeBlock } from '../types';

describe('2027 Day Classification & Saturday Rotation', () => {
  it('calculates Saturday occurrence within month accurately', () => {
    // Jan 2027: 1st is Friday, 2nd is 1st Sat, 9th is 2nd Sat, 16th is 3rd Sat, 23rd is 4th Sat, 30th is 5th Sat
    expect(getSaturdayOccurrenceInMonth('2027-01-02')).toBe(1);
    expect(getSaturdayOccurrenceInMonth('2027-01-09')).toBe(2);
    expect(getSaturdayOccurrenceInMonth('2027-01-16')).toBe(3);
    expect(getSaturdayOccurrenceInMonth('2027-01-23')).toBe(4);
    expect(getSaturdayOccurrenceInMonth('2027-01-30')).toBe(5);
  });

  it('classifies 2027 Saturdays as 24 working and 28 leave by default (1st & 3rd)', () => {
    const summary = calculateYearDaySummary(2027, [], { workingSaturdays: [1, 3] });
    expect(summary.totalDays).toBe(365);
    expect(summary.totalSaturdays).toBe(52);
    expect(summary.workingSaturdays).toBe(24);
    expect(summary.leaveSaturdays).toBe(28);
    expect(summary.sundays).toBe(52);
  });

  it('applies manual overrides with precedence over recurring rules', () => {
    const overrides = new Map<string, CalendarOverride>([
      ['2027-01-01', { date: '2027-01-01', overrideType: 'holiday', label: 'New Year', notes: '' }],
      ['2027-01-09', { date: '2027-01-09', overrideType: 'extra_working_saturday', label: 'Release', notes: '' }],
    ]);
    expect(classifyDate('2027-01-01', overrides, { workingSaturdays: [1, 3] })).toBe('custom_holiday');
    expect(classifyDate('2027-01-09', overrides, { workingSaturdays: [1, 3] })).toBe('custom_working');
    expect(classifyDate('2027-01-08', overrides, { workingSaturdays: [1, 3] })).toBe('fun_friday');
  });
});

describe('Time Block & Overnight Sleep Validation', () => {
  it('computes overnight sleep duration accurately', () => {
    expect(getDurationMinutes('22:30', '05:30')).toBe(420); // 7 hours
    expect(getDurationMinutes('23:30', '05:30')).toBe(360); // 6 hours
  });

  it('detects sleep target violations and overlapping blocks', () => {
    const blocks: TimeBlock[] = [
      { id: '1', date: '2027-01-04', title: 'Office', category: 'office', startTime: '09:30', endTime: '19:00', isOptional: false, isProtected: true, completed: false },
      { id: '2', date: '2027-01-04', title: 'Study', category: 'tech', startTime: '18:30', endTime: '20:00', isOptional: false, isProtected: false, completed: false },
      { id: '3', date: '2027-01-04', title: 'Short Sleep', category: 'sleep', startTime: '23:30', endTime: '05:30', isOptional: false, isProtected: true, completed: false },
    ];
    const conflicts = detectTimeBlockConflicts(blocks, 7);
    expect(conflicts.some((c) => c.type === 'office_conflict')).toBe(true);
    expect(conflicts.some((c) => c.type === 'sleep_violation')).toBe(true);
  });
});

describe('Habit Consistency & Streaks', () => {
  const habit: Habit = {
    id: 'h1',
    name: 'Sleep',
    category: 'Health',
    description: '',
    startDate: '2027-01-01',
    frequency: 'daily',
    selectedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    targetValue: 7,
    unit: 'hours',
    habitType: 'hours',
    isActive: true,
    isArchived: false,
    restDayBehavior: 'exclude',
    createdAt: '',
  };

  it('excludes rest days and future dates and tracks streaks', () => {
    const entries: HabitEntry[] = [
      { id: 'e1', habitId: 'h1', date: '2027-01-01', completed: true, value: 7.5, isRestDay: false, updatedAt: '' },
      { id: 'e2', habitId: 'h1', date: '2027-01-02', completed: false, value: null, isRestDay: true, updatedAt: '' },
      { id: 'e3', habitId: 'h1', date: '2027-01-03', completed: true, value: 7, isRestDay: false, updatedAt: '' },
    ];
    const stats = calculateHabitStats(habit, entries, '2027-01-01', '2027-01-10', '2027-01-03');
    expect(stats.scheduledCount).toBe(2);
    expect(stats.completedCount).toBe(2);
    expect(stats.restDaysCount).toBe(1);
    expect(stats.consistencyPercent).toBe(100);
    expect(stats.currentStreak).toBe(2);
  });

  it('handles max_limit habits and daily consistency', () => {
    const screenHabit: Habit = {
      ...habit,
      id: 'h2',
      name: 'Screen',
      habitType: 'max_limit',
      targetValue: 60,
    };
    const daily = calculateDailyConsistency(
      [habit, screenHabit],
      [
        { id: 'e1', habitId: 'h1', date: '2027-01-01', completed: true, value: 7, isRestDay: false, updatedAt: '' },
        { id: 'e2', habitId: 'h2', date: '2027-01-01', completed: true, value: 45, isRestDay: false, updatedAt: '' },
      ],
      '2027-01-01',
      '2027-01-01'
    );
    expect(daily.completed).toBe(2);
    expect(daily.percent).toBe(100);
  });
});

describe('Backup Validation', () => {
  const v1Data = {
    settings: [],
    annualVision: [],
    goals: [],
    bucketItems: [],
    monthlyMissions: [],
    dailyPlans: [],
    tasks: [],
    timeBlocks: [],
    scheduleTemplates: [],
    calendarOverrides: [],
    habits: [],
    habitEntries: [],
    learningTargets: [],
    personalRules: [],
  };

  const v2Data = {
    ...v1Data,
    examRecords: [],
    syllabusSubjects: [],
    syllabusTopics: [],
    mockTests: [],
    learningPaths: [],
    careerDecisions: [],
    weeklyReviews: [],
    clientRecords: [],
    transactionRecords: [],
    healthLogs: [],
    healthAppointments: [],
    journalEntries: [],
  };

  it('rejects malformed or foreign JSON backups', () => {
    expect(validateBackupJson('not json').valid).toBe(false);
    expect(validateBackupJson(JSON.stringify({ app: 'OtherApp' })).valid).toBe(false);
  });

  it('accepts valid v1 backups without v2 tables', () => {
    const res = validateBackupJson(
      JSON.stringify({
        app: 'Stream Maintainer',
        schemaVersion: 1,
        exportedAt: '2027-01-01T00:00:00.000Z',
        data: v1Data,
      })
    );
    expect(res.valid).toBe(true);
    expect(res.summary?.settings).toBe(0);
  });

  it('accepts valid v2 backups with all tables and rejects incomplete v2 backups', () => {
    const validRes = validateBackupJson(
      JSON.stringify({
        app: 'Stream Maintainer',
        schemaVersion: 2,
        exportedAt: '2027-01-01T00:00:00.000Z',
        data: v2Data,
      })
    );
    expect(validRes.valid).toBe(true);
    expect(validRes.summary?.examRecords).toBe(0);

    const invalidRes = validateBackupJson(
      JSON.stringify({
        app: 'Stream Maintainer',
        schemaVersion: 2,
        exportedAt: '2027-01-01T00:00:00.000Z',
        data: v1Data,
      })
    );
    expect(invalidRes.valid).toBe(false);
  });
});

describe('Daily Streak & Tree Growth (owner rule: priority set + Top-3 task completed)', () => {
  const makePlan = (date: string, mainPriority = 'Main thing'): DailyPlan => ({
    date,
    mode: 'normal',
    mainPriority,
    actualSleepHours: null,
    bedtime: '22:30',
    wakeUpTime: '05:30',
    exerciseMinutes: null,
    examPrepMinutes: null,
    techLearningMinutes: null,
    freelanceMinutes: null,
    screenTimeMinutes: null,
    gamingMinutes: null,
    mood: null,
    energyLevel: null,
    dailyReflection: '',
    tomorrowPriority: '',
    updatedAt: '',
  });

  const makeTask = (id: string, scheduledDate: string, overrides: Partial<TaskItem> = {}): TaskItem => ({
    id,
    title: 'Task',
    description: '',
    category: 'Test',
    priority: 'medium',
    isTopThree: true,
    scheduledDate,
    estimatedMinutes: 30,
    status: 'completed',
    recurrence: 'none',
    notes: '',
    createdAt: '',
    updatedAt: '',
    ...overrides,
  });

  it('counts a day only when priority is set AND a Top-3 task is completed', () => {
    const plans = [
      makePlan('2027-01-01'),
      makePlan('2027-01-02', '   '),
      makePlan('2027-01-03'),
      makePlan('2027-01-04'),
    ];
    const tasks = [
      makeTask('t1', '2027-01-01'),
      makeTask('t2', '2027-01-02'),
      makeTask('t3', '2027-01-03', { isTopThree: false }),
      makeTask('t4', '2027-01-04', { status: 'planned' }),
    ];
    expect(getCompletedDayDates(plans, tasks)).toEqual(['2027-01-01']);
  });

  it('never double-counts multiple completions on the same day', () => {
    const plans = [makePlan('2027-01-01')];
    const tasks = [makeTask('t1', '2027-01-01'), makeTask('t2', '2027-01-01')];
    const summary = computeStreak(getCompletedDayDates(plans, tasks), '2027-01-01');
    expect(summary.totalCompletedDays).toBe(1);
    expect(summary.currentStreak).toBe(1);
  });

  it('counts consecutive days including today and grows the stage', () => {
    const summary = computeStreak(['2027-01-01', '2027-01-02', '2027-01-03'], '2027-01-03');
    expect(summary.currentStreak).toBe(3);
    expect(summary.longestStreak).toBe(3);
    expect(summary.isTodayCompleted).toBe(true);
    expect(summary.streakAlive).toBe(true);
    expect(summary.stage.name).toBe('Sprout');
  });

  it('keeps yesterday-anchored streak alive while today is still pending', () => {
    const summary = computeStreak(['2027-01-01', '2027-01-02'], '2027-01-03');
    expect(summary.currentStreak).toBe(2);
    expect(summary.streakAlive).toBe(true);
    expect(summary.isTodayCompleted).toBe(false);
  });

  it('resets the current streak after a fully missed day but preserves the longest', () => {
    const summary = computeStreak(
      ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-06', '2027-01-07'],
      '2027-01-09'
    );
    expect(summary.currentStreak).toBe(0);
    expect(summary.longestStreak).toBe(3);
    expect(summary.lastCompletedDate).toBe('2027-01-07');
  });

  it('counts future preview days (2027 planning while real today is in 2026)', () => {
    const week = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07'];
    const summary = computeStreak(week, '2026-12-28');
    expect(summary.currentStreak).toBe(7);
    expect(summary.stage.name).toBe('Young Plant');
  });

  it('maps streak lengths to the six tree stages and spec milestones', () => {
    expect(getTreeStage(0).name).toBe('Seed');
    expect(getTreeStage(1).name).toBe('Seed');
    expect(getTreeStage(2).name).toBe('Sprout');
    expect(getTreeStage(7).name).toBe('Young Plant');
    expect(getTreeStage(15).name).toBe('Growing Tree');
    expect(getTreeStage(30).name).toBe('Mature Tree');
    expect(getTreeStage(60).name).toBe('Flourishing Tree');
    expect(STREAK_MILESTONES.map((m) => m.days)).toEqual([1, 3, 7, 15, 30, 60, 100]);
  });
});

describe('Odd Saturday Rule & Govt Holidays 2027', () => {
  it('treats the 5th Saturday as working under the odd-Saturday rule', () => {
    const summary = calculateYearDaySummary(2027, [], { workingSaturdays: [1, 3, 5] });
    expect(summary.workingSaturdays).toBe(28);
    expect(summary.leaveSaturdays).toBe(24);
    expect(classifyDate('2027-01-30', new Map(), { workingSaturdays: [1, 3, 5] })).toBe('working_saturday');
    expect(classifyDate('2027-01-30', new Map(), { workingSaturdays: [1, 3] })).toBe('leave_saturday');
  });

  it('ships a clean merged Central + Tamil Nadu holiday list', () => {
    expect(GOVT_HOLIDAYS_2027).toHaveLength(27);
    const dates = GOVT_HOLIDAYS_2027.map((h) => h.date);
    expect(new Set(dates).size).toBe(dates.length);
    expect([...dates].sort()).toEqual(dates);
    for (const date of dates) expect(date).toMatch(/^2027-\d{2}-\d{2}$/);
    expect(GOVT_HOLIDAYS_2027.find((h) => h.date === '2027-01-26')?.label).toContain('Republic Day');
    expect(GOVT_HOLIDAYS_2027.find((h) => h.date === '2027-01-15')?.label).toContain('Pongal');
    expect(GOVT_HOLIDAYS_2027.find((h) => h.date === '2027-10-28')?.label).toContain('Deepavali');
  });
});
