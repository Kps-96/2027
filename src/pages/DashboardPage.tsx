import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarCheck,
  Check,
  CheckSquare,
  Clock,
  Compass,
  FileCheck,
  Flag,
  Flame,
  GraduationCap,
  HeartPulse,
  Laptop,
  ListChecks,
  NotebookPen,
  Settings,
  Sprout,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { StreakTreeArt } from '../components/ui/StreakTreeArt';
import {
  classifyDate,
  getClassificationMeta,
} from '../services/scheduleService';
import { calculateDailyConsistency, isEntryCompleted, isHabitScheduledOnDate } from '../services/habitService';
import { computeStreak, getCompletedDayDates } from '../services/streakService';
import {
  formatDisplayDate,
  generateId,
  get2027YearProgress,
  getWeekday,
} from '../utils/dateUtils';
import type { Habit } from '../types';

/**
 * Home = quick access only.
 * Detail lives on each section's own page (tap a tile below, or use
 * the menu). The streak widget shows progress; the full Streak Tree
 * page shows the growing tree.
 */
const QUICK_ACCESS: Array<{ to: string; label: string; desc: string; icon: LucideIcon }> = [
  { to: '/streak-tree', label: 'Streak Tree', desc: 'Watch your tree grow', icon: Sprout },
  { to: '/calendar', label: '2027 Calendar', desc: 'Full year at a glance', icon: Calendar },
  { to: '/planner', label: 'Daily Planner', desc: 'Plan today, hour by hour', icon: CheckSquare },
  { to: '/schedule', label: 'Day Schedule', desc: 'Today’s hour-by-hour routine', icon: Clock },
  { to: '/habits', label: 'Habit Tracker', desc: 'Daily habits, day by day', icon: Flame },
  { to: '/vision', label: 'Annual Vision & Rules', desc: 'Your big picture for 2027', icon: Compass },
  { to: '/missions', label: 'Monthly Missions', desc: 'One main goal each month', icon: Flag },
  { to: '/weekly-review', label: 'Weekly Review', desc: 'Look back at your week', icon: CalendarCheck },
  { to: '/goals', label: 'Goals', desc: 'Your top goals and progress', icon: Target },
  { to: '/bucket-list', label: 'Bucket List', desc: 'Things you want to do and buy', icon: ListChecks },
  { to: '/exams', label: 'Government Exams', desc: 'Exams you are preparing for', icon: GraduationCap },
  { to: '/syllabus', label: 'Syllabus Tracker', desc: 'What to study, topic by topic', icon: BookOpen },
  { to: '/mock-tests', label: 'Mock Tests', desc: 'Practice tests and scores', icon: FileCheck },
  { to: '/career', label: 'Tech & Career', desc: 'Tech skills and job plan', icon: Laptop },
  { to: '/freelancing', label: 'Freelancing', desc: 'Lo-Velora client work', icon: Briefcase },
  { to: '/finance', label: 'Finance', desc: 'Money in, money out, savings', icon: Wallet },
  { to: '/health', label: 'Health', desc: 'Sleep, exercise and wellness', icon: HeartPulse },
  { to: '/journal', label: 'Journal', desc: 'Your daily diary and notes', icon: NotebookPen },
  { to: '/analytics', label: 'Analytics', desc: 'Charts of your year', icon: BarChart3 },
  { to: '/settings', label: 'Settings & Backup', desc: 'Theme, timings and backup', icon: Settings },
];

