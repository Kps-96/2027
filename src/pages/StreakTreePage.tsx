import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Lock,
  Sprout,
  Trophy,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { StreakTreeArt } from '../components/ui/StreakTreeArt';
import { STREAK_MILESTONES, computeStreak, getCompletedDayDates } from '../services/streakService';
import { formatDateOnly, formatDisplayDate } from '../utils/dateUtils';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Streak Tree — the gamified home of the daily streak.
 *
 * A day counts toward the streak when the Daily Planner has a Main
 * Priority set AND at least one Top-3 task completed for that date
 * (see streakService). The tree stage is derived only from the
 * current consecutive streak; milestones unlock from the longest
 * streak ever achieved and never re-lock.
 */
export const StreakTreePage: React.FC = () => {
  const { settings, todayStr, activePlanningDate } = useApp();

  const allPlans = useLiveQuery(() => db.dailyPlans.toArray(), []) ?? [];
  const allTasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];

  const streak = useMemo(
    () => computeStreak(getCompletedDayDates(allPlans, allTasks), todayStr),
    [allPlans, allTasks, todayStr]
  );

  // History calendar starts at the month of the latest activity
  // (real today, or a preview-planned 2027 day if that is later).
  const anchorDate =
    streak.lastCompletedDate !== null && streak.lastCompletedDate > todayStr
      ? streak.lastCompletedDate
      : todayStr.startsWith('2027-')
        ? todayStr
        : activePlanningDate;
  const [viewYear, setViewYear] = useState(() => Number(anchorDate.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(anchorDate.slice(5, 7)));

  const completedSet = useMemo(() => new Set(streak.completedDates), [streak.completedDates]);

  const monthCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth - 1, 1, 12, 0, 0, 0);
    const offset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const cells: Array<string | null> = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(formatDateOnly(new Date(viewYear, viewMonth - 1, d, 12, 0, 0, 0)));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const moveMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth - 1 + delta, 1, 12, 0, 0, 0);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth() + 1);
  };

  const celebrate = streak.isMilestoneDay && streak.streakAlive && streak.currentStreak > 0;

  const stats = [
    {
      icon: Flame,
      label: 'Current streak',
      value: `${streak.currentStreak} day${streak.currentStreak === 1 ? '' : 's'}`,
      iconClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    },
    {
      icon: Trophy,
      label: 'Longest streak',
      value: `${streak.longestStreak} day${streak.longestStreak === 1 ? '' : 's'}`,
      iconClass: 'bg-yellow-500/15 text-yellow-600 dark:text-yellow-400',
    },
    {
      icon: CalendarCheck,
      label: 'Days completed',
      value: `${streak.totalCompletedDays}`,
      iconClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    },
    {
      icon: Sprout,
      label: 'Last completed',
      value: streak.lastCompletedDate
        ? formatDisplayDate(streak.lastCompletedDate, 'dd MMM yyyy')
        : 'Not yet',
      iconClass: 'bg-[#5146C7]/10 text-[#5146C7] dark:text-[#8E82F0]',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Sprout className="h-6 w-6 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Streak Tree
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Complete a day in your Daily Planner — main priority set plus a Top-3 task done — and your tree
          grows. Miss a full day and the streak restarts, but your longest record is kept forever.
        </p>
      </div>

      {/* Hero: the tree */}
      <section className="overflow-hidden rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-sm">
        <div className="relative flex flex-col items-center px-4 pb-6 pt-4 sm:pt-6">
          {celebrate && (
            <span className="absolute right-4 top-4 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-600 dark:text-amber-400 sm:right-6 sm:top-6">
              Milestone reached — your tree grew
            </span>
          )}
          <StreakTreeArt
            stageId={streak.stage.id}
            progress={streak.stageProgress}
            celebrate={celebrate}
            className="h-64 w-auto sm:h-80"
          />

          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <Flame className="h-8 w-8 text-amber-500" aria-hidden="true" />
            <span className="text-4xl font-extrabold leading-none">{streak.currentStreak}</span>
            <span className="text-base font-semibold">
              {streak.currentStreak === 1 ? 'day streak' : 'days streak'}
            </span>
          </div>
          <p className="mt-1.5 text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
            Stage {streak.stage.id} of 6 · {streak.stage.name}
          </p>
          <p className="mt-0.5 max-w-md text-center text-xs leading-relaxed text-[var(--text-muted)]">
            {streak.stage.tagline}
          </p>

          <div className="mt-4 w-full max-w-md">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                style={{ width: `${Math.round(streak.stageProgress * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-center text-xs text-[var(--text-muted)]">
              {streak.nextStage
                ? `${streak.daysToNextStage} more completed day${streak.daysToNextStage === 1 ? '' : 's'} to reach ${streak.nextStage.name}`
                : 'Highest stage reached — keep your tree flourishing every day'}
            </p>
          </div>

          {!streak.streakAlive && (
            <Link
              to={`/planner/${activePlanningDate}`}
              className="mt-4 inline-flex min-h-[48px] items-center rounded-xl bg-[#5146C7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338B5] sm:min-h-0"
            >
              Complete today in the Daily Planner
            </Link>
          )}
          {streak.streakAlive && !streak.isTodayCompleted && (
            <p className="mt-3 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              Today is still open — finish it to keep your streak alive
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 border-t border-[var(--border-color)] lg:grid-cols-4">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className={`flex flex-col items-center gap-1 px-3 py-4 text-center ${
                  i % 2 === 0 ? 'border-r border-[var(--border-color)]' : ''
                } ${i < 2 ? 'border-b border-[var(--border-color)] lg:border-b-0' : ''} ${
                  i === 1 ? 'lg:border-r lg:border-[var(--border-color)]' : ''
                }`}
              >
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.iconClass}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="mt-1 text-base font-bold leading-tight">{stat.value}</span>
                <span className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                  {stat.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Milestones */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
        <h2 className="text-base font-semibold">Growth milestones</h2>
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
          Unlocked from your longest streak — once earned, a milestone stays earned.
        </p>
        <ul className="mt-4 space-y-2.5">
          {STREAK_MILESTONES.map((milestone) => {
            const achieved = streak.longestStreak >= milestone.days;
            const isNext = !achieved && streak.longestStreak < milestone.days &&
              STREAK_MILESTONES.filter((m) => streak.longestStreak < m.days)[0]?.days === milestone.days;
            return (
              <li
                key={milestone.days}
                className={`flex items-center gap-3 rounded-2xl border p-3 ${
                  achieved
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : isNext
                      ? 'border-amber-500/40 bg-amber-500/5'
                      : 'border-[var(--border-color)] opacity-70'
                }`}
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                    achieved
                      ? 'bg-emerald-500 text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {achieved ? <Check className="h-5 w-5" /> : milestone.days}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold leading-tight">
                    {milestone.title}
                    <span className="ml-1.5 text-xs font-medium text-[var(--text-muted)]">
                      {milestone.days} day{milestone.days === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="truncate text-xs text-[var(--text-muted)]">{milestone.description}</div>
                </div>
                {isNext && (
                  <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    Next goal
                  </span>
                )}
                {!achieved && !isNext && <Lock className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      </section>

      {/* History calendar */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => moveMonth(-1)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-base font-bold">
            {MONTHS[viewMonth - 1]} {viewYear}
          </span>
          <button
            type="button"
            onClick={() => moveMonth(1)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
            aria-label="Next month"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-[var(--text-muted)] sm:gap-2">
          {WEEKDAYS_MON.map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1.5 sm:gap-2">
          {monthCells.map((dateStr, idx) => {
            if (!dateStr) return <div key={`empty-${idx}`} className="min-h-[46px] sm:min-h-[54px]" />;
            const completed = completedSet.has(dateStr);
            const isToday = dateStr === todayStr;
            const isPast = dateStr < todayStr;
            return (
              <div
                key={dateStr}
                title={`${formatDisplayDate(dateStr, 'dd MMM yyyy')}${completed ? ' — completed' : isToday ? ' — today' : isPast ? ' — missed' : ''}`}
                className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl border p-1.5 text-sm font-semibold sm:min-h-[54px] ${
                  completed
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : isToday
                      ? 'border-[#5146C7] ring-1 ring-[#5146C7]'
                      : isPast
                        ? 'border-[var(--border-color)] text-[var(--text-muted)]'
                        : 'border-dashed border-[var(--border-color)] text-[var(--text-muted)]'
                }`}
              >
                <span className={isToday && !completed ? 'text-[#5146C7] dark:text-[#8E82F0]' : ''}>
                  {Number(dateStr.slice(8, 10))}
                </span>
                {completed ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : isToday ? (
                  <span className="text-[10px] font-bold uppercase text-[#5146C7] dark:text-[#8E82F0]">Today</span>
                ) : isPast ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" aria-hidden="true" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full border border-[var(--border-color)]" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--border-color)] pt-3 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-emerald-500/30 ring-1 ring-emerald-500/60" /> Completed day
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded ring-2 ring-[#5146C7]" /> Today ({settings.timezone})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> Missed day
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full border border-[var(--border-color)]" /> Upcoming day
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
          A day turns green when its Main Priority is set and at least one Top-3 task is completed. Green days
          joined together form your streak periods — the tree on this page grows with the current run.
        </p>
      </section>
    </div>
  );
};
