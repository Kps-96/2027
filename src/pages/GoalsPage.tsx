import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  CheckCircle2,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Target,
  Trash2,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { generateId } from '../utils/dateUtils';
import type { Goal, GoalStatus, GoalType, Milestone } from '../types';

const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  primary: 'Primary Goal',
  secondary: 'Secondary Goal',
  supporting: 'Supporting Goal',
  long_term: 'Long-Term Goal',
};

const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  backlog: 'Backlog',
  planned: 'Planned',
  active: 'Active',
  in_progress: 'In Progress',
  paused: 'Paused',
  completed: 'Completed',
  archived: 'Archived',
};

export const GoalsPage: React.FC = () => {
  const { settings } = useApp();
  const goals = useLiveQuery(() => db.goals.orderBy('order').toArray(), []) ?? [];

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all_non_archived');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Discipline & Routine');
  const [goalType, setGoalType] = useState<GoalType>('supporting');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [status, setStatus] = useState<GoalStatus>('planned');
  const [startDate, setStartDate] = useState('2027-01-01');
  const [targetDate, setTargetDate] = useState('2027-12-31');
  const [weeklyMinutes, setWeeklyMinutes] = useState(120);
  const [notes, setNotes] = useState('');
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [newMilestone, setNewMilestone] = useState('');
  const [formError, setFormError] = useState('');

  const activeCount = useMemo(
    () => goals.filter((g) => g.status === 'active' || g.status === 'in_progress').length,
    [goals]
  );

  const filteredGoals = useMemo(() => {
    return goals.filter((g) => {
      if (statusFilter === 'all_non_archived' && g.status === 'archived') return false;
      if (statusFilter !== 'all_non_archived' && statusFilter !== 'all' && g.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== 'all' && g.goalType !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          g.title.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [goals, statusFilter, typeFilter, search]);

  const openCreate = () => {
    setEditingGoal(null);
    setTitle('');
    setDescription('');
    setCategory('General');
    setGoalType('supporting');
    setPriority('medium');
    setStatus('planned');
    setStartDate('2027-01-01');
    setTargetDate('2027-12-31');
    setWeeklyMinutes(120);
    setNotes('');
    setMilestones([]);
    setNewMilestone('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditingGoal(g);
    setTitle(g.title);
    setDescription(g.description);
    setCategory(g.category);
    setGoalType(g.goalType);
    setPriority(g.priority);
    setStatus(g.status);
    setStartDate(g.startDate);
    setTargetDate(g.targetDate);
    setWeeklyMinutes(g.weeklyTimeTargetMinutes);
    setNotes(g.notes);
    setMilestones(g.milestones);
    setNewMilestone('');
    setFormError('');
    setModalOpen(true);
  };

  const saveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Goal title is required.');
      return;
    }

    const completedMs = milestones.filter((m) => m.completed).length;
    const computedProgress =
      status === 'completed'
        ? 100
        : milestones.length > 0
          ? Math.round((completedMs / milestones.length) * 100)
          : editingGoal?.progress ?? 0;

    const now = new Date().toISOString();
    if (editingGoal) {
      await db.goals.update(editingGoal.id, {
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        goalType,
        priority,
        status,
        startDate,
        targetDate,
        weeklyTimeTargetMinutes: Number(weeklyMinutes) || 0,
        notes: notes.trim(),
        milestones,
        progress: computedProgress,
        completionDate: status === 'completed' ? editingGoal.completionDate ?? now.slice(0, 10) : undefined,
        updatedAt: now,
      });
    } else {
      const maxOrder = goals.reduce((m, g) => Math.max(m, g.order), 0);
      await db.goals.add({
        id: generateId('goal'),
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        goalType,
        priority,
        startDate,
        targetDate,
        status,
        progress: computedProgress,
        milestones,
        weeklyTimeTargetMinutes: Number(weeklyMinutes) || 0,
        notes: notes.trim(),
        order: maxOrder + 1,
        createdAt: now,
        updatedAt: now,
      });
    }
    setModalOpen(false);
  };

  const toggleMilestoneOnGoal = async (goal: Goal, milestoneId: string) => {
    const updated = goal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    const doneCount = updated.filter((m) => m.completed).length;
    const progress = updated.length > 0 ? Math.round((doneCount / updated.length) * 100) : goal.progress;
    await db.goals.update(goal.id, {
      milestones: updated,
      progress,
      updatedAt: new Date().toISOString(),
    });
  };

  const setGoalStatus = async (goal: Goal, nextStatus: GoalStatus) => {
    await db.goals.update(goal.id, {
      status: nextStatus,
      progress: nextStatus === 'completed' ? 100 : goal.progress,
      completionDate: nextStatus === 'completed' ? new Date().toISOString().slice(0, 10) : goal.completionDate,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Goals & Prioritization</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Active goals: <strong className="text-[var(--text-primary)]">{activeCount}</strong> /{' '}
            {settings.activeGoalLimit} recommended limit. Keep other goals in backlog without daily guilt.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
        >
          <Plus className="h-4 w-4" />
          New Goal
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search goals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
          aria-label="Filter by status"
        >
          <option value="all_non_archived">All (except Archived)</option>
          <option value="all">All Statuses</option>
          {Object.entries(GOAL_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
          aria-label="Filter by goal type"
        >
          <option value="all">All Types</option>
          {Object.entries(GOAL_TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {/* Goal List */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredGoals.map((g) => (
          <div
            key={g.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-[#5146C7]/10 px-2 py-0.5 text-[11px] font-semibold text-[#5146C7] dark:text-[#8E82F0]">
                    {GOAL_TYPE_LABELS[g.goalType]}
                  </span>
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                    {GOAL_STATUS_LABELS[g.status]}
                  </span>
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                    {g.category}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(g)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                    aria-label="Edit goal"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  {g.status === 'archived' ? (
                    <button
                      type="button"
                      onClick={() => void setGoalStatus(g, 'planned')}
                      className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-500/10"
                      title="Restore goal"
                      aria-label="Restore goal"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void setGoalStatus(g, 'archived')}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                      title="Archive goal"
                      aria-label="Archive goal"
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(g)}
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
                    aria-label="Delete goal"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h3 className="mt-2.5 text-base font-semibold">{g.title}</h3>
              {g.description && (
                <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed">{g.description}</p>
              )}

              {/* Progress Bar */}
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Progress</span>
                  <span className="font-semibold">{g.progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[#5146C7] transition-all"
                    style={{ width: `${g.progress}%` }}
                  />
                </div>
              </div>

              {/* Milestones */}
              {g.milestones.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {g.milestones.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => void toggleMilestoneOnGoal(g, m.id)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs hover:bg-[var(--bg-subtle)]"
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          m.completed ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                        }`}
                      />
                      <span className={m.completed ? 'line-through text-[var(--text-muted)]' : ''}>
                        {m.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-3 text-xs text-[var(--text-muted)]">
              <span>Target: {g.targetDate}</span>
              <div className="flex gap-1.5">
                {g.status !== 'active' && g.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => void setGoalStatus(g, 'active')}
                    className="rounded-lg bg-[#5146C7]/10 px-2.5 py-1 font-medium text-[#5146C7] hover:bg-[#5146C7]/20 dark:text-[#8E82F0]"
                  >
                    Activate
                  </button>
                )}
                {g.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => void setGoalStatus(g, 'paused')}
                    className="rounded-lg border border-[var(--border-color)] px-2.5 py-1 hover:bg-[var(--bg-subtle)]"
                  >
                    Pause
                  </button>
                )}
                {g.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => void setGoalStatus(g, 'completed')}
                    className="rounded-lg bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                  >
                    Complete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredGoals.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] p-10 text-center">
          <Target className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <p className="mt-2 text-sm font-medium">No goals match your current filter</p>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? 'Edit Goal' : 'Create Goal'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={saveGoal} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600">{formError}</div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Goal Type</label>
              <select
                value={goalType}
                onChange={(e) => setGoalType(e.target.value as GoalType)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              >
                {Object.entries(GOAL_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as GoalStatus)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              >
                {Object.entries(GOAL_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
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
              <label className="mb-1 block text-xs font-medium">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'high' | 'medium' | 'low')}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Weekly Target (min)</label>
              <input
                type="number"
                min={0}
                value={weeklyMinutes}
                onChange={(e) => setWeeklyMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Target Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Milestones editor */}
          <div>
            <label className="mb-1 block text-xs font-medium">Milestones</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add milestone..."
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
                className="flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newMilestone.trim()) return;
                  setMilestones((prev) => [
                    ...prev,
                    { id: generateId('ms'), title: newMilestone.trim(), completed: false },
                  ]);
                  setNewMilestone('');
                }}
                className="rounded-xl border border-[var(--border-color)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
              >
                Add
              </button>
            </div>
            {milestones.length > 0 && (
              <ul className="mt-2 space-y-1">
                {milestones.map((m) => (
                  <li key={m.id} className="flex items-center justify-between text-xs">
                    <span>{m.title}</span>
                    <button
                      type="button"
                      onClick={() => setMilestones((prev) => prev.filter((x) => x.id !== m.id))}
                      className="text-red-500 hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              Save Goal
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void db.goals.delete(deleteTarget.id);
        }}
        title="Delete Goal"
        message={`Deleting "${deleteTarget?.title}" removes it permanently. Consider archiving instead if you want to preserve history.`}
        confirmLabel="Delete Permanently"
      />
    </div>
  );
};