export const DashboardPage: React.FC = () => {
  const { settings, todayStr, activePlanningDate } = useApp();

  const vision = useLiveQuery(() => db.annualVision.get('2027'), []);
  const overrides = useLiveQuery(() => db.calendarOverrides.toArray(), []) ?? [];
  const dailyPlan = useLiveQuery(() => db.dailyPlans.get(activePlanningDate), [activePlanningDate]);
  const todayTasks = useLiveQuery(
    () => db.tasks.where('scheduledDate').equals(activePlanningDate).toArray(),
    [activePlanningDate]
  ) ?? [];
  const habits = useLiveQuery(() => db.habits.toArray(), []) ?? [];
  const todayHabitEntries = useLiveQuery(
    () => db.habitEntries.where('date').equals(activePlanningDate).toArray(),
    [activePlanningDate]
  ) ?? [];
  const allPlans = useLiveQuery(() => db.dailyPlans.toArray(), []) ?? [];
  const allTasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];

  const overridesMap = useMemo(() => new Map(overrides.map((o) => [o.date, o])), [overrides]);
  const classification = classifyDate(activePlanningDate, overridesMap, settings);
  const classMeta = getClassificationMeta(classification);
  const yearProg = get2027YearProgress(activePlanningDate);
  const weekday = getWeekday(activePlanningDate);
  const rotation = settings.weeklyRotation.find((r) => r.weekday === weekday);

  const scheduledHabits = habits.filter((h) => isHabitScheduledOnDate(h, activePlanningDate));
  const habitConsistency = calculateDailyConsistency(
    habits,
    todayHabitEntries,
    activePlanningDate,
    todayStr
  );

  const topThree = todayTasks.filter((t) => t.isTopThree).slice(0, 3);

  const streak = useMemo(
    () => computeStreak(getCompletedDayDates(allPlans, allTasks), todayStr),
    [allPlans, allTasks, todayStr]
  );

  /**
   * Home-screen habit tap. The value written must satisfy the same
   * completion rules the Habit Tracker uses (see isEntryCompleted):
   * boolean → value 1; minute/count habits → at least the target;
   * max_limit habits → at most the target. Switching off clears the
   * value so every habit type reads as not completed again.
   */
  const toggleHabitQuick = async (habit: Habit, currentlyDone: boolean) => {
    const existing = todayHabitEntries.find((e) => e.habitId === habit.id);
    const now = new Date().toISOString();

    if (currentlyDone) {
      if (existing) {
        await db.habitEntries.update(existing.id, {
          completed: false,
          value: null,
          isRestDay: false,
          updatedAt: now,
        });
      }
      return;
    }

    const existingValue = existing?.value ?? null;
    const onValue =
      habit.habitType === 'boolean'
        ? 1
        : habit.habitType === 'max_limit'
          ? existingValue !== null && existingValue <= habit.targetValue
            ? existingValue
            : habit.targetValue
          : Math.max(existingValue ?? 0, habit.targetValue);

    if (existing) {
      await db.habitEntries.update(existing.id, {
        completed: true,
        value: onValue,
        isRestDay: false,
        updatedAt: now,
      });
    } else {
      await db.habitEntries.add({
        id: generateId('he'),
        habitId: habit.id,
        date: activePlanningDate,
        completed: true,
        value: onValue,
        isRestDay: false,
        updatedAt: now,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${classMeta.badgeClass}`}>
                {classMeta.label}
              </span>
              {!todayStr.startsWith('2027-') && (
                <span className="rounded-md bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                  Showing {formatDisplayDate(activePlanningDate, 'dd MMM yyyy')} · Today is{' '}
                  {formatDisplayDate(todayStr, 'dd MMM yyyy')}
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">
              {formatDisplayDate(activePlanningDate, 'EEEE, dd MMMM yyyy')}
            </h1>
            <p className="mt-0.5 text-sm text-[var(--text-muted)]">
              {vision?.theme ?? settings.annualTheme} · Focus:{' '}
              <strong className="text-[var(--text-primary)]">{rotation?.primaryFocus}</strong>
            </p>
          </div>

          <div className="w-full rounded-xl bg-[var(--bg-subtle)] p-3.5 text-sm sm:w-auto sm:min-w-[210px]">
            <div className="flex justify-between font-medium">
              <span>2027 Progress</span>
              <span>{yearProg.percent}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--border-color)]">
              <div className="h-full bg-[#5146C7]" style={{ width: `${yearProg.percent}%` }} />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-[var(--text-muted)]">
              <span>{yearProg.daysElapsed} elapsed</span>
              <span>{yearProg.daysRemaining} remaining</span>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions — big tap-friendly buttons on phones, compact pills on laptop */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Link
          to={`/planner/${activePlanningDate}`}
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#5146C7] px-3 py-3 text-sm font-semibold text-white hover:bg-[#4338B5] sm:min-h-0 sm:px-3.5 sm:py-2 sm:text-xs"
        >
          <CheckSquare className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" />
          Open Daily Planner
        </Link>
        <Link
          to="/calendar"
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-3 text-sm font-semibold hover:bg-[var(--bg-subtle)] sm:min-h-0 sm:px-3.5 sm:py-2 sm:text-xs"
        >
          <Calendar className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" />
          2027 Calendar
        </Link>
        <Link
          to="/habits"
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-3 text-sm font-semibold hover:bg-[var(--bg-subtle)] sm:min-h-0 sm:px-3.5 sm:py-2 sm:text-xs"
        >
          <Flame className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" />
          Habit Grid
        </Link>
        <Link
          to="/bucket-list"
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-3 text-sm font-semibold hover:bg-[var(--bg-subtle)] sm:min-h-0 sm:px-3.5 sm:py-2 sm:text-xs"
        >
          <ListChecks className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" />
          Bucket List
        </Link>
      </div>

      {/* Streak widget — tap through to the Streak Tree page */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <StreakTreeArt
              stageId={streak.stage.id}
              progress={streak.stageProgress}
              celebrate={streak.isMilestoneDay && streak.streakAlive}
              className="h-20 w-auto shrink-0 sm:h-24"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <Flame className="h-6 w-6 text-amber-500" aria-hidden="true" />
                <span className="text-3xl font-extrabold leading-none text-[var(--text-primary)]">
                  {streak.currentStreak}
                </span>
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {streak.currentStreak === 1 ? 'day streak' : 'days streak'}
                </span>
                {streak.isMilestoneDay && streak.streakAlive && (
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    Milestone reached
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                Longest streak: {streak.longestStreak} day{streak.longestStreak === 1 ? '' : 's'}
                {streak.lastCompletedDate
                  ? ` · Last completed: ${formatDisplayDate(streak.lastCompletedDate, 'dd MMM yyyy')}`
                  : ' · Complete a Top-3 task in the Daily Planner to plant your seed'}
              </p>
              <div className="mt-2">
                <div className="h-2 w-44 max-w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${Math.round(streak.stageProgress * 100)}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {streak.stage.name}
                  {streak.nextStage
                    ? ` · ${streak.daysToNextStage} more day${streak.daysToNextStage === 1 ? '' : 's'} to ${streak.nextStage.name}`
                    : ' · Highest stage — keep it flourishing'}
                </p>
              </div>
            </div>
          </div>
          <Link
            to="/streak-tree"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 self-stretch rounded-xl bg-[#5146C7] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4338B5] sm:min-h-0 sm:self-center sm:px-3.5 sm:py-2 sm:text-xs"
          >
            <Sprout className="h-4 w-4 shrink-0" />
            View my tree
          </Link>
        </div>
      </section>

      {/* Today's Mission & Tasks */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold">Today’s Top 3 Tasks</h2>
          <Link
            to={`/planner/${activePlanningDate}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5146C7] hover:underline dark:text-[#8E82F0]"
          >
            Manage <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="mb-4 rounded-xl bg-[var(--bg-subtle)] p-3 text-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Main Priority:{' '}
          </span>
          <span className="font-medium">
            {dailyPlan?.mainPriority?.trim() || 'Not set yet — open Daily Planner to set your priority.'}
          </span>
        </div>

        {topThree.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-color)] p-5 text-center text-xs text-[var(--text-muted)]">
            No Top 3 tasks scheduled for {activePlanningDate}.{' '}
            <Link to={`/planner/${activePlanningDate}`} className="font-semibold text-[#5146C7] hover:underline">
              Add one now
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {topThree.map((t) => {
              const done = t.status === 'completed';
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    void db.tasks.update(t.id, {
                      status: done ? 'planned' : 'completed',
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="flex min-h-[54px] w-full items-center gap-3 rounded-xl border border-[var(--border-color)] p-3.5 text-left text-[15px] hover:bg-[var(--bg-subtle)] sm:text-sm"
                  aria-pressed={done}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border sm:h-5 sm:w-5 ${
                      done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-[var(--border-color)]'
                    }`}
                  >
                    {done && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span className={done ? 'line-through text-[var(--text-muted)]' : 'font-medium'}>
                    {t.title}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Habit Quick Log */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Today’s Habits</h3>
            <span className="text-xs text-[var(--text-muted)]">
              {habitConsistency.completed}/{habitConsistency.scheduled} completed
              {habitConsistency.percent !== null ? ` (${habitConsistency.percent}%)` : ''}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {scheduledHabits.map((h) => {
              const entry = todayHabitEntries.find((e) => e.habitId === h.id);
              const done = isEntryCompleted(h, entry);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => void toggleHabitQuick(h, done)}
                  aria-pressed={done}
                  title={
                    done
                      ? 'Tap to mark not done'
                      : `Tap to mark done${h.habitType === 'boolean' ? '' : ` (${h.targetValue} ${h.unit})`}`
                  }
                  className={`flex min-h-[50px] items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-sm sm:min-h-0 sm:px-3 sm:py-2 sm:text-xs ${
                    done
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : 'border-[var(--border-color)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span className="font-medium truncate">{h.name}</span>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full sm:h-5 sm:w-5 ${
                      done ? 'bg-emerald-500 text-white' : 'border border-[var(--border-color)]'
                    }`}
                  >
                    {done && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
          {scheduledHabits.length === 0 && (
            <p className="text-xs text-[var(--text-muted)]">No habits scheduled for this day.</p>
          )}
        </div>
      </section>

      {/* Quick Access — every section, one tap away */}
      <section>
        <div className="mb-3 flex items-center justify-between px-0.5">
          <h2 className="text-base font-semibold">Quick access</h2>
          <span className="text-xs text-[var(--text-muted)]">Tap a card to open that section</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {QUICK_ACCESS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex min-h-[76px] flex-col items-start gap-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-3.5 shadow-sm transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5146C7]/10 text-[#5146C7] dark:text-[#8E82F0]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold leading-tight">{item.label}</span>
                  <span className="mt-0.5 hidden text-xs leading-snug text-[var(--text-muted)] min-[480px]:block">
                    {item.desc}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
