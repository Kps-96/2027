export type ThemePreference = 'light' | 'dark' | 'system';
export type TimeFormat = '12h' | '24h';

export type DayClassification =
  | 'standard_working'
  | 'fun_friday'
  | 'working_saturday'
  | 'leave_saturday'
  | 'sunday'
  | 'custom_holiday'
  | 'custom_working';

export type DailyMode = 'minimum' | 'normal' | 'high_energy';

export type GoalType = 'primary' | 'secondary' | 'supporting' | 'long_term';
export type GoalStatus =
  | 'backlog'
  | 'planned'
  | 'active'
  | 'in_progress'
  | 'paused'
  | 'completed'
  | 'archived';

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
  targetDate?: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: string;
  goalType: GoalType;
  priority: 'high' | 'medium' | 'low';
  startDate: string;
  targetDate: string;
  status: GoalStatus;
  progress: number;
  milestones: Milestone[];
  weeklyTimeTargetMinutes: number;
  notes: string;
  order: number;
  completionDate?: string;
  createdAt: string;
  updatedAt: string;
}

export type BucketCategory = 'buying' | 'common' | 'health' | 'experiences' | 'reduce';
export type PurchasePriority = 'must_have' | 'important' | 'optional' | 'future';
export type PurchaseStatus =
  | 'researching'
  | 'planned'
  | 'saving'
  | 'ready_to_purchase'
  | 'purchased'
  | 'postponed';

