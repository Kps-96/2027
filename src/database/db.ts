import Dexie, { type Table } from 'dexie';
import type {
  AnnualVision,
  AppSettings,
  BucketItem,
  CalendarOverride,
  CareerDecision,
  ClientRecord,
  DailyPlan,
  ExamRecord,
  Goal,
  Habit,
  HabitEntry,
  HealthAppointment,
  HealthLog,
  JournalEntry,
  LearningPath,
  LearningTarget,
  MockTest,
  MonthlyMission,
  PersonalRule,
  ScheduleTemplate,
  SyllabusSubject,
  SyllabusTopic,
  TaskItem,
  TimeBlock,
  TransactionRecord,
  WeeklyReview,
} from '../types';

export const CURRENT_SCHEMA_VERSION = 2;

export class StreamMaintainerDB extends Dexie {
  settings!: Table<AppSettings, string>;
  annualVision!: Table<AnnualVision, string>;
  goals!: Table<Goal, string>;
  bucketItems!: Table<BucketItem, string>;
  monthlyMissions!: Table<MonthlyMission, string>;
  dailyPlans!: Table<DailyPlan, string>;
  tasks!: Table<TaskItem, string>;
  timeBlocks!: Table<TimeBlock, string>;
  scheduleTemplates!: Table<ScheduleTemplate, string>;
  calendarOverrides!: Table<CalendarOverride, string>;
  habits!: Table<Habit, string>;
  habitEntries!: Table<HabitEntry, string>;
  learningTargets!: Table<LearningTarget, string>;
  personalRules!: Table<PersonalRule, string>;
  examRecords!: Table<ExamRecord, string>;
  syllabusSubjects!: Table<SyllabusSubject, string>;
  syllabusTopics!: Table<SyllabusTopic, string>;
  mockTests!: Table<MockTest, string>;
  learningPaths!: Table<LearningPath, string>;
  careerDecisions!: Table<CareerDecision, string>;
  weeklyReviews!: Table<WeeklyReview, string>;
  clientRecords!: Table<ClientRecord, string>;
  transactionRecords!: Table<TransactionRecord, string>;
  healthLogs!: Table<HealthLog, string>;
  healthAppointments!: Table<HealthAppointment, string>;
  journalEntries!: Table<JournalEntry, string>;

  constructor() {
    super('StreamMaintainer2027');

    this.version(1).stores({
      settings: 'id',
      annualVision: 'id',
      goals: 'id, goalType, status, order',
      bucketItems: 'id, category, priority, status',
      monthlyMissions: 'id, month, year, status, order',
      dailyPlans: 'date',
      tasks: 'id, scheduledDate, status, priority, isTopThree, linkedGoalId',
      timeBlocks: 'id, date, category',
      scheduleTemplates: 'id',
      calendarOverrides: 'date, overrideType',
      habits: 'id, isActive, isArchived, category',
      habitEntries: 'id, habitId, date, [habitId+date]',
      learningTargets: 'id, month, year',
      personalRules: 'id, order, isPinnedToDashboard',
    });

    this.version(2).stores({
      settings: 'id',
      annualVision: 'id',
      goals: 'id, goalType, status, order',
      bucketItems: 'id, category, priority, status',
      monthlyMissions: 'id, month, year, status, order',
      dailyPlans: 'date',
      tasks: 'id, scheduledDate, status, priority, isTopThree, linkedGoalId',
      timeBlocks: 'id, date, category',
      scheduleTemplates: 'id',
      calendarOverrides: 'date, overrideType',
      habits: 'id, isActive, isArchived, category',
      habitEntries: 'id, habitId, date, [habitId+date]',
      learningTargets: 'id, month, year',
      personalRules: 'id, order, isPinnedToDashboard',
      examRecords: 'id, authority, group, applicationStatus, preparationStatus',
      syllabusSubjects: 'id, examId, order',
      syllabusTopics: 'id, subjectId, examId, status, priority, nextRevisionDate',
      mockTests: 'id, examId, testDate, subject',
      learningPaths: 'id, category, status',
      careerDecisions: 'id, pathName, offerStatus',
      weeklyReviews: 'id, weekStart, weekEnd',
      clientRecords: 'id, status, outreachDate, followUpDate',
      transactionRecords: 'id, date, type, category, linkedPurchaseId',
      healthLogs: 'id, date',
      healthAppointments: 'id, date, completed, followUpDate',
      journalEntries: 'id, date, type, linkedGoalId',
    });
  }
}

export const db = new StreamMaintainerDB();
