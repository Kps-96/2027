import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Edit3, Plus } from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { Modal } from '../components/ui/Modal';
import {
  calculateYearDaySummary,
  classifyDate,
  getClassificationMeta,
} from '../services/scheduleService';
import { addDaysToDateOnly, formatDateOnly, formatDisplayDate, generateId, parseDateOnly } from '../utils/dateUtils';
import type { OverrideType } from '../types';

type CalendarView = 'year' | 'month' | 'week';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const CalendarPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { settings, activePlanningDate } = useApp();

  const overrides = useLiveQuery(() => db.calendarOverrides.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];

  const [view, setView] = useState<CalendarView>('month');
  const [selectedDate, setSelectedDate] = useState(activePlanningDate);
  const [selectedMonth, setSelectedMonth] = useState(() => Number(activePlanningDate.slice(5, 7)));

  // Override Modal
  const [overrideDate, setOverrideDate] = useState<string | null>(null);
  const [overrideType, setOverrideType] = useState<OverrideType>('holiday');
  const [overrideLabel, setOverrideLabel] = useState('');

  // Quick Task Modal
  const [quickTaskDate, setQuickTaskDate] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState('');

  const overridesMap = useMemo(
    () => new Map(overrides.map((o) => [o.date, o])),
    [overrides]
  );

  const tasksByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tasks) {
      map.set(t.scheduledDate, (map.get(t.scheduledDate) ?? 0) + 1);
    }
    return map;
  }, [tasks]);

  const yearSummary = useMemo(
    () => calculateYearDaySummary(2027, overrides, settings),
    [overrides, settings]
  );

  // Govt holidays were seeded as overrides labelled "(Govt Holiday…)" —
  // count them separately from holidays the user added themselves.
  const govtHolidayCount = useMemo(
    () => overrides.filter((o) => o.label.includes('Govt Holiday')).length,
    [overrides]
  );
  const yourHolidayCount = Math.max(0, yearSummary.customHolidays - govtHolidayCount);

  const openDayPlanner = (dateStr: string) => {
    navigate(`/planner/${dateStr}`);
  };

  const openOverrideModal = (dateStr: string) => {
    const existing = overridesMap.get(dateStr);
    setOverrideDate(dateStr);
    setOverrideType(existing?.overrideType ?? 'holiday');
    setOverrideLabel(existing?.label ?? '');
  };

  // The Daily Planner links here with ?day=YYYY-MM-DD ("Mark holiday / leave")
  // so phones do not need a tiny pencil button inside every calendar cell.
  useEffect(() => {
    const day = searchParams.get('day');
    if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
      setView('month');
      setSelectedMonth(Number(day.slice(5, 7)));
      openOverrideModal(day);
    }
    // openOverrideModal reads the latest overridesMap; re-running only
    // when the link param arrives is the intended behaviour.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const saveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideDate) return;
    await db.calendarOverrides.put({
      date: overrideDate,
      overrideType,
      label: overrideLabel.trim() || overrideType.replace(/_/g, ' '),
      notes: '',
    });
    setOverrideDate(null);
  };

  const clearOverride = async () => {
    if (!overrideDate) return;
    await db.calendarOverrides.delete(overrideDate);
    setOverrideDate(null);
  };

  const saveQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskDate || !taskTitle.trim()) return;
    const now = new Date().toISOString();
    await db.tasks.add({
      id: generateId('task'),
      title: taskTitle.trim(),
      description: '',
      category: 'General',
      priority: 'medium',
      isTopThree: false,
      scheduledDate: quickTaskDate,
      estimatedMinutes: 30,
      status: 'planned',
      recurrence: 'none',
      notes: '',
      createdAt: now,
      updatedAt: now,
    });
    setTaskTitle('');
    setQuickTaskDate(null);
  };

  const buildMonthGrid = (monthNum: number) => {
    const firstOfMonth = new Date(2027, monthNum - 1, 1, 12, 0, 0, 0);
    const daysCount = new Date(2027, monthNum, 0).getDate();
    // Monday = 0 .. Sunday = 6
    const offset = (firstOfMonth.getDay() + 6) % 7;
    const cells: Array<string | null> = Array(offset).fill(null);
    for (let d = 1; d <= daysCount; d++) {
      cells.push(formatDateOnly(new Date(2027, monthNum - 1, d, 12, 0, 0, 0)));
    }
    return cells;
  };

  const weekDates = useMemo(() => {
    const d = parseDateOnly(selectedDate);
    const offset = (d.getDay() + 6) % 7;
    const mondayStr = addDaysToDateOnly(selectedDate, -offset);
    return Array.from({ length: 7 }, (_, i) => addDaysToDateOnly(mondayStr, i));
  }, [selectedDate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">2027 Calendar</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Working Saturdays in 2027: {settings.workingSaturdays.join(', ')} · Tap any date to plan that day
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedDate(activePlanningDate);
              setSelectedMonth(Number(activePlanningDate.slice(5, 7)));
            }}
            className="min-h-[44px] rounded-xl border border-[var(--border-color)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--bg-subtle)] sm:min-h-0 sm:px-3 sm:py-2 sm:text-xs"
          >
            Today
          </button>
          <div className="inline-flex flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-1 sm:flex-none">
            {(['year', 'month', 'week'] as CalendarView[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`min-h-[40px] flex-1 rounded-lg px-3 py-2 text-sm font-semibold capitalize sm:min-h-0 sm:flex-none sm:py-1.5 sm:text-xs ${
                  view === v
                    ? 'bg-[#5146C7] text-white'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2027 Summary Strip — compact on phones so the calendar starts sooner */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-7">
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2.5 text-xs sm:p-3">
          <div className="font-medium leading-tight text-[var(--text-muted)]">Total Days</div>
          <div className="mt-0.5 text-xl font-bold">{yearSummary.totalDays}</div>
        </div>
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2.5 text-xs sm:p-3">
          <div className="font-medium leading-tight text-[var(--text-muted)]">Working Saturdays</div>
          <div className="mt-0.5 text-xl font-bold text-amber-600">{yearSummary.workingSaturdays}</div>
        </div>
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2.5 text-xs sm:p-3">
          <div className="font-medium leading-tight text-[var(--text-muted)]">Leave Saturdays</div>
          <div className="mt-0.5 text-xl font-bold text-emerald-600">{yearSummary.leaveSaturdays}</div>
        </div>
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2.5 text-xs sm:p-3">
          <div className="font-medium leading-tight text-[var(--text-muted)]">Fun Fridays</div>
          <div className="mt-0.5 text-xl font-bold text-violet-600">{yearSummary.funFridays}</div>
        </div>
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2.5 text-xs sm:p-3">
          <div className="font-medium leading-tight text-[var(--text-muted)]">Govt Holidays</div>
          <div className="mt-0.5 text-xl font-bold text-rose-600">{govtHolidayCount}</div>
        </div>
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2.5 text-xs sm:p-3">
          <div className="font-medium leading-tight text-[var(--text-muted)]">Your Holidays</div>
          <div className="mt-0.5 text-xl font-bold text-teal-600">{yourHolidayCount}</div>
        </div>
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2.5 text-xs sm:p-3">
          <div className="font-medium leading-tight text-[var(--text-muted)]">Total Leave Days</div>
          <div className="mt-0.5 text-xl font-bold text-emerald-600">{yearSummary.totalPlannedLeaveDays}</div>
        </div>
      </div>

      {/* YEAR VIEW */}
      {view === 'year' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MONTHS.map((mName, idx) => {
            const mNum = idx + 1;
            const cells = buildMonthGrid(mNum);
            return (
              <div
                key={mName}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 shadow-sm"
              >
                <div className="mb-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMonth(mNum);
                      setView('month');
                    }}
                    className="text-sm font-bold hover:text-[#5146C7]"
                  >
                    {mName} 2027
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[var(--text-muted)]">
                  {WEEKDAYS_MON.map((w) => (
                    <div key={w}>{w[0]}</div>
                  ))}
                </div>
                <div className="mt-1 grid grid-cols-7 gap-1">
                  {cells.map((dateStr, cIdx) => {
                    if (!dateStr) return <div key={`e-${cIdx}`} />;
                    const cls = classifyDate(dateStr, overridesMap, settings);
                    const meta = getClassificationMeta(cls);
                    const dayNum = Number(dateStr.slice(8, 10));
                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => openDayPlanner(dateStr)}
                        title={`${formatDisplayDate(dateStr)} — ${meta.label}`}
                        className={`flex h-9 items-center justify-center rounded-md text-xs font-medium transition-transform hover:scale-105 sm:h-7 sm:text-[11px] ${meta.badgeClass}`}
                      >
                        {dayNum}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MONTH VIEW */}
      {view === 'month' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 shadow-sm sm:p-4">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => (m > 1 ? m - 1 : 12))}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-[#5146C7]" />
              <span className="text-base font-bold">{MONTHS[selectedMonth - 1]} 2027</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => (m < 12 ? m + 1 : 1))}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <p className="mb-2 text-xs text-[var(--text-muted)] sm:hidden">
            Tap a date to open its planner. The coloured dot under a date shows its day type (see legend
            below) — holidays and leave are marked inside the Daily Planner.
          </p>
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-[var(--text-muted)] sm:gap-2">
            {WEEKDAYS_MON.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5 sm:gap-2">
            {buildMonthGrid(selectedMonth).map((dateStr, idx) => {
              if (!dateStr) return <div key={`m-empty-${idx}`} className="min-h-[56px] sm:min-h-[82px]" />;
              const cls = classifyDate(dateStr, overridesMap, settings);
              const meta = getClassificationMeta(cls);
              const override = overridesMap.get(dateStr);
              const taskCount = tasksByDate.get(dateStr) ?? 0;

              return (
                <div
                  key={dateStr}
                  className={`flex min-h-[56px] flex-col justify-start gap-1 rounded-xl border p-1.5 text-xs transition-colors sm:min-h-[82px] sm:justify-between sm:gap-0 sm:p-2 ${
                    dateStr === activePlanningDate
                      ? 'border-[#5146C7] ring-1 ring-[#5146C7]'
                      : 'border-[var(--border-color)]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 sm:justify-between">
                    <button
                      type="button"
                      onClick={() => openDayPlanner(dateStr)}
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-bold hover:text-[#5146C7] sm:h-auto sm:w-auto sm:min-h-0 sm:rounded-md sm:text-xs ${
                        dateStr === activePlanningDate
                          ? 'bg-[#5146C7] text-white sm:bg-transparent sm:text-inherit'
                          : ''
                      }`}
                      aria-label={`Open planner for ${dateStr}`}
                    >
                      {Number(dateStr.slice(8, 10))}
                    </button>
                    <div className="hidden items-center gap-0.5 sm:flex">
                      <button
                        type="button"
                        onClick={() => openOverrideModal(dateStr)}
                        title="Mark holiday / leave"
                        className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] sm:min-h-0 sm:min-w-0 sm:p-0.5"
                        aria-label={`Mark holiday or leave on ${dateStr}`}
                      >
                        <Edit3 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickTaskDate(dateStr)}
                        title="Quick add task"
                        className="hidden min-h-[28px] min-w-[28px] items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] sm:inline-flex sm:min-h-0 sm:min-w-0 sm:p-0.5"
                        aria-label={`Add task on ${dateStr}`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openDayPlanner(dateStr)}
                    className="mt-0.5 w-full space-y-1 text-center sm:mt-1 sm:text-left"
                  >
                    <span className={`hidden rounded px-1.5 py-0.5 text-[10px] font-semibold leading-tight sm:inline-block ${meta.badgeClass}`}>
                      {override ? override.label : meta.shortLabel}
                    </span>
                    {/* Phones: clean dots — day-type colour, plus purple when tasks exist */}
                    <span className="flex items-center justify-center gap-1.5 sm:hidden" aria-hidden="true">
                      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                      {taskCount > 0 && <span className="h-2 w-2 rounded-full bg-[#5146C7]" />}
                    </span>
                    {taskCount > 0 && (
                      <div className="hidden text-[10px] text-[var(--text-muted)] sm:block">
                        {taskCount} task{taskCount > 1 ? 's' : ''}
                      </div>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Phone legend for the month dots */}
          <div className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1.5 border-t border-[var(--border-color)] pt-3 text-[10px] font-medium text-[var(--text-muted)] sm:hidden">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-500" /> Working</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" /> Working Sat</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Leave Sat · Sunday</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-violet-500" /> Fun Friday</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-teal-500" /> Holiday</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#5146C7]" /> Has tasks</span>
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {view === 'week' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3">
            <button
              type="button"
              onClick={() => setSelectedDate(addDaysToDateOnly(selectedDate, -7))}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold">
              {formatDisplayDate(weekDates[0], 'dd MMM')} – {formatDisplayDate(weekDates[6], 'dd MMM yyyy')}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDate(addDaysToDateOnly(selectedDate, 7))}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-7">
            {weekDates.map((dateStr) => {
              const cls = classifyDate(dateStr, overridesMap, settings);
              const meta = getClassificationMeta(cls);
              const dayTasks = tasks.filter((t) => t.scheduledDate === dateStr);
              return (
                <div
                  key={dateStr}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-3 text-xs"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => openDayPlanner(dateStr)}
                      className="font-bold hover:text-[#5146C7]"
                    >
                      {formatDisplayDate(dateStr, 'EEE dd MMM')}
                    </button>
                    <div className="mt-1">
                      <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}>
                        {meta.shortLabel}
                      </span>
                    </div>
                    <ul className="mt-2 space-y-1">
                      {dayTasks.map((t) => (
                        <li key={t.id} className="truncate rounded bg-[var(--bg-subtle)] px-1.5 py-1">
                          {t.title}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => openDayPlanner(dateStr)}
                    className="mt-3 text-left text-[11px] font-medium text-[#5146C7] hover:underline dark:text-[#8E82F0]"
                  >
                    Open Day Planner →
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Override Modal */}
      <Modal
        open={Boolean(overrideDate)}
        onClose={() => setOverrideDate(null)}
        title={`Day Override (${overrideDate})`}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={saveOverride} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Override Type</label>
            <select
              value={overrideType}
              onChange={(e) => setOverrideType(e.target.value as OverrideType)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            >
              <option value="holiday">Public / Company Holiday</option>
              <option value="personal_leave">Personal Leave</option>
              <option value="custom_working">Custom Working Day</option>
              <option value="extra_working_saturday">Extra Working Saturday</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Label</label>
            <input
              type="text"
              placeholder="e.g. Pongal Holiday"
              value={overrideLabel}
              onChange={(e) => setOverrideLabel(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-between gap-2">
            {overrideDate && overridesMap.has(overrideDate) ? (
              <button
                type="button"
                onClick={() => void clearOverride()}
                className="rounded-lg border border-red-500/40 px-3 py-2 text-xs font-medium text-red-500 hover:bg-red-500/10"
              >
                Remove Override
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOverrideDate(null)}
                className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Quick Task Modal */}
      <Modal
        open={Boolean(quickTaskDate)}
        onClose={() => setQuickTaskDate(null)}
        title={`Quick Add Task (${quickTaskDate})`}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={saveQuickTask} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Task Title *</label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuickTaskDate(null)}
              className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white"
            >
              Add Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
