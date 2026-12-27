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
import type { CalendarOverride, Habit, HabitEntry, TimeBlock } from '../types';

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
