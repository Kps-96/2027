import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Archive, Check, ChevronLeft, ChevronRight, Coffee, Flame, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { calculateHabitStats, isEntryCompleted, isHabitScheduledOnDate } from '../services/habitService';
import { formatDateOnly, generateId } from '../utils/dateUtils';
import type { Habit, HabitEntry, HabitFrequency, HabitType } from '../types';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const HabitsPage: React.FC = () => {
  const { todayStr } = useApp();
  const habits = useLiveQuery(() => db.habits.toArray(), []) ?? [];
  const entries = useLiveQuery(() => db.habitEntries.toArray(), []) ?? [];

  const [month, setMonth] = useState(() => {
    if (todayStr.startsWith('2027-')) return Number(todayStr.slice(5, 7));
    return 1;
  });
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);

  // Habit form
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Discipline');
  const [description, setDescription] = useState('');
  const [habitType, setHabitType] = useState<HabitType>('boolean');
  const [targetValue, setTargetValue] = useState(1);
  const [unit, setUnit] = useState('done');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [isActive, setIsActive] = useState(true);

  // Numeric entry modal
  const [valueModal, setValueModal] = useState<{ habit: Habit; date: string; entry?: HabitEntry } | null>(null);
  const [entryValue, setEntryValue] = useState<string>('');
  const [entryRestDay, setEntryRestDay] = useState(false);

  const daysInMonth = useMemo(() => {
    const count = new Date(2027, month, 0).getDate();
    return Array.from({ length: count }, (_, i) => {
      const d = new Date(2027, month - 1, i + 1, 12, 0, 0, 0);
      return { day: i + 1, dateStr: formatDateOnly(d) };
    });
  }, [month]);

  const monthStart = daysInMonth[0].dateStr;
  const monthEnd = daysInMonth[daysInMonth.length - 1].dateStr;

  const visibleHabits = useMemo(
    () => habits.filter((h) => (showArchived ? h.isArchived : !h.isArchived)),
    [habits, showArchived]
  );

  const entriesByHabit = useMemo(() => {
    const map = new Map<string, HabitEntry[]>();
    for (const e of entries) {
      const list = map.get(e.habitId) ?? [];
      list.push(e);
      map.set(e.habitId, list);
    }
    return map;
  }, [entries]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory('Discipline');
    setDescription('');
    setHabitType('boolean');
    setTargetValue(1);
    setUnit('done');
    setFrequency('daily');
    setSelectedWeekdays([0, 1, 2, 3, 4, 5, 6]);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (h: Habit) => {
    setEditing(h);
    setName(h.name);
    setCategory(h.category);
    setDescription(h.description);
    setHabitType(h.habitType);
    setTargetValue(h.targetValue);
    setUnit(h.unit);
    setFrequency(h.frequency);
    setSelectedWeekdays(h.selectedWeekdays);
    setIsActive(h.isActive);
    setModalOpen(true);
  };

  const saveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      await db.habits.update(editing.id, {
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        habitType,
        targetValue: Number(targetValue) || 1,
        unit: unit.trim() || 'done',
        frequency,
        selectedWeekdays,
        isActive,
      });
    } else {
      await db.habits.add({
        id: generateId('habit'),
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        startDate: '2027-01-01',
        frequency,
        selectedWeekdays,
        targetValue: Number(targetValue) || 1,
        unit: unit.trim() || 'done',
        habitType,
        isActive,
        isArchived: false,
        restDayBehavior: 'exclude',
        createdAt: new Date().toISOString(),
      });
    }
    setModalOpen(false);
  };

  const handleCellClick = async (habit: Habit, dateStr: string) => {
    const habitEntries = entriesByHabit.get(habit.id) ?? [];
    const existing = habitEntries.find((e) => e.date === dateStr);

    if (habit.habitType === 'boolean') {
      if (!existing) {
        await db.habitEntries.add({
          id: generateId('he'),
          habitId: habit.id,
          date: dateStr,
          completed: true,
          value: 1,
          isRestDay: false,
          updatedAt: new Date().toISOString(),
        });
      } else if (existing.completed && !existing.isRestDay) {
        await db.habitEntries.update(existing.id, {
          completed: false,
          isRestDay: true,
          updatedAt: new Date().toISOString(),
        });
      } else {
        await db.habitEntries.delete(existing.id);
      }
    } else {
      setValueModal({ habit, date: dateStr, entry: existing });
      setEntryValue(existing?.value !== null && existing?.value !== undefined ? String(existing.value) : '');
      setEntryRestDay(existing?.isRestDay ?? false);
    }
  };

  const saveNumericEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valueModal) return;
    const { habit, date, entry } = valueModal;
    const numVal = entryValue.trim() === '' ? null : Number(entryValue);

    const completed =
      !entryRestDay &&
      numVal !== null &&
      (habit.habitType === 'max_limit' ? numVal <= habit.targetValue : numVal >= habit.targetValue);

    if (entry) {
      await db.habitEntries.update(entry.id, {
        value: numVal,
        completed,
        isRestDay: entryRestDay,
        updatedAt: new Date().toISOString(),
      });
    } else {
      await db.habitEntries.add({
        id: generateId('he'),
        habitId: habit.id,
        date,
        value: numVal,
        completed,
        isRestDay: entryRestDay,
        updatedAt: new Date().toISOString(),
      });
    }
    setValueModal(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Habit Tracker — 2027</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Tap a day to mark a habit done. Planned rest days are okay — they never count against you.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((s) => !s)}
            className="min-h-[44px] rounded-xl border border-[var(--border-color)] px-3.5 py-2.5 text-sm font-medium hover:bg-[var(--bg-subtle)] sm:min-h-0 sm:px-3 sm:py-2 sm:text-xs"
          >
            {showArchived ? 'Show Active/Paused' : 'Show Archived'}
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
          >
            <Plus className="h-4 w-4" />
            New Habit
          </button>
        </div>
      </div>

      {/* Month Switcher */}
      <div className="flex items-center justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3">
        <button
          type="button"
          onClick={() => setMonth((m) => (m > 1 ? m - 1 : 12))}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-sm font-semibold">{MONTHS[month - 1]} 2027</div>
        <button
          type="button"
          onClick={() => setMonth((m) => (m < 12 ? m + 1 : 1))}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Monthly Habit Grid */}
      <p className="text-xs font-medium text-[var(--text-muted)] sm:hidden">
        Swipe sideways to see all days of the month →
      </p>
      <div className="table-scroll rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-sm">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-color)] bg-[var(--bg-subtle)]">
              <th className="sticky left-0 z-10 min-w-[150px] bg-[var(--bg-subtle)] px-4 py-3 text-left font-semibold sm:min-w-[200px]">
                Habit
              </th>
              <th className="px-2 py-3 text-center font-semibold">Streak</th>
              <th className="px-2 py-3 text-center font-semibold">Month %</th>
              {daysInMonth.map((d) => (
                <th
                  key={d.dateStr}
                  className={`min-w-[34px] px-1 py-2 text-center font-medium sm:min-w-[28px] ${
                    d.dateStr === todayStr ? 'bg-[#5146C7]/15 text-[#5146C7]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {d.day}
                </th>
              ))}
              <th className="px-3 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-color)]">
            {visibleHabits.map((h) => {
              const hEntries = entriesByHabit.get(h.id) ?? [];
              const entryMap = new Map(hEntries.map((e) => [e.date, e]));
              const stats = calculateHabitStats(h, hEntries, monthStart, monthEnd, todayStr);

              return (
                <tr key={h.id} className="hover:bg-[var(--bg-subtle)]/40">
                  <td className="sticky left-0 z-10 bg-[var(--bg-surface)] px-4 py-3">
                    <button
                      type="button"
                      onClick={() => openEdit(h)}
                      className="text-left hover:underline"
                    >
                      <div className="font-semibold text-[var(--text-primary)]">{h.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {h.category} · Target: {h.targetValue} {h.unit}{' '}
                        {!h.isActive && '(Paused)'}
                      </div>
                    </button>
                  </td>
                  <td className="px-2 py-2 text-center font-semibold">
                    <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                      <Flame className="h-3.5 w-3.5" />
                      {stats.currentStreak}
                    </span>
                  </td>
                  <td className="px-2 py-2 text-center font-semibold">
                    {stats.consistencyPercent !== null ? `${stats.consistencyPercent}%` : '—'}
                  </td>
                  {daysInMonth.map((d) => {
                    const scheduled = isHabitScheduledOnDate(h, d.dateStr);
                    const entry = entryMap.get(d.dateStr);
                    const done = isEntryCompleted(h, entry);
                    const isRest = entry?.isRestDay;

                    return (
                      <td key={d.dateStr} className="p-0.5 text-center">
                        <button
                          type="button"
                          disabled={!scheduled}
                          onClick={() => void handleCellClick(h, d.dateStr)}
                          title={
                            !scheduled
                              ? 'Not scheduled'
                              : isRest
                                ? 'Planned rest day'
                                : entry
                                  ? `${entry.value ?? (done ? 'Done' : 'Missed')}`
                                  : 'Click to log'
                          }
                          className={`mx-auto flex h-8 w-8 items-center justify-center rounded-md border text-[11px] transition-colors sm:h-6 sm:w-6 sm:text-[10px] ${
                            !scheduled
                              ? 'cursor-not-allowed border-transparent bg-[var(--bg-subtle)]/40 opacity-40'
                              : isRest
                                ? 'border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                                : done
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : entry
                                    ? 'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                    : 'border-[var(--border-color)] hover:border-[#5146C7]'
                          }`}
                        >
                          {isRest ? (
                            <Coffee className="h-3 w-3" />
                          ) : done ? (
                            <Check className="h-3 w-3" />
                          ) : entry?.value !== undefined && entry?.value !== null ? (
                            entry.value
                          ) : null}
                        </button>
                      </td>
                    );
                  })}
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          void db.habits.update(h.id, { isArchived: !h.isArchived })
                        }
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                        title={h.isArchived ? 'Restore habit' : 'Archive habit'}
                        aria-label={h.isArchived ? 'Restore habit' : 'Archive habit'}
                      >
                        {h.isArchived ? (
                          <RotateCcw className="h-3.5 w-3.5" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(h)}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
                        aria-label="Delete habit"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Habit' : 'New Habit'}
      >
        <form onSubmit={saveHabit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Habit Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Habit Type</label>
              <select
                value={habitType}
                onChange={(e) => setHabitType(e.target.value as HabitType)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              >
                <option value="boolean">Yes / No (Boolean)</option>
                <option value="minutes">Minutes (Minimum)</option>
                <option value="hours">Hours (Minimum)</option>
                <option value="pages">Pages</option>
                <option value="count">Count</option>
                <option value="max_limit">Maximum Limit (e.g. Screen Time)</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Target Value</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={targetValue}
                onChange={(e) => setTargetValue(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Frequency</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays (Mon–Fri)</option>
              <option value="custom">Custom Weekdays</option>
            </select>
          </div>
          {frequency === 'custom' && (
            <div className="flex flex-wrap gap-1.5">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dLabel, idx) => {
                const selected = selectedWeekdays.includes(idx);
                return (
                  <button
                    key={dLabel}
                    type="button"
                    onClick={() =>
                      setSelectedWeekdays((prev) =>
                        prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                      selected
                        ? 'bg-[#5146C7] text-white'
                        : 'border border-[var(--border-color)] text-[var(--text-muted)]'
                    }`}
                  >
                    {dLabel}
                  </button>
                );
              })}
            </div>
          )}
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Active in daily tracker
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white"
            >
              Save Habit
            </button>
          </div>
        </form>
      </Modal>

      {/* Numeric Habit Entry Modal */}
      <Modal
        open={Boolean(valueModal)}
        onClose={() => setValueModal(null)}
        title={valueModal ? `${valueModal.habit.name} (${valueModal.date})` : ''}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={saveNumericEntry} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Value ({valueModal?.habit.unit} — target {valueModal?.habit.targetValue})
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              disabled={entryRestDay}
              value={entryValue}
              onChange={(e) => setEntryValue(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={entryRestDay}
              onChange={(e) => setEntryRestDay(e.target.checked)}
            />
            Mark as planned rest day (excluded from consistency penalty)
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setValueModal(null)}
              className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white"
            >
              Save Entry
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await db.habitEntries.where('habitId').equals(deleteTarget.id).delete();
          await db.habits.delete(deleteTarget.id);
        }}
        title="Delete Habit"
        message={`Deleting "${deleteTarget?.name}" also deletes its logged entries. Archive it instead if you want to keep history.`}
        confirmLabel="Delete"
      />
    </div>
  );
};
