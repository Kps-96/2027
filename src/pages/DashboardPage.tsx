import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  CheckSquare,
  Clock,
  Compass,
  Flag,
  Flame,
  GraduationCap,
  Laptop,
  ListChecks,
  Plus,
  Target,
  Wallet,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import {
  classifyDate,
  getClassificationMeta,
  getTemplateKeyForClassification,
} from '../services/scheduleService';
import { calculateDailyConsistency, isEntryCompleted, isHabitScheduledOnDate } from '../services/habitService';
import {
  formatDisplayDate,
  formatINR,
  formatTimeDisplay,
  generateId,
  get2027YearProgress,
  getWeekday,
} from '../utils/dateUtils';

export const DashboardPage: React.FC = () => {
  const { settings, todayStr, activePlanningDate } = useApp();

  const vision = useLiveQuery(() => db.annualVision.get('2027'), []);
  const pinnedRule = useLiveQuery(
    () => db.personalRules.filter((r) => r.isPinnedToDashboard).first(),
    []
  );
  const overrides = useLiveQuery(() => db.calendarOverrides.toArray(), []) ?? [];
  const dailyPlan = useLiveQuery(() => db.dailyPlans.get(activePlanningDate), [activePlanningDate]);
  const todayTasks = useLiveQuery(
    () => db.tasks.where('scheduledDate').equals(activePlanningDate).toArray(),
    [activePlanningDate]
  ) ?? [];
  const todayBlocks = useLiveQuery(
    () => db.timeBlocks.where('date').equals(activePlanningDate).toArray(),
    [activePlanningDate]
  ) ?? [];
  const habits = useLiveQuery(() => db.habits.toArray(), []) ?? [];
  const todayHabitEntries = useLiveQuery(
    () => db.habitEntries.where('date').equals(activePlanningDate).toArray(),
    [activePlanningDate]
  ) ?? [];
  const goals = useLiveQuery(() => db.goals.orderBy('order').toArray(), []) ?? [];
  const missions = useLiveQuery(() => db.monthlyMissions.orderBy('order').toArray(), []) ?? [];
  const bucketItems = useLiveQuery(() => db.bucketItems.toArray(), []) ?? [];
  const examRecords = useLiveQuery(() => db.examRecords.toArray(), []) ?? [];
  const learningPaths = useLiveQuery(() => db.learningPaths.toArray(), []) ?? [];
  const transactionRecords = useLiveQuery(() => db.transactionRecords.toArray(), []) ?? [];
  const clientRecords = useLiveQuery(() => db.clientRecords.toArray(), []) ?? [];

  const overridesMap = useMemo(() => new Map(overrides.map((o) => [o.date, o])), [overrides]);
  const classification = classifyDate(activePlanningDate, overridesMap, settings);
  const classMeta = getClassificationMeta(classification);
  const yearProg = get2027YearProgress(activePlanningDate);
  const weekday = getWeekday(activePlanningDate);
  const rotation = settings.weeklyRotation.find((r) => r.weekday === weekday);

  const activeMonth = Number(activePlanningDate.slice(5, 7));
  const activeMission =
    missions.find((m) => m.status === 'active') ??
    missions.find((m) => m.month === activeMonth);

  const activeGoals = goals
    .filter((g) => g.status === 'active' || g.status === 'in_progress')
    .slice(0, settings.activeGoalLimit);

  const scheduledHabits = habits.filter((h) => isHabitScheduledOnDate(h, activePlanningDate));
  const habitConsistency = calculateDailyConsistency(
    habits,
    todayHabitEntries,
    activePlanningDate,
    todayStr
  );

  const topThree = todayTasks.filter((t) => t.isTopThree).slice(0, 3);
  const sortedBlocks = [...todayBlocks].sort((a, b) => a.startTime.localeCompare(b.startTime));

  const bucketCompleted = bucketItems.filter((b) => b.status === 'completed' || b.status === 'purchased').length;

  const primaryExam =
    examRecords.find((e) => e.preparationStatus === 'in_progress') ??
    examRecords.find((e) => e.preparationStatus !== 'backlog') ??
    examRecords[0];
  const activePaths = learningPaths.filter((p) => p.status === 'active');
  const totalPracticeHours = learningPaths.reduce((sum, p) => sum + (p.practiceHours || 0), 0);

  const financeSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let savingsAdded = 0;
    let savingsWithdrawn = 0;
    for (const tx of transactionRecords) {
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expense += tx.amount;
      else if (tx.type === 'savings_contribution') savingsAdded += tx.amount;
      else if (tx.type === 'savings_withdrawal') savingsWithdrawn += tx.amount;
    }
    return {
      income,
      expense,
      netSavings: savingsAdded - savingsWithdrawn,
      count: transactionRecords.length,
    };
  }, [transactionRecords]);

  const freelanceSummary = useMemo(() => {
    const activeOrWon = clientRecords.filter((c) => c.status === 'active' || c.status === 'completed').length;
    const pipeline = clientRecords.filter((c) => c.status !== 'declined' && c.status !== 'completed').length;
    const actualPaid = clientRecords.reduce((sum, c) => sum + (c.actualPaid || 0), 0);
    const expectedValue = clientRecords
      .filter((c) => c.status !== 'declined')
      .reduce((sum, c) => sum + (c.expectedValue || 0), 0);
    return { activeOrWon, pipeline, actualPaid, expectedValue, total: clientRecords.length };
  }, [clientRecords]);

  const applyTodayTemplate = async () => {
    const key = getTemplateKeyForClassification(classification);
    const tpl = await db.scheduleTemplates.get(key);
    if (!tpl) return;
    await db.timeBlocks.bulkAdd(
      tpl.blocks.map((b) => ({
        id: generateId('tb'),
        date: activePlanningDate,
        title: b.title,
        category: b.category,
        startTime: b.startTime,
        endTime: b.endTime,
        isOptional: b.isOptional,
        isProtected: b.isProtected,
        completed: false,
      }))
    );
  };

  const toggleHabitQuick = async (habitId: string, currentlyDone: boolean) => {
    const existing = todayHabitEntries.find((e) => e.habitId === habitId);
    if (existing) {
      await db.habitEntries.update(existing.id, {
        completed: !currentlyDone,
        isRestDay: false,
        updatedAt: new Date().toISOString(),
      });
    } else {
      await db.habitEntries.add({
        id: generateId('he'),
        habitId,
        date: activePlanningDate,
        completed: true,
        value: 1,
        isRestDay: false,
        updatedAt: new Date().toISOString(),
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
                <span className="rounded-md bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                  Previewing {activePlanningDate} (Today is {todayStr})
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

          <div className="min-w-[210px] rounded-xl bg-[var(--bg-subtle)] p-3 text-xs">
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

        {pinnedRule && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#5146C7]/20 bg-[#5146C7]/5 px-3.5 py-2 text-xs">
            <Compass className="h-4 w-4 shrink-0 text-[#5146C7]" />
            <span>
              <strong>Rule:</strong> {pinnedRule.text}
            </span>
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        <Link
          to={`/planner/${activePlanningDate}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4338B5]"
        >
          <CheckSquare className="h-3.5 w-3.5" />
          Open Daily Planner
        </Link>
        <Link
          to="/calendar"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
        >
          <Calendar className="h-3.5 w-3.5" />
          2027 Calendar
        </Link>
        <Link
          to="/habits"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
        >
          <Flame className="h-3.5 w-3.5" />
          Habit Grid
        </Link>
        <Link
          to="/bucket-list"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
        >
          <ListChecks className="h-3.5 w-3.5" />
          Bucket List
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today's Mission & Tasks */}
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Today’s Mission & Top 3 Tasks</h2>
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
                    className="flex w-full items-center gap-3 rounded-xl border border-[var(--border-color)] p-3 text-left text-sm hover:bg-[var(--bg-subtle)]"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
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
                    onClick={() => void toggleHabitQuick(h.id, done)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${
                      done
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-[var(--border-color)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <span className="font-medium truncate">{h.name}</span>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                        done ? 'bg-emerald-500 text-white' : 'border border-[var(--border-color)]'
                      }`}
                    >
                      {done && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Today's Schedule Timeline */}
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#5146C7]" />
              <h2 className="text-base font-semibold">Today’s Schedule</h2>
            </div>
            <Link
              to={`/planner/${activePlanningDate}`}
              className="text-xs font-medium text-[#5146C7] hover:underline dark:text-[#8E82F0]"
            >
              Edit
            </Link>
          </div>

          {sortedBlocks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-color)] p-5 text-center text-xs text-[var(--text-muted)]">
              <p>No time blocks loaded for {activePlanningDate}.</p>
              <button
                type="button"
                onClick={() => void applyTodayTemplate()}
                className="mt-3 inline-flex items-center gap-1 rounded-lg bg-[#5146C7] px-3 py-1.5 font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Load {classMeta.shortLabel} Routine
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {sortedBlocks.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-xl border p-2.5 text-xs ${
                    b.completed
                      ? 'border-emerald-500/40 bg-emerald-500/5 opacity-75'
                      : b.isProtected
                        ? 'border-[#5146C7]/30 bg-[#5146C7]/5'
                        : 'border-[var(--border-color)]'
                  }`}
                >
                  <div className="font-semibold">{b.title}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {formatTimeDisplay(b.startTime, settings.timeFormat)} –{' '}
                    {formatTimeDisplay(b.endTime, settings.timeFormat)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Active Monthly Mission, Active Goals, Bucket List Summary */}
      <div className="grid gap-6 md:grid-cols-3">
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-[#5146C7]" />
              <h2 className="text-sm font-semibold">Active Monthly Mission</h2>
            </div>
            <Link to="/missions" className="text-xs text-[#5146C7] hover:underline">
              All 12
            </Link>
          </div>
          {activeMission ? (
            <div className="space-y-2">
              <div className="font-semibold text-sm">{activeMission.title}</div>
              <p className="text-xs text-[var(--text-muted)]">{activeMission.primaryObjective}</p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div className="h-full bg-[#5146C7]" style={{ width: `${activeMission.progress}%` }} />
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">{activeMission.progress}% milestones done</div>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No active mission.</p>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[#5146C7]" />
              <h2 className="text-sm font-semibold">Active Goals (Top {settings.activeGoalLimit})</h2>
            </div>
            <Link to="/goals" className="text-xs text-[#5146C7] hover:underline">
              Manage
            </Link>
          </div>
          <div className="space-y-2.5">
            {activeGoals.map((g) => (
              <div key={g.id} className="text-xs">
                <div className="flex justify-between font-medium">
                  <span className="truncate pr-2">{g.title}</span>
                  <span>{g.progress}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div className="h-full bg-[#7465E8]" style={{ width: `${g.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-[#5146C7]" />
              <h2 className="text-sm font-semibold">Bucket List Overview</h2>
            </div>
            <Link to="/bucket-list" className="text-xs text-[#5146C7] hover:underline">
              Open
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
              <div className="text-[var(--text-muted)]">Total Seeded</div>
              <div className="mt-0.5 text-lg font-bold">{bucketItems.length}</div>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
              <div className="text-[var(--text-muted)]">Completed</div>
              <div className="mt-0.5 text-lg font-bold text-emerald-600">{bucketCompleted}</div>
            </div>
          </div>
        </section>
      </div>

      {/* Phase 2-4 Summary Row: Career/Exam Progress & Finance/Freelance Overview */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#5146C7]" />
              <h2 className="text-sm font-semibold">Career &amp; Exam Progress</h2>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <Link to="/exams" className="text-[#5146C7] hover:underline dark:text-[#8E82F0]">
                Exams
              </Link>
              <Link to="/career" className="text-[#5146C7] hover:underline dark:text-[#8E82F0]">
                Tech &amp; Career
              </Link>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            {primaryExam ? (
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">{primaryExam.name}</span>
                  <span className="rounded-md bg-[#5146C7]/10 px-2 py-0.5 text-[11px] font-medium text-[#5146C7] dark:text-[#8E82F0]">
                    {primaryExam.preparationStatus.replace('_', ' ')}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {primaryExam.prelimDate
                    ? `Prelim: ${primaryExam.prelimDate}${primaryExam.dateVerified ? '' : ' (tentative)'}`
                    : 'No exam date set'}
                  {' · '}
                  {examRecords.length} exams tracked
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-[var(--text-muted)]">
                No exam records yet.
              </div>
            )}

            <div className="rounded-xl border border-[var(--border-color)] p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Laptop className="h-3.5 w-3.5 text-[#5146C7]" />
                  Active Tech Paths ({activePaths.length})
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">{totalPracticeHours}h practiced</span>
              </div>
              {activePaths.length > 0 ? (
                <div className="space-y-2">
                  {activePaths.slice(0, 2).map((p) => (
                    <div key={p.id}>
                      <div className="flex justify-between text-[11px]">
                        <span className="truncate pr-2 font-medium">{p.name}</span>
                        <span>{p.progress}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div className="h-full bg-[#5146C7]" style={{ width: `${p.progress}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-[var(--text-muted)]">
                  {learningPaths.length} learning paths seeded — activate one in Tech &amp; Career.
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-[#5146C7]" />
              <h2 className="text-sm font-semibold">Finance &amp; Freelance Overview</h2>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <Link to="/finance" className="text-[#5146C7] hover:underline dark:text-[#8E82F0]">
                Finance
              </Link>
              <Link to="/freelancing" className="text-[#5146C7] hover:underline dark:text-[#8E82F0]">
                Lo-Velora
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
              <div className="text-[var(--text-muted)]">Income</div>
              <div className="mt-0.5 text-sm font-bold text-emerald-600">
                {formatINR(financeSummary.income)}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
              <div className="text-[var(--text-muted)]">Expenses</div>
              <div className="mt-0.5 text-sm font-bold text-rose-600">
                {formatINR(financeSummary.expense)}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
              <div className="text-[var(--text-muted)]">Net Savings</div>
              <div className="mt-0.5 text-sm font-bold text-[#5146C7] dark:text-[#8E82F0]">
                {formatINR(financeSummary.netSavings)}
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-[var(--border-color)] p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Briefcase className="h-3.5 w-3.5 text-[#5146C7]" />
                Lo-Velora Pipeline
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {freelanceSummary.pipeline} open · {freelanceSummary.activeOrWon} won/active
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span>Actual Received: <strong className="text-[var(--text-primary)]">{formatINR(freelanceSummary.actualPaid)}</strong></span>
              <span>Pipeline Expected: {formatINR(freelanceSummary.expectedValue)}</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
