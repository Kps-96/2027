import { db } from './db';
import { GOVT_HOLIDAYS_2027 } from './govtHolidays2027';
import type {
  AnnualVision,
  AppSettings,
  BucketItem,
  CareerDecision,
  ExamRecord,
  Goal,
  Habit,
  LearningPath,
  LearningTarget,
  MonthlyMission,
  PersonalRule,
  ScheduleTemplate,
  SyllabusSubject,
  WeeklySubjectFocus,
} from '../types';

const nowIso = () => new Date().toISOString();

export const DEFAULT_WEEKLY_ROTATION: WeeklySubjectFocus[] = [
  { weekday: 1, dayLabel: 'Monday', primaryFocus: 'Full-stack development', supportingActivity: 'JavaScript or TypeScript practice' },
  { weekday: 2, dayLabel: 'Tuesday', primaryFocus: 'TNPSC preparation', supportingActivity: 'Current affairs and revision' },
  { weekday: 3, dayLabel: 'Wednesday', primaryFocus: 'Technical learning', supportingActivity: 'AI and emerging technologies' },
  { weekday: 4, dayLabel: 'Thursday', primaryFocus: 'Freelancing and Lo-Velora', supportingActivity: 'Portfolio and LinkedIn' },
  { weekday: 5, dayLabel: 'Friday', primaryFocus: 'Fun Friday', supportingActivity: 'Rest and entertainment' },
  { weekday: 6, dayLabel: 'Saturday', primaryFocus: 'Weekly revision / Projects', supportingActivity: 'Working Sat: light revision · Leave Sat: projects & Lo-Velora' },
  { weekday: 0, dayLabel: 'Sunday', primaryFocus: 'TNPSC preparation', supportingActivity: 'Weekly review and personal growth' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'default',
  appName: 'Stream Maintainer',
  annualTheme: '2027 — My Year of Transformation',
  timezone: 'Asia/Kolkata',
  currency: 'INR',
  planningYear: 2027,
  weekStart: 'monday',
  timeFormat: '12h',
  officePrepStart: '07:30',
  officeStart: '09:30',
  officeEnd: '19:00',
  officeTravelMinutes: 20,
  eveningRelaxEnd: '20:30',
  sleepTargetHours: 7,
  wakeUpTime: '05:30',
  bedtime: '22:30',
  workingSaturdays: [1, 3, 5],
  fridayLeisureStart: '20:00',
  fridayBedtime: '23:30',
  activeGoalLimit: 3,
  theme: 'light',
  weeklyRotation: DEFAULT_WEEKLY_ROTATION,
  seeded: true,
  updatedAt: nowIso(),
};

export const DEFAULT_VISION: AnnualVision = {
  id: '2027',
  theme: '2027 — My Year of Transformation',
  visionStatement:
    'Become a person I respect, discover a meaningful purpose in life, develop discipline, become a stronger IT professional, improve my financial independence, build a healthier lifestyle and make consistent progress towards government service and personal growth.',
  yearTargets: [
    'Become more disciplined and build a sustainable routine beyond 2027.',
    'Prepare seriously for a suitable TNPSC examination (Group II/IIA).',
    'Strengthen full-stack skills for higher-paying IT opportunities.',
    'Build a professional portfolio and secure at least one Lo-Velora freelance client.',
    'Improve physical and mental strength, sleep hygiene, and reduce unnecessary screen time.',
    'Improve financial management, complete must-have purchases, and create meaningful memories.',
  ],
  updatedAt: nowIso(),
};

export const DEFAULT_TEMPLATES: ScheduleTemplate[] = [
  {
    id: 'standard_working',
    name: 'Monday–Thursday (Standard Working Day)',
    updatedAt: nowIso(),
    blocks: [
      { id: 'sw-1', title: 'Exercise & physical fitness', category: 'exercise', startTime: '05:30', endTime: '06:30', isOptional: false, isProtected: false },
      { id: 'sw-2', title: 'Newspaper & current affairs', category: 'exam', startTime: '06:30', endTime: '06:50', isOptional: false, isProtected: false },
      { id: 'sw-3', title: 'TNPSC subject preparation', category: 'exam', startTime: '06:50', endTime: '07:20', isOptional: false, isProtected: false },
      { id: 'sw-4', title: 'Revision & short notes', category: 'exam', startTime: '07:20', endTime: '07:30', isOptional: false, isProtected: false },
      { id: 'sw-5', title: 'Breakfast, personal care & office prep', category: 'personal', startTime: '07:30', endTime: '09:00', isOptional: false, isProtected: false },
      { id: 'sw-6', title: 'Travel to office & arrival buffer', category: 'personal', startTime: '09:00', endTime: '09:30', isOptional: false, isProtected: false },
      { id: 'sw-7', title: 'Office work', category: 'office', startTime: '09:30', endTime: '19:00', isOptional: false, isProtected: true },
      { id: 'sw-8', title: 'Return travel, dinner & relaxation', category: 'personal', startTime: '19:00', endTime: '20:30', isOptional: false, isProtected: false },
      { id: 'sw-9', title: 'Primary learning session', category: 'tech', startTime: '20:30', endTime: '21:15', isOptional: false, isProtected: false },
      { id: 'sw-10', title: 'Short break', category: 'break', startTime: '21:15', endTime: '21:30', isOptional: true, isProtected: false },
      { id: 'sw-11', title: 'Practical work or revision', category: 'tech', startTime: '21:30', endTime: '22:00', isOptional: true, isProtected: false },
      { id: 'sw-12', title: 'Daily review & wind down', category: 'personal', startTime: '22:00', endTime: '22:30', isOptional: false, isProtected: false },
      { id: 'sw-13', title: 'Protected Sleep (7h)', category: 'sleep', startTime: '22:30', endTime: '05:30', isOptional: false, isProtected: true },
    ],
  },
  {
    id: 'fun_friday',
    name: 'Fun Friday',
    updatedAt: nowIso(),
    blocks: [
      { id: 'ff-1', title: 'Exercise & physical fitness', category: 'exercise', startTime: '05:30', endTime: '06:30', isOptional: false, isProtected: false },
      { id: 'ff-2', title: 'Newspaper & exam preparation', category: 'exam', startTime: '06:30', endTime: '07:30', isOptional: false, isProtected: false },
      { id: 'ff-3', title: 'Office preparation', category: 'personal', startTime: '07:30', endTime: '09:00', isOptional: false, isProtected: false },
      { id: 'ff-4', title: 'Travel & arrival', category: 'personal', startTime: '09:00', endTime: '09:30', isOptional: false, isProtected: false },
      { id: 'ff-5', title: 'Office work', category: 'office', startTime: '09:30', endTime: '19:00', isOptional: false, isProtected: true },
      { id: 'ff-6', title: 'Return travel & dinner', category: 'personal', startTime: '19:00', endTime: '20:00', isOptional: false, isProtected: false },
      { id: 'ff-7', title: 'Fun Friday — Gaming, movies, friends, hobbies', category: 'leisure', startTime: '20:00', endTime: '23:15', isOptional: false, isProtected: false },
      { id: 'ff-8', title: 'Wind down', category: 'personal', startTime: '23:15', endTime: '23:30', isOptional: false, isProtected: false },
      { id: 'ff-9', title: 'Sleep', category: 'sleep', startTime: '23:30', endTime: '06:30', isOptional: false, isProtected: true },
    ],
  },
  {
    id: 'working_saturday',
    name: 'Working Saturday (1st & 3rd Saturdays)',
    updatedAt: nowIso(),
    blocks: [
      { id: 'ws-1', title: 'Exercise & physical fitness', category: 'exercise', startTime: '05:30', endTime: '06:30', isOptional: false, isProtected: false },
      { id: 'ws-2', title: 'Exam prep & weekly revision', category: 'exam', startTime: '06:30', endTime: '07:30', isOptional: false, isProtected: false },
      { id: 'ws-3', title: 'Office preparation', category: 'personal', startTime: '07:30', endTime: '09:00', isOptional: false, isProtected: false },
      { id: 'ws-4', title: 'Travel & arrival', category: 'personal', startTime: '09:00', endTime: '09:30', isOptional: false, isProtected: false },
      { id: 'ws-5', title: 'Office work', category: 'office', startTime: '09:30', endTime: '19:00', isOptional: false, isProtected: true },
      { id: 'ws-6', title: 'Dinner, travel & relaxation', category: 'personal', startTime: '19:00', endTime: '20:30', isOptional: false, isProtected: false },
      { id: 'ws-7', title: 'Light revision or pending weekly task', category: 'exam', startTime: '20:30', endTime: '21:15', isOptional: true, isProtected: false },
      { id: 'ws-8', title: 'Finance & bucket list review', category: 'personal', startTime: '21:15', endTime: '21:30', isOptional: true, isProtected: false },
      { id: 'ws-9', title: 'Personal time & wind down', category: 'leisure', startTime: '21:30', endTime: '22:30', isOptional: false, isProtected: false },
      { id: 'ws-10', title: 'Protected Sleep', category: 'sleep', startTime: '22:30', endTime: '05:30', isOptional: false, isProtected: true },
    ],
  },
  {
    id: 'leave_saturday',
    name: 'Leave Saturday (2nd, 4th & 5th Saturdays)',
    updatedAt: nowIso(),
    blocks: [
      { id: 'ls-1', title: 'Exercise or walking', category: 'exercise', startTime: '06:30', endTime: '07:30', isOptional: false, isProtected: false },
      { id: 'ls-2', title: 'Breakfast & personal care', category: 'personal', startTime: '07:30', endTime: '08:30', isOptional: false, isProtected: false },
      { id: 'ls-3', title: 'Technical learning', category: 'tech', startTime: '08:30', endTime: '10:30', isOptional: false, isProtected: false },
      { id: 'ls-4', title: 'Break', category: 'break', startTime: '10:30', endTime: '11:00', isOptional: true, isProtected: false },
      { id: 'ls-5', title: 'Portfolio & project development', category: 'tech', startTime: '11:00', endTime: '12:30', isOptional: true, isProtected: false },
      { id: 'ls-6', title: 'Lunch & rest', category: 'personal', startTime: '12:30', endTime: '14:00', isOptional: false, isProtected: false },
      { id: 'ls-7', title: 'Lo-Velora & freelance outreach', category: 'freelance', startTime: '14:00', endTime: '15:30', isOptional: true, isProtected: false },
      { id: 'ls-8', title: 'Personal time, errands, family or rest', category: 'leisure', startTime: '15:30', endTime: '18:00', isOptional: true, isProtected: false },
      { id: 'ls-9', title: 'Reading or communication practice', category: 'personal', startTime: '18:00', endTime: '19:00', isOptional: true, isProtected: false },
      { id: 'ls-10', title: 'Dinner & leisure', category: 'leisure', startTime: '19:00', endTime: '21:00', isOptional: false, isProtected: false },
      { id: 'ls-11', title: 'Progress review & wind down', category: 'personal', startTime: '21:00', endTime: '22:30', isOptional: false, isProtected: false },
      { id: 'ls-12', title: 'Protected Sleep', category: 'sleep', startTime: '22:30', endTime: '06:30', isOptional: false, isProtected: true },
    ],
  },
  {
    id: 'sunday',
    name: 'Sunday (Exam Prep, Review & Recovery)',
    updatedAt: nowIso(),
    blocks: [
      { id: 'su-1', title: 'Wake up, walking or exercise', category: 'exercise', startTime: '07:00', endTime: '08:00', isOptional: false, isProtected: false },
      { id: 'su-2', title: 'Breakfast & personal care', category: 'personal', startTime: '08:00', endTime: '09:00', isOptional: false, isProtected: false },
      { id: 'su-3', title: 'TNPSC preparation', category: 'exam', startTime: '09:00', endTime: '11:00', isOptional: false, isProtected: false },
      { id: 'su-4', title: 'Break', category: 'break', startTime: '11:00', endTime: '11:30', isOptional: true, isProtected: false },
      { id: 'su-5', title: 'Revision or mock test', category: 'exam', startTime: '11:30', endTime: '12:30', isOptional: true, isProtected: false },
      { id: 'su-6', title: 'Lunch & rest', category: 'personal', startTime: '12:30', endTime: '14:30', isOptional: false, isProtected: false },
      { id: 'su-7', title: 'Optional project or pending mission', category: 'tech', startTime: '14:30', endTime: '16:00', isOptional: true, isProtected: false },
      { id: 'su-8', title: 'Family, friends, outing or hobby', category: 'leisure', startTime: '16:00', endTime: '18:00', isOptional: false, isProtected: false },
      { id: 'su-9', title: 'Weekly review & planning (20–30m)', category: 'personal', startTime: '18:00', endTime: '19:00', isOptional: false, isProtected: false },
      { id: 'su-10', title: 'Dinner & relaxation', category: 'leisure', startTime: '19:00', endTime: '20:30', isOptional: false, isProtected: false },
      { id: 'su-11', title: 'Reading, journaling or personal time', category: 'personal', startTime: '20:30', endTime: '21:30', isOptional: true, isProtected: false },
      { id: 'su-12', title: 'Wind down', category: 'personal', startTime: '21:30', endTime: '22:30', isOptional: false, isProtected: false },
      { id: 'su-13', title: 'Protected Sleep', category: 'sleep', startTime: '22:30', endTime: '05:30', isOptional: false, isProtected: true },
    ],
  },
];

export const DEFAULT_GOALS: Goal[] = [
  {
    id: 'goal-1',
    title: 'Establish a sustainable daily routine',
    description: 'Build consistency with sleep (7h+), morning exercise, and focused daily learning without burnout.',
    category: 'Discipline & Routine',
    goalType: 'supporting',
    priority: 'high',
    startDate: '2027-01-01',
    targetDate: '2027-03-31',
    status: 'active',
    progress: 0,
    milestones: [
      { id: 'gm-1', title: 'Complete 14 days of consistent 7h+ sleep', completed: false },
      { id: 'gm-2', title: 'Maintain 80% weekly habit consistency in January', completed: false },
    ],
    weeklyTimeTargetMinutes: 420,
    notes: 'Protect sleep first. Use Minimum Day mode when exhausted.',
    order: 1,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
  {
    id: 'goal-2',
    title: 'Identify and prepare for TNPSC Group II / IIA',
    description: 'Confirm eligibility, download official syllabus, attempt diagnostic paper, and complete first syllabus cycle.',
    category: 'Government Exams',
    goalType: 'primary',
    priority: 'high',
    startDate: '2027-01-01',
    targetDate: '2027-12-31',
    status: 'active',
    progress: 0,
    milestones: [
      { id: 'gm-3', title: 'Verify eligibility & download official TNPSC syllabus', completed: false },
      { id: 'gm-4', title: 'Attempt diagnostic previous-year paper', completed: false },
      { id: 'gm-5', title: 'Complete first syllabus cycle', completed: false },
    ],
    weeklyTimeTargetMinutes: 360,
    notes: 'Morning 6:30–7:30 AM + Tuesday evening + Sunday morning.',
    order: 2,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
  {
    id: 'goal-3',
    title: 'Strengthen full-stack development for higher-paying IT role',
    description: 'Progress sequentially through JS/TS, React, Node/Express, MongoDB/SQL, production projects, and interview prep.',
    category: 'Technical Career',
    goalType: 'secondary',
    priority: 'high',
    startDate: '2027-01-01',
    targetDate: '2027-11-30',
    status: 'active',
    progress: 0,
    milestones: [
      { id: 'gm-6', title: 'JavaScript & TypeScript fundamentals', completed: false },
      { id: 'gm-7', title: 'Build 1 production-quality full-stack app', completed: false },
    ],
    weeklyTimeTargetMinutes: 300,
    notes: 'One primary technical path at a time.',
    order: 3,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
  {
    id: 'goal-4',
    title: 'Develop Lo-Velora & secure first paying freelance client',
    description: 'Improve portfolio website, define service packages, and run consistent client outreach.',
    category: 'Freelancing',
    goalType: 'supporting',
    priority: 'medium',
    startDate: '2027-03-01',
    targetDate: '2027-09-30',
    status: 'planned',
    progress: 0,
    milestones: [
      { id: 'gm-8', title: 'Update Lo-Velora portfolio & service packages', completed: false },
      { id: 'gm-9', title: 'Secure at least 1 paying freelance client', completed: false },
    ],
    weeklyTimeTargetMinutes: 150,
    notes: 'Initial milestone: 1 paying client.',
    order: 4,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
  {
    id: 'goal-5',
    title: 'UPSC Civil Services Examination (Long-term)',
    description: 'Long-term IAS ambition after building financial stability and evaluating TNPSC pathway.',
    category: 'Government Exams',
    goalType: 'long_term',
    priority: 'low',
    startDate: '2027-01-01',
    targetDate: '2028-12-31',
    status: 'backlog',
    progress: 0,
    milestones: [],
    weeklyTimeTargetMinutes: 0,
    notes: 'Kept in backlog without daily pressure during 2027 foundation.',
    order: 5,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
];

export const DEFAULT_BUCKET_ITEMS: BucketItem[] = [
  // 6.1 Buying bucket list
  { id: 'b-buy-1', category: 'buying', title: 'Laptop table', description: 'Ergonomic laptop table for home study and work.', priority: 'must_have', status: 'planned', estimatedPrice: 0, amountSaved: 0, notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-buy-2', category: 'buying', title: 'Laptop stand', description: 'Adjustable stand to improve neck posture.', priority: 'must_have', status: 'planned', estimatedPrice: 0, amountSaved: 0, notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-buy-3', category: 'buying', title: 'Bike', description: 'Personal two-wheeler purchase when financially ready.', priority: 'optional', status: 'researching', estimatedPrice: 0, amountSaved: 0, notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-buy-4', category: 'buying', title: 'Mobile phone', description: 'Upgrade phone when needed and budgeted.', priority: 'optional', status: 'researching', estimatedPrice: 0, amountSaved: 0, notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-buy-5', category: 'buying', title: 'Additional must-have purchase — name to be confirmed', description: 'Placeholder from handwritten list; edit once confirmed.', priority: 'must_have', status: 'researching', estimatedPrice: 0, amountSaved: 0, notes: 'Edit item name when confirmed.', createdAt: nowIso(), updatedAt: nowIso() },

  // 6.2 Common bucket list
  { id: 'b-com-1', category: 'common', title: 'Get at least one freelance client', description: 'Secure first paying client for Lo-Velora.', priority: 'important', status: 'not_started', completionCriteria: 'Signed project and initial payment received.', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-com-2', category: 'common', title: 'Build or improve my portfolio website', description: 'Showcase full-stack, UI/UX, and Drupal projects.', priority: 'important', status: 'not_started', completionCriteria: 'Live deployed portfolio with case studies.', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-com-3', category: 'common', title: 'Attempt one suitable government examination', description: 'Prepare and appear for eligible TNPSC exam.', priority: 'must_have', status: 'not_started', completionCriteria: 'Application submitted and exam attempted.', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-com-4', category: 'common', title: 'Develop strong technical skills', description: 'Master JS/TS, React, Node.js, and databases.', priority: 'must_have', status: 'not_started', completionCriteria: 'Production-ready full-stack project completed.', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-com-5', category: 'common', title: 'Complete certifications in AI and upcoming technologies', description: 'Complete one focused, practical AI/tech certification.', priority: 'optional', status: 'not_started', completionCriteria: 'Certificate earned.', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-com-6', category: 'common', title: 'Maintain LinkedIn consistently', description: 'Share progress, projects, and network professionally.', priority: 'important', status: 'not_started', completionCriteria: 'Consistent weekly/bi-weekly updates.', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-com-7', category: 'common', title: 'Learn trading and financial markets', description: 'Financial literacy and market concepts (not treated as guaranteed income).', priority: 'optional', status: 'not_started', completionCriteria: 'Complete market fundamentals & optional paper trading.', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-com-8', category: 'common', title: 'Read books', description: 'Build a steady reading habit outside screens.', priority: 'important', status: 'not_started', completionCriteria: 'Consistent reading habit across 2027.', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-com-9', category: 'common', title: 'Develop strong communication skills', description: 'Practice spoken English and professional communication.', priority: 'important', status: 'not_started', completionCriteria: 'Regular speaking & writing practice.', notes: '', createdAt: nowIso(), updatedAt: nowIso() },

  // 6.3 Health improvement bucket list
  { id: 'b-hth-1', category: 'health', title: 'Improve physical strength', description: 'Consistent morning exercise and strength routines.', priority: 'must_have', status: 'ongoing', notes: 'Supportive actions only; not a medical diagnosis.', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-hth-2', category: 'health', title: 'Improve mental strength', description: 'Protect sleep, reduce overthinking, practice mindfulness.', priority: 'must_have', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-hth-3', category: 'health', title: 'Address hair fall concerns', description: 'Track supportive habits, nutrition, and medical consultations.', priority: 'important', status: 'ongoing', notes: 'Log appointments and professional advice.', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-hth-4', category: 'health', title: 'Address stomach health concerns', description: 'Track diet timing, hydration, and doctor follow-ups.', priority: 'important', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-hth-5', category: 'health', title: 'Improve neck pain and posture', description: 'Use laptop stand, take movement breaks, ergonomic setup.', priority: 'must_have', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },

  // 6.4 Experiences & memories
  { id: 'b-exp-1', category: 'experiences', title: 'Take at least one meaningful trip', description: 'Plan a refreshing trip in 2027 without guilt.', priority: 'important', status: 'planned', estimatedBudget: 0, actualExpense: 0, notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-exp-2', category: 'experiences', title: 'Add new experiences throughout the year', description: 'Try new places, events, and hobbies.', priority: 'optional', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-exp-3', category: 'experiences', title: 'Create meaningful memories', description: 'Spend quality time with family and friends.', priority: 'important', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-exp-4', category: 'experiences', title: 'Explore personal interests outside work and studying', description: 'Keep life balanced and enjoyable.', priority: 'optional', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },

  // 6.5 Activities to reduce
  { id: 'b-red-1', category: 'reduce', title: 'Excessive recreational screen time', description: 'Measure daily recreational screen time in minutes.', priority: 'must_have', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-red-2', category: 'reduce', title: 'Social media scrolling & reels', description: 'Avoid opening social media immediately after waking up.', priority: 'must_have', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-red-3', category: 'reduce', title: 'Unplanned laptop gaming', description: 'Keep gaming intentional; Fun Friday is a planned exception.', priority: 'important', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-red-4', category: 'reduce', title: 'Procrastination & laziness', description: 'Complete one meaningful task before entertainment.', priority: 'must_have', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
  { id: 'b-red-5', category: 'reduce', title: 'Overthinking', description: 'Write down the next actionable step when stuck.', priority: 'important', status: 'ongoing', notes: '', createdAt: nowIso(), updatedAt: nowIso() },
];

export const DEFAULT_MONTHLY_MISSIONS: MonthlyMission[] = [
  {
    id: 'mission-2027-01', month: 1, year: 2027,
    title: 'January — Discipline and foundation',
    primaryObjective: 'Establish a sustainable daily routine, start using Stream Maintainer, and understand TNPSC options.',
    supportingGoals: ['Sleep & exercise habits', 'Newspaper reading', 'Diagnostic PYQ paper'],
    milestones: [
      { id: 'm1-1', title: 'Establish sustainable daily routine & 7h+ sleep', completed: false },
      { id: 'm1-2', title: 'Confirm TNPSC eligibility & download official syllabus', completed: false },
      { id: 'm1-3', title: 'Attempt diagnostic previous-year paper', completed: false },
      { id: 'm1-4', title: 'Start consistent technical learning & expense tracking', completed: false },
    ],
    plannedLearningHours: 36, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'active', order: 1, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-02', month: 2, year: 2027,
    title: 'February — Technical and exam fundamentals',
    primaryObjective: 'Strengthen JavaScript fundamentals and continue TNPSC polity & history.',
    supportingGoals: ['Aptitude practice', 'One small technical project'],
    milestones: [
      { id: 'm2-1', title: 'Strengthen JavaScript fundamentals', completed: false },
      { id: 'm2-2', title: 'Study Indian Polity & Tamil Nadu History', completed: false },
      { id: 'm2-3', title: 'Complete one small technical project', completed: false },
    ],
    plannedLearningHours: 45, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 2, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-03', month: 3, year: 2027,
    title: 'March — Portfolio development',
    primaryObjective: 'Improve React & TypeScript, develop portfolio, and review Q1 achievements.',
    supportingGoals: ['Document professional projects', 'Reading & communication'],
    milestones: [
      { id: 'm3-1', title: 'Improve React and TypeScript skills', completed: false },
      { id: 'm3-2', title: 'Build/improve portfolio website', completed: false },
      { id: 'm3-3', title: 'Review Q1 achievements & TNPSC syllabus progress', completed: false },
    ],
    plannedLearningHours: 52, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 3, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-04', month: 4, year: 2027,
    title: 'April — AI and certifications',
    primaryObjective: 'Select one relevant AI or emerging tech course and work towards one certification.',
    supportingGoals: ['Avoid multiple simultaneous courses', 'Continue exam prep'],
    milestones: [
      { id: 'm4-1', title: 'Select & complete practical AI/tech modules', completed: false },
      { id: 'm4-2', title: 'Work towards one useful certification', completed: false },
    ],
    plannedLearningHours: 54, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 4, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-05', month: 5, year: 2027,
    title: 'May — Freelancing and outreach',
    primaryObjective: 'Improve Lo-Velora service presentation and build a repeatable client outreach process.',
    supportingGoals: ['Portfolio case studies', 'Track replies & follow-ups'],
    milestones: [
      { id: 'm5-1', title: 'Prepare Lo-Velora service packages & case studies', completed: false },
      { id: 'm5-2', title: 'Contact potential clients & track follow-ups', completed: false },
    ],
    plannedLearningHours: 60, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 5, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-06', month: 6, year: 2027,
    title: 'June — Communication and professional presence',
    primaryObjective: 'Improve spoken English, maintain LinkedIn, update resume, and review H1 progress.',
    supportingGoals: ['TNPSC syllabus coverage review', 'H1 financial review'],
    milestones: [
      { id: 'm6-1', title: 'Update resume & maintain LinkedIn consistently', completed: false },
      { id: 'm6-2', title: 'Review H1 TNPSC & financial progress', completed: false },
    ],
    plannedLearningHours: 60, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 6, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-07', month: 7, year: 2027,
    title: 'July — Client acquisition and career growth',
    primaryObjective: 'Work towards securing a paying freelance client and review official TNPSC notifications.',
    supportingGoals: ['Technical project development', 'Revision & mock tests'],
    milestones: [
      { id: 'm7-1', title: 'Work towards securing 1 paying freelance client', completed: false },
      { id: 'm7-2', title: 'Review official TNPSC notifications & eligibility', completed: false },
    ],
    plannedLearningHours: 60, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 7, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-08', month: 8, year: 2027,
    title: 'August — Financial literacy',
    primaryObjective: 'Improve budgeting, track savings, and learn financial market fundamentals.',
    supportingGoals: ['Review purchase goals', 'Continue technical learning'],
    milestones: [
      { id: 'm8-1', title: 'Learn financial market & risk fundamentals', completed: false },
      { id: 'm8-2', title: 'Review savings & purchase goals', completed: false },
    ],
    plannedLearningHours: 60, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 8, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-09', month: 9, year: 2027,
    title: 'September — Career readiness',
    primaryObjective: 'Practice technical interviews, strengthen backend development, and evaluate IT roles.',
    supportingGoals: ['Resume & portfolio polish', 'TNPSC notifications check'],
    milestones: [
      { id: 'm9-1', title: 'Strengthen backend & practice technical interviews', completed: false },
      { id: 'm9-2', title: 'Identify suitable IT roles & required skills', completed: false },
    ],
    plannedLearningHours: 60, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 9, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-10', month: 10, year: 2027,
    title: 'October — Examination focus',
    primaryObjective: 'Check official TNPSC notifications, apply if eligible, and increase timed revision.',
    supportingGoals: ['Maintain technical skills without overload'],
    milestones: [
      { id: 'm10-1', title: 'Apply for suitable TNPSC examinations if eligible', completed: false },
      { id: 'm10-2', title: 'Increase revision & timed practice tests', completed: false },
    ],
    plannedLearningHours: 60, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 10, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-11', month: 11, year: 2027,
    title: 'November — Experiences and completion',
    primaryObjective: 'Plan a meaningful trip, complete pending goals, and build personal memories.',
    supportingGoals: ['Review savings', 'Finish outstanding learning milestones'],
    milestones: [
      { id: 'm11-1', title: 'Plan and take a meaningful trip', completed: false },
      { id: 'm11-2', title: 'Complete priority pending goals', completed: false },
    ],
    plannedLearningHours: 50, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 11, updatedAt: nowIso(),
  },
  {
    id: 'mission-2027-12', month: 12, year: 2027,
    title: 'December — Annual transformation review',
    primaryObjective: 'Review the entire year honestly and prepare the 2028 roadmap.',
    supportingGoals: ['Evaluate TNPSC & IT progress', 'Carry forward unfinished goals intentionally'],
    milestones: [
      { id: 'm12-1', title: 'Complete 2027 Annual Transformation Review', completed: false },
      { id: 'm12-2', title: 'Prepare 2028 roadmap', completed: false },
    ],
    plannedLearningHours: 45, actualLearningHours: 0, progress: 0, reviewNotes: '', status: 'planned', order: 12, updatedAt: nowIso(),
  },
];

export const DEFAULT_HABITS: Habit[] = [
  {
    id: 'habit-sleep', name: 'Sleep Target (7h+)', category: 'Health',
    description: 'Protect at least 7 hours of sleep before sacrificing it for tasks.',
    startDate: '2027-01-01', frequency: 'daily', selectedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    targetValue: 7, unit: 'hours', habitType: 'hours', isActive: true, isArchived: false,
    restDayBehavior: 'exclude', createdAt: nowIso(),
  },
  {
    id: 'habit-exercise', name: 'Exercise / Movement', category: 'Health',
    description: 'Morning workout, walking, or strength training (30–60 min).',
    startDate: '2027-01-01', frequency: 'daily', selectedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    targetValue: 30, unit: 'min', habitType: 'minutes', isActive: true, isArchived: false,
    restDayBehavior: 'exclude', createdAt: nowIso(),
  },
  {
    id: 'habit-exam', name: 'Government Exam Prep', category: 'TNPSC',
    description: 'Newspaper, current affairs, or TNPSC subject preparation.',
    startDate: '2027-01-01', frequency: 'daily', selectedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    targetValue: 30, unit: 'min', habitType: 'minutes', isActive: true, isArchived: false,
    restDayBehavior: 'exclude', createdAt: nowIso(),
  },
  {
    id: 'habit-tech', name: 'Technical Learning', category: 'Career',
    description: 'Focused full-stack practice, coding, or project work.',
    startDate: '2027-01-01', frequency: 'custom', selectedWeekdays: [1, 3, 4, 6],
    targetValue: 45, unit: 'min', habitType: 'minutes', isActive: true, isArchived: false,
    restDayBehavior: 'exclude', createdAt: nowIso(),
  },
  {
    id: 'habit-screen', name: 'Controlled Screen Time', category: 'Discipline',
    description: 'Keep recreational screen time / scrolling under daily limit.',
    startDate: '2027-01-01', frequency: 'daily', selectedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    targetValue: 60, unit: 'min max', habitType: 'max_limit', isActive: true, isArchived: false,
    restDayBehavior: 'exclude', createdAt: nowIso(),
  },
  {
    id: 'habit-review', name: 'Daily Planning & Review', category: 'Discipline',
    description: 'Check tomorrow’s priority and wind down intentionally.',
    startDate: '2027-01-01', frequency: 'daily', selectedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    targetValue: 1, unit: 'done', habitType: 'boolean', isActive: true, isArchived: false,
    restDayBehavior: 'exclude', createdAt: nowIso(),
  },
  {
    id: 'habit-news', name: 'Newspaper Reading', category: 'TNPSC',
    description: 'Morning newspaper & current affairs notes.',
    startDate: '2027-01-01', frequency: 'weekdays', selectedWeekdays: [1, 2, 3, 4, 5],
    targetValue: 20, unit: 'min', habitType: 'minutes', isActive: false, isArchived: false,
    restDayBehavior: 'exclude', createdAt: nowIso(),
  },
  {
    id: 'habit-reading', name: 'Books / Communication Practice', category: 'Growth',
    description: 'Non-screen reading or spoken English practice.',
    startDate: '2027-01-01', frequency: 'daily', selectedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    targetValue: 15, unit: 'pages', habitType: 'pages', isActive: false, isArchived: false,
    restDayBehavior: 'exclude', createdAt: nowIso(),
  },
];

export const DEFAULT_LEARNING_TARGETS: LearningTarget[] = [
  { id: '2027-01', month: 1, year: 2027, workingDayMinutes: 75, leaveDayMinutes: 150, label: 'January — Consistency First (60–90m / 2–3h)', approvedByUser: true, updatedAt: nowIso() },
  { id: '2027-02', month: 2, year: 2027, workingDayMinutes: 105, leaveDayMinutes: 180, label: 'February — Gradual Build (90–120m / ~3h)', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-03', month: 3, year: 2027, workingDayMinutes: 120, leaveDayMinutes: 210, label: 'March — Steady Pace (Up to 2h / 3–4h)', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-04', month: 4, year: 2027, workingDayMinutes: 120, leaveDayMinutes: 210, label: 'April — Steady Pace (Up to 2h / 3–4h)', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-05', month: 5, year: 2027, workingDayMinutes: 135, leaveDayMinutes: 240, label: 'May — Optional Upper Target (2–2.5h / Up to 4h)', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-06', month: 6, year: 2027, workingDayMinutes: 135, leaveDayMinutes: 240, label: 'June — Optional Upper Target (2–2.5h / Up to 4h)', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-07', month: 7, year: 2027, workingDayMinutes: 135, leaveDayMinutes: 240, label: 'July — Exam & Project Adjusted', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-08', month: 8, year: 2027, workingDayMinutes: 135, leaveDayMinutes: 240, label: 'August — Exam & Project Adjusted', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-09', month: 9, year: 2027, workingDayMinutes: 135, leaveDayMinutes: 240, label: 'September — Exam & Project Adjusted', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-10', month: 10, year: 2027, workingDayMinutes: 150, leaveDayMinutes: 240, label: 'October — Priority Milestone Focus', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-11', month: 11, year: 2027, workingDayMinutes: 120, leaveDayMinutes: 180, label: 'November — Completion & Balance', approvedByUser: false, updatedAt: nowIso() },
  { id: '2027-12', month: 12, year: 2027, workingDayMinutes: 90, leaveDayMinutes: 150, label: 'December — Annual Review & Recovery', approvedByUser: false, updatedAt: nowIso() },
];

export const DEFAULT_PERSONAL_RULES: PersonalRule[] = [
  { id: 'rule-1', text: 'Protect sleep before sacrificing it for productivity.', isPinnedToDashboard: true, order: 1, createdAt: nowIso() },
  { id: 'rule-2', text: 'Do not automatically open social media after waking up.', isPinnedToDashboard: false, order: 2, createdAt: nowIso() },
  { id: 'rule-3', text: 'Complete one meaningful task before unnecessary scrolling.', isPinnedToDashboard: false, order: 3, createdAt: nowIso() },
  { id: 'rule-4', text: 'Keep gaming intentional.', isPinnedToDashboard: false, order: 4, createdAt: nowIso() },
  { id: 'rule-5', text: 'Use Fun Friday without guilt.', isPinnedToDashboard: false, order: 5, createdAt: nowIso() },
  { id: 'rule-6', text: 'When overthinking, write down the next actionable step.', isPinnedToDashboard: false, order: 6, createdAt: nowIso() },
  { id: 'rule-7', text: 'Do not start multiple courses without completing meaningful progress on the current one.', isPinnedToDashboard: false, order: 7, createdAt: nowIso() },
  { id: 'rule-8', text: 'Use leave days for growth, rest and memories.', isPinnedToDashboard: false, order: 8, createdAt: nowIso() },
  { id: 'rule-9', text: 'Never abandon the entire year because of one unproductive day.', isPinnedToDashboard: false, order: 9, createdAt: nowIso() },
  { id: 'rule-10', text: 'Maintain financial stability before making major career decisions.', isPinnedToDashboard: false, order: 10, createdAt: nowIso() },
  { id: 'rule-11', text: 'Progress gradually.', isPinnedToDashboard: false, order: 11, createdAt: nowIso() },
  { id: 'rule-12', text: 'Consistency is more important than extreme productivity.', isPinnedToDashboard: false, order: 12, createdAt: nowIso() },
];

export const DEFAULT_EXAMS: ExamRecord[] = [
  {
    id: 'exam-tnpsc-g2',
    name: 'TNPSC Group II / IIA',
    authority: 'TNPSC',
    group: 'Group II / IIA',
    postName: 'Combined Civil Services Examination - II (Interview & Non-Interview Posts)',
    eligibilityNotes: 'Verify degree eligibility, age limit, and Tamil eligibility criteria on official TNPSC notification.',
    notificationUrl: 'https://www.tnpsc.gov.in',
    syllabusUrl: 'https://www.tnpsc.gov.in',
    notificationDate: '',
    appOpenDate: '',
    appCloseDate: '',
    prelimDate: '2027-10-20',
    mainDate: '2028-01-08',
    resultDate: '',
    interviewDate: '',
    applicationStatus: 'upcoming',
    preparationStatus: 'in_progress',
    dateVerified: false,
    notes: 'Primary 2027 government exam target. Dates are tentative until official TNPSC annual planner/notification is verified.',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
  {
    id: 'exam-tnpsc-g4',
    name: 'TNPSC Group IV',
    authority: 'TNPSC',
    group: 'Group IV',
    postName: 'Combined Civil Services Examination - IV (VAO, Junior Assistant, Typist)',
    eligibilityNotes: 'Verify SSLC / higher qualification and Tamil eligibility rules.',
    notificationUrl: 'https://www.tnpsc.gov.in',
    syllabusUrl: 'https://www.tnpsc.gov.in',
    notificationDate: '',
    appOpenDate: '',
    appCloseDate: '',
    prelimDate: '2027-09-22',
    mainDate: '2027-12-11',
    resultDate: '',
    interviewDate: '',
    applicationStatus: 'upcoming',
    preparationStatus: 'planning',
    dateVerified: false,
    notes: 'Tentative dates (22 Sep 2027 / 11 Dec 2027) — verify against official TNPSC notification.',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
  {
    id: 'exam-tnpsc-g1',
    name: 'TNPSC Group I',
    authority: 'TNPSC',
    group: 'Group I',
    postName: 'Combined Civil Services Examination - I (Deputy Collector, DSP, etc.)',
    eligibilityNotes: 'Verify degree requirement and official notification dates.',
    notificationUrl: 'https://www.tnpsc.gov.in',
    syllabusUrl: 'https://www.tnpsc.gov.in',
    notificationDate: '',
    appOpenDate: '',
    appCloseDate: '',
    prelimDate: '2027-07-14',
    mainDate: '2027-10-03',
    resultDate: '',
    interviewDate: '',
    applicationStatus: 'upcoming',
    preparationStatus: 'planning',
    dateVerified: false,
    notes: 'Tentative dates (14 Jul 2027 / 3 Oct 2027) — verify against official TNPSC notification.',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
  {
    id: 'exam-upsc-cse',
    name: 'UPSC Civil Services Examination',
    authority: 'UPSC',
    group: 'CSE (IAS / IPS / IFS)',
    postName: 'All India & Central Civil Services',
    eligibilityNotes: 'Long-term goal after building financial stability and evaluating TNPSC pathway.',
    notificationUrl: 'https://upsc.gov.in',
    syllabusUrl: 'https://upsc.gov.in',
    notificationDate: '',
    appOpenDate: '',
    appCloseDate: '',
    prelimDate: '',
    mainDate: '',
    resultDate: '',
    interviewDate: '',
    applicationStatus: 'backlog',
    preparationStatus: 'backlog',
    dateVerified: false,
    notes: 'Kept in long-term backlog without daily pressure during 2027 foundation.',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
];

export const DEFAULT_SYLLABUS_SUBJECTS: SyllabusSubject[] = [
  { id: 'subj-polity', examId: 'exam-tnpsc-g2', name: 'Indian Polity', order: 1 },
  { id: 'subj-history', examId: 'exam-tnpsc-g2', name: 'Indian History', order: 2 },
  { id: 'subj-tn-history', examId: 'exam-tnpsc-g2', name: 'TN History', order: 3 },
  { id: 'subj-geography', examId: 'exam-tnpsc-g2', name: 'Geography', order: 4 },
  { id: 'subj-economy', examId: 'exam-tnpsc-g2', name: 'Economy', order: 5 },
  { id: 'subj-tn-admin', examId: 'exam-tnpsc-g2', name: 'TN Admin', order: 6 },
  { id: 'subj-science', examId: 'exam-tnpsc-g2', name: 'General Science', order: 7 },
  { id: 'subj-environment', examId: 'exam-tnpsc-g2', name: 'Environment', order: 8 },
  { id: 'subj-current-affairs', examId: 'exam-tnpsc-g2', name: 'Current Affairs', order: 9 },
  { id: 'subj-aptitude', examId: 'exam-tnpsc-g2', name: 'Aptitude', order: 10 },
  { id: 'subj-mental-ability', examId: 'exam-tnpsc-g2', name: 'Mental Ability', order: 11 },
  { id: 'subj-tamil', examId: 'exam-tnpsc-g2', name: 'Tamil', order: 12 },
];

export const DEFAULT_LEARNING_PATHS: LearningPath[] = [
  {
    id: 'lp-fullstack',
    name: 'Full-Stack Web Development',
    category: 'Full-Stack',
    startDate: '2027-01-01',
    targetDate: '2027-11-30',
    modules: [
      { id: 'fs-1', title: 'JavaScript & TypeScript Fundamentals', completed: false },
      { id: 'fs-2', title: 'React & Modern Frontend Architecture', completed: false },
      { id: 'fs-3', title: 'Node.js, Express & REST APIs', completed: false },
      { id: 'fs-4', title: 'MongoDB & SQL Databases', completed: false },
      { id: 'fs-5', title: 'Production Full-Stack Project & Deployment', completed: false },
      { id: 'fs-6', title: 'System Design & Technical Interview Prep', completed: false },
    ],
    projects: ['Portfolio Website', 'Production Full-Stack App'],
    practiceHours: 0,
    certification: '',
    notes: 'Primary technical path. Progress sequentially without starting competing courses.',
    progress: 0,
    status: 'active',
  },
  {
    id: 'lp-drupal',
    name: 'Drupal Development',
    category: 'Drupal',
    startDate: '2027-03-01',
    targetDate: '2027-10-31',
    modules: [
      { id: 'dr-1', title: 'Drupal Site Building, Content Types & Views', completed: false },
      { id: 'dr-2', title: 'Custom Module Development (PHP / Symfony)', completed: false },
      { id: 'dr-3', title: 'Drupal Theming & Twig', completed: false },
      { id: 'dr-4', title: 'Headless Drupal & JSON:API Integration', completed: false },
    ],
    projects: ['Lo-Velora Client CMS Template'],
    practiceHours: 0,
    certification: '',
    notes: 'Supports current role and Lo-Velora freelance client work.',
    progress: 0,
    status: 'planned',
  },
];

export const DEFAULT_CAREER_DECISIONS: CareerDecision[] = [
  {
    id: 'career-path-a',
    pathName: 'Path A — Government Service (TNPSC / UPSC)',
    offerStatus: 'Preparing',
    takeHomeSalary: 0,
    benefits: 'Job security, pension/NPS, public service impact, structured leave',
    workingHours: 'Standard government hours (varies by department)',
    location: 'Tamil Nadu (posting-dependent)',
    relocationCosts: 0,
    careerGrowth: 'Steady cadre progression; Group II/IIA -> Group I -> UPSC option',
    stability: 'Very High',
    upscTime: 'Structured morning/weekend study possible in stable postings',
    notes: 'Primary 2027 exam focus: TNPSC Group II/IIA. Keep UPSC in long-term backlog.',
  },
  {
    id: 'career-path-b',
    pathName: 'Path B — Higher-Paying IT Role (Full-Stack / Drupal)',
    offerStatus: 'Building Skills',
    takeHomeSalary: 0,
    benefits: 'Higher compensation ceiling, remote/hybrid flexibility, Lo-Velora synergy',
    workingHours: '9:30 AM – 7:00 PM (varies by company)',
    location: 'Chennai / Remote / Hybrid',
    relocationCosts: 0,
    careerGrowth: 'Fast skill-based salary growth with full-stack + AI + Drupal expertise',
    stability: 'Moderate (market-dependent, mitigated by strong skills & savings)',
    upscTime: 'Requires disciplined morning & weekend time protection',
    notes: 'Evaluate offers against take-home pay, work-life balance, and study protection.',
  },
];

export async function seedPhase2To4IfNeeded(): Promise<void> {
  const existingSettings = await db.settings.get('default');
  if (existingSettings?.v2Seeded) {
    return;
  }

  await db.transaction(
    'rw',
    [
      db.settings,
      db.examRecords,
      db.syllabusSubjects,
      db.learningPaths,
      db.careerDecisions,
    ],
    async () => {
      const check = await db.settings.get('default');
      if (check?.v2Seeded) return;

      await db.examRecords.bulkPut(DEFAULT_EXAMS);
      await db.syllabusSubjects.bulkPut(DEFAULT_SYLLABUS_SUBJECTS);
      await db.learningPaths.bulkPut(DEFAULT_LEARNING_PATHS);
      await db.careerDecisions.bulkPut(DEFAULT_CAREER_DECISIONS);

      if (check) {
        await db.settings.update('default', { v2Seeded: true, updatedAt: nowIso() });
      }
    }
  );
}

export async function seedDatabaseIfNeeded(): Promise<void> {
  const existingSettings = await db.settings.get('default');
  if (existingSettings?.seeded) {
    await seedPhase2To4IfNeeded();
    return;
  }

  await db.transaction(
    'rw',
    [
      db.settings,
      db.annualVision,
      db.goals,
      db.bucketItems,
      db.monthlyMissions,
      db.scheduleTemplates,
      db.habits,
      db.learningTargets,
      db.personalRules,
    ],
    async () => {
      const check = await db.settings.get('default');
      if (check?.seeded) return;

      await db.settings.put(DEFAULT_SETTINGS);
      await db.annualVision.put(DEFAULT_VISION);
      await db.goals.bulkPut(DEFAULT_GOALS);
      await db.bucketItems.bulkPut(DEFAULT_BUCKET_ITEMS);
      await db.monthlyMissions.bulkPut(DEFAULT_MONTHLY_MISSIONS);
      await db.scheduleTemplates.bulkPut(DEFAULT_TEMPLATES);
      await db.habits.bulkPut(DEFAULT_HABITS);
      await db.learningTargets.bulkPut(DEFAULT_LEARNING_TARGETS);
      await db.personalRules.bulkPut(DEFAULT_PERSONAL_RULES);
    }
  );

  await seedPhase2To4IfNeeded();
}

/**
 * One-time (owner-approved Dec 2026): the Saturday rule changed from
 * "1st & 3rd working" to "odd Saturdays working (1st, 3rd, 5th)".
 * Fresh installs get [1, 3, 5] from DEFAULT_SETTINGS above. For an
 * existing install whose setting is still exactly the old default
 * [1, 3], update it once. A localStorage flag makes sure a later
 * manual change back to [1, 3] in Settings is never flipped again.
 */
export async function applySaturdayRuleMigration(): Promise<void> {
  const FLAG = 'sm2027-saturday-odd-rule-v1';
  try {
    if (localStorage.getItem(FLAG)) return;
  } catch {
    return;
  }
  const settings = await db.settings.get('default');
  if (settings) {
    const sorted = [...settings.workingSaturdays].sort((a, b) => a - b);
    if (JSON.stringify(sorted) === '[1,3]') {
      await db.settings.update('default', {
        workingSaturdays: [1, 3, 5],
        updatedAt: nowIso(),
      });
    }
  }
  try {
    localStorage.setItem(FLAG, '1');
  } catch {
    // Flag unavailable (private mode): the [1,3] check above is
    // one-shot by itself, because afterwards the value is [1,3,5].
  }
}

/**
 * Adds the merged Central + Tamil Nadu government holidays for 2027
 * as calendar holidays, once. Dates the user has already overridden
 * themselves are left untouched, and deleting a govt holiday later
 * will not bring it back (localStorage flag).
 */
export async function seedGovtHolidays2027IfNeeded(): Promise<void> {
  const FLAG = 'sm2027-govt-holidays-2027-v1';
  try {
    if (localStorage.getItem(FLAG)) return;
  } catch {
    return;
  }
  for (const holiday of GOVT_HOLIDAYS_2027) {
    const existing = await db.calendarOverrides.get(holiday.date);
    if (!existing) {
      await db.calendarOverrides.add({
        date: holiday.date,
        overrideType: 'holiday',
        label: `${holiday.label} (Govt Holiday${holiday.tentative ? ', tentative' : ''})`,
        notes: 'Central Govt + Tamil Nadu Govt holiday list 2027',
      });
    }
  }
  try {
    localStorage.setItem(FLAG, '1');
  } catch {
    // Without the flag this simply re-checks each launch and finds
    // every date already overridden, so it stays a no-op.
  }
}
