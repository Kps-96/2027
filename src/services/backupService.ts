import { CURRENT_SCHEMA_VERSION, db } from '../database/db';
import { seedDatabaseIfNeeded } from '../database/seed';
import type { BackupPayload } from '../types';

const V1_REQUIRED_TABLES = [
  'settings',
  'annualVision',
  'goals',
  'bucketItems',
  'monthlyMissions',
  'dailyPlans',
  'tasks',
  'timeBlocks',
  'scheduleTemplates',
  'calendarOverrides',
  'habits',
  'habitEntries',
  'learningTargets',
  'personalRules',
] as const;

const V2_TABLES = [
  'examRecords',
  'syllabusSubjects',
  'syllabusTopics',
  'mockTests',
  'learningPaths',
  'careerDecisions',
  'weeklyReviews',
  'clientRecords',
  'transactionRecords',
  'healthLogs',
  'healthAppointments',
  'journalEntries',
] as const;

function getAllDbTables() {
  return [
    db.settings,
    db.annualVision,
    db.goals,
    db.bucketItems,
    db.monthlyMissions,
    db.dailyPlans,
    db.tasks,
    db.timeBlocks,
    db.scheduleTemplates,
    db.calendarOverrides,
    db.habits,
    db.habitEntries,
    db.learningTargets,
    db.personalRules,
    db.examRecords,
    db.syllabusSubjects,
    db.syllabusTopics,
    db.mockTests,
    db.learningPaths,
    db.careerDecisions,
    db.weeklyReviews,
    db.clientRecords,
    db.transactionRecords,
    db.healthLogs,
    db.healthAppointments,
    db.journalEntries,
  ];
}

export async function exportBackup(): Promise<BackupPayload> {
  const [
    settings,
    annualVision,
    goals,
    bucketItems,
    monthlyMissions,
    dailyPlans,
    tasks,
    timeBlocks,
    scheduleTemplates,
    calendarOverrides,
    habits,
    habitEntries,
    learningTargets,
    personalRules,
    examRecords,
    syllabusSubjects,
    syllabusTopics,
    mockTests,
    learningPaths,
    careerDecisions,
    weeklyReviews,
    clientRecords,
    transactionRecords,
    healthLogs,
    healthAppointments,
    journalEntries,
  ] = await Promise.all([
    db.settings.toArray(),
    db.annualVision.toArray(),
    db.goals.toArray(),
    db.bucketItems.toArray(),
    db.monthlyMissions.toArray(),
    db.dailyPlans.toArray(),
    db.tasks.toArray(),
    db.timeBlocks.toArray(),
    db.scheduleTemplates.toArray(),
    db.calendarOverrides.toArray(),
    db.habits.toArray(),
    db.habitEntries.toArray(),
    db.learningTargets.toArray(),
    db.personalRules.toArray(),
    db.examRecords.toArray(),
    db.syllabusSubjects.toArray(),
    db.syllabusTopics.toArray(),
    db.mockTests.toArray(),
    db.learningPaths.toArray(),
    db.careerDecisions.toArray(),
    db.weeklyReviews.toArray(),
    db.clientRecords.toArray(),
    db.transactionRecords.toArray(),
    db.healthLogs.toArray(),
    db.healthAppointments.toArray(),
    db.journalEntries.toArray(),
  ]);

  const exportedAt = new Date().toISOString();
  await db.settings.update('default', { lastBackupDate: exportedAt });

  return {
    app: 'Stream Maintainer',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt,
    data: {
      settings,
      annualVision,
      goals,
      bucketItems,
      monthlyMissions,
      dailyPlans,
      tasks,
      timeBlocks,
      scheduleTemplates,
      calendarOverrides,
      habits,
      habitEntries,
      learningTargets,
      personalRules,
      examRecords,
      syllabusSubjects,
      syllabusTopics,
      mockTests,
      learningPaths,
      careerDecisions,
      weeklyReviews,
      clientRecords,
      transactionRecords,
      healthLogs,
      healthAppointments,
      journalEntries,
    },
  };
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
  summary?: Record<string, number>;
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  try {
    const parsed = JSON.parse(rawText) as Partial<BackupPayload>;
    if (!parsed || parsed.app !== 'Stream Maintainer') {
      return { valid: false, error: 'Invalid backup file: missing "Stream Maintainer" header.' };
    }
    if (
      typeof parsed.schemaVersion !== 'number' ||
      parsed.schemaVersion < 1 ||
      parsed.schemaVersion > CURRENT_SCHEMA_VERSION
    ) {
      return { valid: false, error: 'Invalid or unsupported schema version.' };
    }
    if (!parsed.data || typeof parsed.data !== 'object') {
      return { valid: false, error: 'Backup file is missing data payload.' };
    }

    const dataObj = parsed.data as Record<string, unknown>;
    const summary: Record<string, number> = {};

    for (const table of V1_REQUIRED_TABLES) {
      const rows = dataObj[table];
      if (!Array.isArray(rows)) {
        return { valid: false, error: `Invalid backup: "${table}" must be an array.` };
      }
      summary[table] = rows.length;
    }

    for (const table of V2_TABLES) {
      const rows = dataObj[table];
      if (parsed.schemaVersion >= 2) {
        if (!Array.isArray(rows)) {
          return { valid: false, error: `Invalid backup: "${table}" must be an array.` };
        }
        summary[table] = rows.length;
      } else if (rows !== undefined) {
        if (!Array.isArray(rows)) {
          return { valid: false, error: `Invalid backup: "${table}" must be an array.` };
        }
        summary[table] = rows.length;
      }
    }

    return { valid: true, payload: parsed as BackupPayload, summary };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Failed to parse JSON file.',
    };
  }
}