export interface BucketItem {
  id: string;
  category: BucketCategory;
  title: string;
  description: string;
  priority: PurchasePriority;
  status: PurchaseStatus | 'not_started' | 'in_progress' | 'completed' | 'ongoing';
  targetDate?: string;
  // Buying fields
  estimatedPrice?: number;
  actualPrice?: number;
  amountSaved?: number;
  purchaseDate?: string;
  productLink?: string;
  // Common / Experiences fields
  completionCriteria?: string;
  location?: string;
  estimatedBudget?: number;
  actualExpense?: number;
  reflection?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyMission {
  id: string;
  month: number; // 1..12
  year: number;
  title: string;
  primaryObjective: string;
  supportingGoals: string[];
  milestones: Milestone[];
  plannedLearningHours: number;
  actualLearningHours: number;
  progress: number;
  reviewNotes: string;
  status: 'planned' | 'active' | 'paused' | 'completed';
  order: number;
  updatedAt: string;
}

export interface DailyPlan {
  date: string; // YYYY-MM-DD (Primary Key)
  mode: DailyMode;
  mainPriority: string;
  actualSleepHours: number | null;
  bedtime: string;
  wakeUpTime: string;
  exerciseMinutes: number | null;
  examPrepMinutes: number | null;
  techLearningMinutes: number | null;
  freelanceMinutes: number | null;
  screenTimeMinutes: number | null;
  gamingMinutes: number | null;
  mood: number | null; // 1..5
  energyLevel: number | null; // 1..5
  dailyReflection: string;
  tomorrowPriority: string;
  updatedAt: string;
}

export type TaskStatus = 'planned' | 'in_progress' | 'completed' | 'postponed' | 'cancelled';
export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'weekdays' | 'monthly';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  isTopThree: boolean;
  scheduledDate: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  estimatedMinutes: number;
  actualMinutes?: number;
  linkedGoalId?: string;
  status: TaskStatus;
  recurrence: RecurrenceType;
  recurrenceDays?: number[]; // 0..6
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type TimeBlockCategory =
  | 'office'
  | 'sleep'
  | 'exercise'
  | 'exam'
  | 'tech'
  | 'freelance'
  | 'personal'
  | 'leisure'
  | 'break';

export interface TimeBlock {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: TimeBlockCategory;
  startTime: string; // HH:mm
  endTime: string; // HH:mm (can be < startTime for overnight sleep)
  isOptional: boolean;
  isProtected: boolean;
  completed: boolean;
  notes?: string;
}

export interface TemplateBlock {
  id: string;
  title: string;
  category: TimeBlockCategory;
  startTime: string;
  endTime: string;
  isOptional: boolean;
  isProtected: boolean;
}

export type TemplateDayType =
  | 'standard_working'
  | 'fun_friday'
  | 'working_saturday'
  | 'leave_saturday'
  | 'sunday';

export interface ScheduleTemplate {
  id: TemplateDayType;
  name: string;
  blocks: TemplateBlock[];
  updatedAt: string;
}

export type OverrideType =
  | 'holiday'
  | 'custom_working'
  | 'personal_leave'
  | 'extra_working_saturday';

export interface CalendarOverride {
  date: string; // YYYY-MM-DD (Primary Key)
  overrideType: OverrideType;
  label: string;
  notes: string;
}

export type HabitType = 'boolean' | 'minutes' | 'hours' | 'pages' | 'count' | 'max_limit';
export type HabitFrequency = 'daily' | 'weekdays' | 'custom';

export interface Habit {
  id: string;
  name: string;
  category: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  frequency: HabitFrequency;
  selectedWeekdays: number[]; // 0=Sun .. 6=Sat
  targetValue: number;
  unit: string;
  habitType: HabitType;
  isActive: boolean;
  isArchived: boolean;
  restDayBehavior: 'exclude' | 'auto_complete';
  createdAt: string;
}

export interface HabitEntry {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  value: number | null;
  isRestDay: boolean;
  notes?: string;
  updatedAt: string;
}

export interface LearningTarget {
  id: string; // YYYY-MM
  month: number;
  year: number;
  workingDayMinutes: number;
  leaveDayMinutes: number;
  label: string;
  approvedByUser: boolean;
  updatedAt: string;
}

export interface WeeklySubjectFocus {
  weekday: number; // 0=Sun..6=Sat
  dayLabel: string;
  primaryFocus: string;
  supportingActivity: string;
}

export interface PersonalRule {
  id: string;
  text: string;
  isPinnedToDashboard: boolean;
  order: number;
  createdAt: string;
}

export interface AnnualVision {
  id: string; // '2027'
  theme: string;
  visionStatement: string;
  yearTargets: string[];
  updatedAt: string;
}

export interface AppSettings {
  id: string; // 'default'
  appName: string;
  annualTheme: string;
  timezone: string;
  currency: string;
  planningYear: number;
  weekStart: 'monday' | 'sunday';
  timeFormat: TimeFormat;
  officePrepStart: string;
  officeStart: string;
  officeEnd: string;
  officeTravelMinutes: number;
  eveningRelaxEnd: string;
  sleepTargetHours: number;
  wakeUpTime: string;
  bedtime: string;
  workingSaturdays: number[]; // e.g. [1, 3]
  fridayLeisureStart: string;
  fridayBedtime: string;
  activeGoalLimit: number;
  theme: ThemePreference;
  weeklyRotation: WeeklySubjectFocus[];
  lastBackupDate?: string;
  seeded: boolean;
  v2Seeded?: boolean;
  updatedAt: string;
}

export type ExamApplicationStatus =
  | 'not_applied'
  | 'upcoming'
  | 'applied'
  | 'admit_card'
  | 'appeared'
  | 'qualified'
  | 'not_qualified'
  | 'backlog';

export type ExamPreparationStatus =
  | 'not_started'
  | 'planning'
  | 'in_progress'
  | 'revision'
  | 'backlog'
  | 'completed';

export interface ExamRecord {
  id: string;
  name: string;
  authority: string;
  group: string;
  postName: string;
  eligibilityNotes: string;
  notificationUrl: string;
  syllabusUrl: string;
  notificationDate: string;
  appOpenDate: string;
  appCloseDate: string;
  prelimDate: string;
  mainDate: string;
  resultDate: string;
  interviewDate: string;
  applicationStatus: ExamApplicationStatus;
  preparationStatus: ExamPreparationStatus;
  dateVerified: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyllabusSubject {
  id: string;
  examId: string;
  name: string;
  order: number;
}

export type SyllabusTopicStatus =
  | 'not_started'
  | 'reading'
  | 'notes_made'
  | 'revised_1'
  | 'revised_2'
  | 'mastered';

export interface SyllabusTopic {
  id: string;
  subjectId: string;
  examId: string;
  name: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  status: SyllabusTopicStatus;
  resourceLinks: string[];
  notes: string;
  firstReadingDate?: string;
  lastStudiedDate?: string;
  nextRevisionDate?: string;
  questionsAttempted: number;
  correctAnswers: number;
  revisionCount: number;
}

export interface MockTest {
  id: string;
  examId: string;
  testName: string;
  testDate: string;
  subject: string;
  totalQuestions: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  timeTakenMinutes: number;
  marksPerCorrect: number;
  negativeMarks: number;
  score: number;
  accuracy: number;
  weakSubjects: string[];
  notes: string;
}

export interface LearningModule {
  id: string;
  title: string;
  completed: boolean;
}

export interface LearningPath {
  id: string;
  name: string;
  category: string;
  startDate: string;
  targetDate: string;
  modules: LearningModule[];
  projects: string[];
  practiceHours: number;
  certification: string;
  notes: string;
  progress: number;
  status: 'planned' | 'active' | 'paused' | 'completed' | 'backlog';
}

export interface CareerDecision {
  id: string;
  pathName: string;
  offerStatus: string;
  takeHomeSalary: number;
  benefits: string;
  workingHours: string;
  location: string;
  relocationCosts: number;
  careerGrowth: string;
  stability: string;
  upscTime: string;
  notes: string;
}

export interface WeeklyReview {
  id: string;
  weekStart: string;
  weekEnd: string;
  mainMission: string;
  topThreeGoals: string[];
  answers: Record<string, string>;
  nextWeekTargets: string[];
  updatedAt: string;
}

export type ClientStatus =
  | 'lead'
  | 'contacted'
  | 'follow_up'
  | 'proposal_sent'
  | 'negotiating'
  | 'active'
  | 'completed'
  | 'declined';

export interface ClientRecord {
  id: string;
  businessName: string;
  contactPerson: string;
  website: string;
  contactMethod: string;
  serviceRequired: string;
  outreachDate: string;
  followUpDate: string;
  status: ClientStatus;
  expectedValue: number;
  agreedValue: number;
  actualPaid: number;
  notes: string;
}

export type TransactionType =
  | 'income'
  | 'expense'
  | 'savings_contribution'
  | 'savings_withdrawal';

export interface TransactionRecord {
  id: string;
  date: string;
  type: TransactionType;
  category: string;
  amount: number;
  description: string;
  paymentMethod: string;
  linkedPurchaseId?: string;
  notes: string;
}

export interface HealthLog {
  id: string;
  date: string;
  sleepHours: number | null;
  bedtime: string;
  wakeUpTime: string;
  exerciseMinutes: number | null;
  exerciseType: string;
  walkingMinutes: number | null;
  mood: number | null;
  energy: number | null;
  neckDiscomfort: number | null;
  postureNotes: string;
  hairFallNotes: string;
  stomachNotes: string;
  generalNotes: string;
}

export interface HealthAppointment {
  id: string;
  date: string;
  doctorOrClinic: string;
  concern: string;
  notes: string;
  followUpDate?: string;
  completed: boolean;
}

export type JournalEntryType =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'annual'
  | 'reflection'
  | 'experience';

export interface JournalEntry {
  id: string;
  date: string;
  type: JournalEntryType;
  title: string;
  content: string;
  mood: number | null;
  linkedGoalId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackupPayload {
  app: 'Stream Maintainer';
  schemaVersion: number;
  exportedAt: string;
  data: {
    settings: AppSettings[];
    annualVision: AnnualVision[];
    goals: Goal[];
    bucketItems: BucketItem[];
    monthlyMissions: MonthlyMission[];
    dailyPlans: DailyPlan[];
    tasks: TaskItem[];
    timeBlocks: TimeBlock[];
    scheduleTemplates: ScheduleTemplate[];
    calendarOverrides: CalendarOverride[];
    habits: Habit[];
    habitEntries: HabitEntry[];
    learningTargets: LearningTarget[];
    personalRules: PersonalRule[];
    examRecords?: ExamRecord[];
    syllabusSubjects?: SyllabusSubject[];
    syllabusTopics?: SyllabusTopic[];
    mockTests?: MockTest[];
    learningPaths?: LearningPath[];
    careerDecisions?: CareerDecision[];
    weeklyReviews?: WeeklyReview[];
    clientRecords?: ClientRecord[];
    transactionRecords?: TransactionRecord[];
    healthLogs?: HealthLog[];
    healthAppointments?: HealthAppointment[];
    journalEntries?: JournalEntry[];
  };
}
