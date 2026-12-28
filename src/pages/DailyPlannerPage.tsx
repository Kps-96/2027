import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BedDouble,
  CalendarPlus,
  CalendarX,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Dumbbell,
  Edit3,
  Gamepad2,
  GraduationCap,
  Laptop,
  Plus,
  RotateCcw,
  Smartphone,
  Trash2,
  Wand2,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import {
  classifyDate,
  detectTimeBlockConflicts,
  getClassificationMeta,
  getTemplateKeyForClassification,
} from '../services/scheduleService';
import { isEntryCompleted, isHabitScheduledOnDate } from '../services/habitService';
import {
  addDaysToDateOnly,
  formatDisplayDate,
  formatTimeDisplay,
  generateId,
  getWeekday,
} from '../utils/dateUtils';
import type {
  DailyMode,
  DailyPlan,
  TaskItem,
  TimeBlock,
  TimeBlockCategory,
} from '../types';

export const DailyPlannerPage: React.FC = () => {
  const { date: paramDate } = useParams<{ date: string }>();
  const navigate = useNavigate();
  const { settings, activePlanningDate } = useApp();

  const currentDate = paramDate || activePlanningDate;

  const overrides = useLiveQuery(() => db.calendarOverrides.toArray(), []) ?? [];
  const dailyPlan = useLiveQuery(() => db.dailyPlans.get(currentDate), [currentDate]);
  const tasks = useLiveQuery(
    () => db.tasks.where('scheduledDate').equals(currentDate).toArray(),
    [currentDate]
  ) ?? [];
  const timeBlocks = useLiveQuery(
    () => db.timeBlocks.where('date').equals(currentDate).toArray(),
    [currentDate]
  ) ?? [];
  const habits = useLiveQuery(() => db.habits.toArray(), []) ?? [];
  const habitEntries = useLiveQuery(
    () => db.habitEntries.where('date').equals(currentDate).toArray(),
    [currentDate]
  ) ?? [];
  const goals = useLiveQuery(() => db.goals.toArray(), []) ?? [];
  const missions = useLiveQuery(() => db.monthlyMissions.toArray(), []) ?? [];

  const overridesMap = useMemo(() => new Map(overrides.map((o) => [o.date, o])), [overrides]);
  const classification = classifyDate(currentDate, overridesMap, settings);
  const classMeta = getClassificationMeta(classification);
  const weekday = getWeekday(currentDate);
  const rotation = settings.weeklyRotation.find((r) => r.weekday === weekday);
  const currentMonthMission = missions.find(
    (m) => m.year === 2027 && m.month === Number(currentDate.slice(5, 7))
  );

  // Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [deleteTaskTarget, setDeleteTaskTarget] = useState<TaskItem | null>(null);
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tCategory, setTCategory] = useState('General');
  const [tPriority, setTPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [tTopThree, setTTopThree] = useState(false);
  const [tEstMin, setTEstMin] = useState(30);
  const [tGoalId, setTGoalId] = useState('');

  // Time Block Modal
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);
  const [bTitle, setBTitle] = useState('');
  const [bCategory, setBCategory] = useState<TimeBlockCategory>('tech');
  const [bStart, setBStart] = useState('20:30');
  const [bEnd, setBEnd] = useState('21:15');
  const [bOptional, setBOptional] = useState(false);

  const sortedBlocks = useMemo(
    () => [...timeBlocks].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [timeBlocks]
  );

  const conflicts = useMemo(
    () => detectTimeBlockConflicts(sortedBlocks, settings.sleepTargetHours),
    [sortedBlocks, settings.sleepTargetHours]
  );

  const topThreeTasks = tasks.filter((t) => t.isTopThree).slice(0, 3);
  const otherTasks = tasks.filter((t) => !topThreeTasks.some((top) => top.id === t.id));

  const upsertDailyPlan = async (patch: Partial<DailyPlan>) => {
    const base: DailyPlan = dailyPlan ?? {
      date: currentDate,
      mode: 'normal',
      mainPriority: '',
      actualSleepHours: null,
      bedtime: settings.bedtime,
      wakeUpTime: settings.wakeUpTime,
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
      updatedAt: new Date().toISOString(),
    };
    await db.dailyPlans.put({
      ...base,
      ...patch,
      date: currentDate,
      updatedAt: new Date().toISOString(),
    });
  };

  const applyDayTemplate = async () => {
    const templateKey = getTemplateKeyForClassification(classification);
    const template = await db.scheduleTemplates.get(templateKey);
    if (!template) return;

    await db.transaction('rw', db.timeBlocks, async () => {
      await db.timeBlocks.where('date').equals(currentDate).delete();
      await db.timeBlocks.bulkAdd(
        template.blocks.map((b) => ({
          id: generateId('tb'),
          date: currentDate,
          title: b.title,
          category: b.category,
          startTime: b.startTime,
          endTime: b.endTime,
          isOptional: b.isOptional,
          isProtected: b.isProtected,
          completed: false,
        }))
      );
    });
  };

  const openCreateTask = (isTop = false) => {
    setEditingTask(null);
    setTTitle('');
    setTDesc('');
    setTCategory('General');
    setTPriority(isTop ? 'high' : 'medium');
    setTTopThree(isTop && topThreeTasks.length < 3);
    setTEstMin(30);
    setTGoalId('');
    setTaskModalOpen(true);
  };

  const openEditTask = (t: TaskItem) => {
    setEditingTask(t);
    setTTitle(t.title);
    setTDesc(t.description);
    setTCategory(t.category);
    setTPriority(t.priority);
    setTTopThree(t.isTopThree);
    setTEstMin(t.estimatedMinutes);
    setTGoalId(t.linkedGoalId ?? '');
    setTaskModalOpen(true);
  };

  const saveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) return;
    const now = new Date().toISOString();
    if (editingTask) {
      await db.tasks.update(editingTask.id, {
        title: tTitle.trim(),
        description: tDesc.trim(),
        category: tCategory,
        priority: tPriority,
        isTopThree: tTopThree,
        estimatedMinutes: Number(tEstMin) || 30,
        linkedGoalId: tGoalId || undefined,
        updatedAt: now,
      });
    } else {
      await db.tasks.add({
        id: generateId('task'),
        title: tTitle.trim(),
        description: tDesc.trim(),
        category: tCategory,
        priority: tPriority,
        isTopThree: tTopThree,
        scheduledDate: currentDate,
        estimatedMinutes: Number(tEstMin) || 30,
        linkedGoalId: tGoalId || undefined,
        status: 'planned',
        recurrence: 'none',
        notes: '',
        createdAt: now,
        updatedAt: now,
      });
    }
    setTaskModalOpen(false);
  };

  const toggleTaskDone = async (t: TaskItem) => {
    await db.tasks.update(t.id, {
      status: t.status === 'completed' ? 'planned' : 'completed',
      updatedAt: new Date().toISOString(),
    });
  };

  const moveTaskToTomorrow = async (t: TaskItem) => {
    await db.tasks.update(t.id, {
      scheduledDate: addDaysToDateOnly(currentDate, 1),
      status: 'planned',
      updatedAt: new Date().toISOString(),
    });
  };

  const duplicateTask = async (t: TaskItem) => {
    const now = new Date().toISOString();
    await db.tasks.add({
      ...t,
      id: generateId('task'),
      title: `${t.title} (Copy)`,
      status: 'planned',
      createdAt: now,
      updatedAt: now,
    });
  };

  const saveBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    if (editingBlock) {
      await db.timeBlocks.update(editingBlock.id, {
        title: bTitle.trim(),
        category: bCategory,
        startTime: bStart,
        endTime: bEnd,
        isOptional: bOptional,
      });
    } else {
      await db.timeBlocks.add({
        id: generateId('tb'),
        date: currentDate,
        title: bTitle.trim(),
        category: bCategory,
        startTime: bStart,
        endTime: bEnd,
        isOptional: bOptional,
        isProtected: bCategory === 'office' || bCategory === 'sleep',
        completed: false,
      });
    }
    setBlockModalOpen(false);
  };

  const scheduledHabits = habits.filter((h) => isHabitScheduledOnDate(h, currentDate));
  const entryByHabit = new Map(habitEntries.map((e) => [e.habitId, e]));

  const toggleHabitToday = async (habitId: string, currentlyDone: boolean) => {
    const existing = entryByHabit.get(habitId);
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
        date: currentDate,
        completed: true,
        value: 1,
        isRestDay: false,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/planner/${addDaysToDateOnly(currentDate, -1)}`)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-subtle)]"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{formatDisplayDate(currentDate, 'EEEE, dd MMM yyyy')}</h1>
              <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${classMeta.badgeClass}`}>
                {classMeta.label}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {currentMonthMission?.title ?? '2027 Mission'} · Focus: {rotation?.primaryFocus ?? 'Balanced'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/planner/${addDaysToDateOnly(currentDate, 1)}`)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-subtle)]"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={currentDate}
            onChange={(e) => {
              if (e.target.value) navigate(`/planner/${e.target.value}`);
            }}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-1.5 text-xs"
            aria-label="Jump to date"
          />
          <div className="flex w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-1 sm:w-auto sm:inline-flex">
            {(
              [
                { id: 'minimum', label: 'Minimum Day' },
                { id: 'normal', label: 'Normal Day' },
                { id: 'high_energy', label: 'High-Energy' },
              ] as Array<{ id: DailyMode; label: string }>
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => void upsertDailyPlan({ mode: m.id })}
                className={`min-h-[40px] flex-1 rounded-lg px-2.5 py-2 text-sm font-semibold sm:min-h-0 sm:flex-none sm:py-1 sm:text-xs ${
                  (dailyPlan?.mode ?? 'normal') === m.id
                    ? 'bg-[#5146C7] text-white'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigate(`/calendar?day=${currentDate}`)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-subtle)] sm:min-h-0 sm:py-2 sm:text-xs"
            title="Open the calendar dialog for this day (holiday, leave, custom working day)"
          >
            <CalendarX className="h-4 w-4 shrink-0" />
            Mark holiday / leave
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Priority, Tasks, Habits, Logs */}
        <div className="space-y-6 lg:col-span-2">
          {/* Main Priority */}
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5146C7] dark:text-[#8E82F0]">
              Today’s Main Priority
            </label>
            <input
              type="text"
              placeholder="What is the ONE meaningful thing to accomplish today?"
              value={dailyPlan?.mainPriority ?? ''}
              onChange={(e) => void upsertDailyPlan({ mainPriority: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3.5 py-2.5 text-sm font-medium"
            />
            {dailyPlan?.mode === 'minimum' && (
              <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
                Minimum Day mode active: Protect sleep, care for health, and complete one small meaningful action without guilt.
              </p>
            )}
          </section>

          {/* Top 3 Tasks + Additional Tasks */}
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Top 3 Priority Tasks</h2>
              <button
                type="button"
                onClick={() => openCreateTask(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#5146C7] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4338B5] sm:min-h-0 sm:px-3 sm:py-1.5 sm:text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </button>
            </div>

            {topThreeTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-color)] p-4 text-center text-xs text-[var(--text-muted)]">
                No Top 3 tasks yet for {currentDate}. Keep it focused (max 3).
              </p>
            ) : (
              <div className="space-y-2">
                {topThreeTasks.map((t) => (
                  <TaskRow
                    key={t.id}
                    task={t}
                    onToggle={() => void toggleTaskDone(t)}
                    onEdit={() => openEditTask(t)}
                    onMove={() => void moveTaskToTomorrow(t)}
                    onDuplicate={() => void duplicateTask(t)}
                    onDelete={() => setDeleteTaskTarget(t)}
                  />
                ))}
              </div>
            )}

            {otherTasks.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Additional Tasks ({otherTasks.length})
                </h3>
                <div className="space-y-2">
                  {otherTasks.map((t) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      onToggle={() => void toggleTaskDone(t)}
                      onEdit={() => openEditTask(t)}
                      onMove={() => void moveTaskToTomorrow(t)}
                      onDuplicate={() => void duplicateTask(t)}
                      onDelete={() => setDeleteTaskTarget(t)}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Scheduled Habits */}
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <h2 className="mb-3 text-base font-semibold">Today’s Scheduled Habits</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {scheduledHabits.map((h) => {
                const entry = entryByHabit.get(h.id);
                const done = isEntryCompleted(h, entry);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => void toggleHabitToday(h.id, done)}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left text-xs transition-colors ${
                      done
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-[var(--border-color)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{h.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Target: {h.targetValue} {h.unit}
                      </div>
                    </div>
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full ${
                        done ? 'bg-emerald-500 text-white' : 'border border-[var(--border-color)]'
                      }`}
                    >
                      {done && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Daily Metrics & Reflection */}
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm space-y-4">
            <h2 className="text-base font-semibold">Daily Tracking & Reflection</h2>
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3 sm:p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                    <BedDouble className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <label className="block text-sm font-semibold leading-tight">Actual Sleep</label>
                    <div className="text-[11px] leading-tight text-[var(--text-muted)]">hours last night</div>
                  </div>
                </div>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={24}
                  placeholder="0.0"
                  value={dailyPlan?.actualSleepHours ?? ''}
                  onChange={(e) =>
                    void upsertDailyPlan({
                      actualSleepHours: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-3 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-center text-lg font-bold text-[var(--text-primary)]"
                  aria-label="Actual sleep in hours"
                />
              </div>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3 sm:p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <Dumbbell className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <label className="block text-sm font-semibold leading-tight">Exercise</label>
                    <div className="text-[11px] leading-tight text-[var(--text-muted)]">minutes today</div>
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={dailyPlan?.exerciseMinutes ?? ''}
                  onChange={(e) =>
                    void upsertDailyPlan({
                      exerciseMinutes: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-3 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-center text-lg font-bold text-[var(--text-primary)]"
                  aria-label="Exercise in minutes"
                />
              </div>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3 sm:p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <label className="block text-sm font-semibold leading-tight">Exam Prep</label>
                    <div className="text-[11px] leading-tight text-[var(--text-muted)]">minutes today</div>
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={dailyPlan?.examPrepMinutes ?? ''}
                  onChange={(e) =>
                    void upsertDailyPlan({
                      examPrepMinutes: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-3 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-center text-lg font-bold text-[var(--text-primary)]"
                  aria-label="Exam preparation in minutes"
                />
              </div>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3 sm:p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                    <Laptop className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <label className="block text-sm font-semibold leading-tight">Tech Learning</label>
                    <div className="text-[11px] leading-tight text-[var(--text-muted)]">minutes today</div>
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={dailyPlan?.techLearningMinutes ?? ''}
                  onChange={(e) =>
                    void upsertDailyPlan({
                      techLearningMinutes: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-3 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-center text-lg font-bold text-[var(--text-primary)]"
                  aria-label="Tech learning in minutes"
                />
              </div>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3 sm:p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                    <Smartphone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <label className="block text-sm font-semibold leading-tight">Rec. Screen Time</label>
                    <div className="text-[11px] leading-tight text-[var(--text-muted)]">minutes today</div>
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={dailyPlan?.screenTimeMinutes ?? ''}
                  onChange={(e) =>
                    void upsertDailyPlan({
                      screenTimeMinutes: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-3 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-center text-lg font-bold text-[var(--text-primary)]"
                  aria-label="Recreational screen time in minutes"
                />
              </div>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3 sm:p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400">
                    <Gamepad2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <label className="block text-sm font-semibold leading-tight">Gaming Time</label>
                    <div className="text-[11px] leading-tight text-[var(--text-muted)]">minutes today</div>
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={dailyPlan?.gamingMinutes ?? ''}
                  onChange={(e) =>
                    void upsertDailyPlan({
                      gamingMinutes: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-3 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-center text-lg font-bold text-[var(--text-primary)]"
                  aria-label="Gaming time in minutes"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--text-muted)]">Daily Reflection</label>
              <textarea
                rows={2}
                placeholder="What went well today? What distracted me?"
                value={dailyPlan?.dailyReflection ?? ''}
                onChange={(e) => void upsertDailyPlan({ dailyReflection: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--text-muted)]">Tomorrow’s Priority</label>
              <input
                type="text"
                placeholder="One clear starting point for tomorrow..."
                value={dailyPlan?.tomorrowPriority ?? ''}
                onChange={(e) => void upsertDailyPlan({ tomorrowPriority: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
          </section>
        </div>

        {/* Right Column: Time-Block Schedule */}
        <div className="space-y-4">
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#5146C7]" />
                <h2 className="text-base font-semibold">Time-Block Schedule</h2>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => void applyDayTemplate()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                  title="Apply day classification template"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Apply Template
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingBlock(null);
                    setBTitle('');
                    setBCategory('tech');
                    setBStart('20:30');
                    setBEnd('21:15');
                    setBOptional(false);
                    setBlockModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#5146C7] px-2.5 py-1.5 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Block
                </button>
              </div>
            </div>

            {conflicts.length > 0 && (
              <div className="mb-3 space-y-1 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Schedule Warnings ({conflicts.length})
                </div>
                {conflicts.map((c, idx) => (
                  <p key={idx}>{c.message}</p>
                ))}
              </div>
            )}

            {sortedBlocks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-color)] p-6 text-center text-xs text-[var(--text-muted)]">
                No time blocks yet. Click <strong>Apply Template</strong> to load your {classMeta.label} routine.
              </div>
            ) : (
              <div className="space-y-2">
                {sortedBlocks.map((b) => (
                  <div
                    key={b.id}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                      b.completed
                        ? 'border-emerald-500/40 bg-emerald-500/5'
                        : b.isProtected
                          ? 'border-[#5146C7]/30 bg-[#5146C7]/5'
                          : 'border-[var(--border-color)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void db.timeBlocks.update(b.id, { completed: !b.completed })}
                      className="flex flex-1 items-start gap-2 text-left"
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          b.completed ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                        }`}
                      />
                      <div>
                        <div className={`font-semibold ${b.completed ? 'line-through text-[var(--text-muted)]' : ''}`}>
                          {b.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {formatTimeDisplay(b.startTime, settings.timeFormat)} –{' '}
                          {formatTimeDisplay(b.endTime, settings.timeFormat)}
                          {b.isOptional && ' · Optional'}
                        </div>
                      </div>
                    </button>
                    <div className="flex shrink-0 gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBlock(b);
                          setBTitle(b.title);
                          setBCategory(b.category);
                          setBStart(b.startTime);
                          setBEnd(b.endTime);
                          setBOptional(b.isOptional);
                          setBlockModalOpen(true);
                        }}
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                        aria-label="Edit time block"
                      >
                        <Edit3 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void db.timeBlocks.delete(b.id)}
                        className="rounded p-1 text-red-500 hover:bg-red-500/10"
                        aria-label="Delete time block"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Task Modal */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? 'Edit Task' : 'New Task'}
      >
        <form onSubmit={saveTask} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Title *</label>
            <input
              type="text"
              required
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Description</label>
            <textarea
              rows={2}
              value={tDesc}
              onChange={(e) => setTDesc(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Category</label>
              <input
                type="text"
                value={tCategory}
                onChange={(e) => setTCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Priority</label>
              <select
                value={tPriority}
                onChange={(e) => setTPriority(e.target.value as 'high' | 'medium' | 'low')}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Est. Minutes</label>
              <input
                type="number"
                min={5}
                value={tEstMin}
                onChange={(e) => setTEstMin(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Linked Goal (optional)</label>
            <select
              value={tGoalId}
              onChange={(e) => setTGoalId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={tTopThree}
              onChange={(e) => setTTopThree(e.target.checked)}
            />
            Pin to Today’s Top 3 Tasks
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white"
            >
              Save Task
            </button>
          </div>
        </form>
      </Modal>

      {/* Time Block Modal */}
      <Modal
        open={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        title={editingBlock ? 'Edit Time Block' : 'Add Time Block'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={saveBlock} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Activity Title *</label>
            <input
              type="text"
              required
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Category</label>
            <select
              value={bCategory}
              onChange={(e) => setBCategory(e.target.value as TimeBlockCategory)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            >
              <option value="office">Office</option>
              <option value="sleep">Sleep</option>
              <option value="exercise">Exercise</option>
              <option value="exam">Exam Prep</option>
              <option value="tech">Technical Learning</option>
              <option value="freelance">Freelance / Lo-Velora</option>
              <option value="personal">Personal</option>
              <option value="leisure">Leisure / Fun Friday</option>
              <option value="break">Break</option>
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Start Time</label>
              <input
                type="time"
                required
                value={bStart}
                onChange={(e) => setBStart(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">End Time</label>
              <input
                type="time"
                required
                value={bEnd}
                onChange={(e) => setBEnd(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={bOptional}
              onChange={(e) => setBOptional(e.target.checked)}
            />
            Optional block
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBlockModalOpen(false)}
              className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white"
            >
              Save Block
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTaskTarget)}
        onClose={() => setDeleteTaskTarget(null)}
        onConfirm={() => {
          if (deleteTaskTarget) void db.tasks.delete(deleteTaskTarget.id);
        }}
        title="Delete Task"
        message={`Delete "${deleteTaskTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};

const TaskRow: React.FC<{
  task: TaskItem;
  onToggle: () => void;
  onEdit: () => void;
  onMove: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}> = ({ task, onToggle, onEdit, onMove, onDuplicate, onDelete }) => {
  const done = task.status === 'completed';
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] p-3 text-sm">
      <button type="button" onClick={onToggle} className="flex flex-1 items-center gap-2.5 text-left">
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
            done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-[var(--border-color)]'
          }`}
        >
          {done && <Check className="h-3.5 w-3.5" />}
        </span>
        <div className="min-w-0">
          <div className={`truncate font-medium ${done ? 'line-through text-[var(--text-muted)]' : ''}`}>
            {task.title}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {task.category} · {task.estimatedMinutes}m
          </div>
        </div>
      </button>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onMove}
          title="Move to tomorrow"
          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
          aria-label="Move to tomorrow"
        >
          {done ? <RotateCcw className="h-3.5 w-3.5" /> : <CalendarPlus className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={onDuplicate}
          title="Duplicate task"
          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
          aria-label="Duplicate task"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onEdit}
          title="Edit task"
          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
          aria-label="Edit task"
        >
          <Edit3 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          title="Delete task"
          className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
          aria-label="Delete task"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