export async function restoreBackup(
  payload: BackupPayload,
  mode: 'merge' | 'replace'
): Promise<void> {
  const { data } = payload;
  const allTables = getAllDbTables();

  await db.transaction('rw', allTables, async () => {
    if (mode === 'replace') {
      await Promise.all(allTables.map((table) => table.clear()));
    }

    if (data.settings.length) await db.settings.bulkPut(data.settings);
    if (data.annualVision.length) await db.annualVision.bulkPut(data.annualVision);
    if (data.goals.length) await db.goals.bulkPut(data.goals);
    if (data.bucketItems.length) await db.bucketItems.bulkPut(data.bucketItems);
    if (data.monthlyMissions.length) await db.monthlyMissions.bulkPut(data.monthlyMissions);
    if (data.dailyPlans.length) await db.dailyPlans.bulkPut(data.dailyPlans);
    if (data.tasks.length) await db.tasks.bulkPut(data.tasks);
    if (data.timeBlocks.length) await db.timeBlocks.bulkPut(data.timeBlocks);
    if (data.scheduleTemplates.length) await db.scheduleTemplates.bulkPut(data.scheduleTemplates);
    if (data.calendarOverrides.length) await db.calendarOverrides.bulkPut(data.calendarOverrides);
    if (data.habits.length) await db.habits.bulkPut(data.habits);
    if (data.habitEntries.length) await db.habitEntries.bulkPut(data.habitEntries);
    if (data.learningTargets.length) await db.learningTargets.bulkPut(data.learningTargets);
    if (data.personalRules.length) await db.personalRules.bulkPut(data.personalRules);

    if (data.examRecords?.length) await db.examRecords.bulkPut(data.examRecords);
    if (data.syllabusSubjects?.length) await db.syllabusSubjects.bulkPut(data.syllabusSubjects);
    if (data.syllabusTopics?.length) await db.syllabusTopics.bulkPut(data.syllabusTopics);
    if (data.mockTests?.length) await db.mockTests.bulkPut(data.mockTests);
    if (data.learningPaths?.length) await db.learningPaths.bulkPut(data.learningPaths);
    if (data.careerDecisions?.length) await db.careerDecisions.bulkPut(data.careerDecisions);
    if (data.weeklyReviews?.length) await db.weeklyReviews.bulkPut(data.weeklyReviews);
    if (data.clientRecords?.length) await db.clientRecords.bulkPut(data.clientRecords);
    if (data.transactionRecords?.length) await db.transactionRecords.bulkPut(data.transactionRecords);
    if (data.healthLogs?.length) await db.healthLogs.bulkPut(data.healthLogs);
    if (data.healthAppointments?.length) await db.healthAppointments.bulkPut(data.healthAppointments);
    if (data.journalEntries?.length) await db.journalEntries.bulkPut(data.journalEntries);
  });
}

export async function resetApplicationData(): Promise<void> {
  const allTables = getAllDbTables();
  await db.transaction('rw', allTables, async () => {
    await Promise.all(allTables.map((table) => table.clear()));
  });
  await seedDatabaseIfNeeded();
}
