import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Edit3, Flag, TrendingUp } from 'lucide-react';
import { db } from '../database/db';
import { Modal } from '../components/ui/Modal';
import type { LearningTarget, MonthlyMission } from '../types';

export const MissionsPage: React.FC = () => {
  const missions = useLiveQuery(() => db.monthlyMissions.orderBy('order').toArray(), []) ?? [];
  const learningTargets = useLiveQuery(() => db.learningTargets.orderBy('month').toArray(), []) ?? [];

  const [editingMission, setEditingMission] = useState<MonthlyMission | null>(null);
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [plannedHours, setPlannedHours] = useState(40);
  const [status, setStatus] = useState<MonthlyMission['status']>('planned');
  const [reviewNotes, setReviewNotes] = useState('');

  const [editingTarget, setEditingTarget] = useState<LearningTarget | null>(null);
  const [workMin, setWorkMin] = useState(75);
  const [leaveMin, setLeaveMin] = useState(150);

  const openEditMission = (m: MonthlyMission) => {
    setEditingMission(m);
    setTitle(m.title);
    setObjective(m.primaryObjective);
    setPlannedHours(m.plannedLearningHours);
    setStatus(m.status);
    setReviewNotes(m.reviewNotes);
  };

  const saveMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMission || !title.trim()) return;
    await db.monthlyMissions.update(editingMission.id, {
      title: title.trim(),
      primaryObjective: objective.trim(),
      plannedLearningHours: Number(plannedHours) || 0,
      status,
      reviewNotes: reviewNotes.trim(),
      updatedAt: new Date().toISOString(),
    });
    setEditingMission(null);
  };

  const toggleMilestone = async (mission: MonthlyMission, milestoneId: string) => {
    const updated = mission.milestones.map((ms) =>
      ms.id === milestoneId ? { ...ms, completed: !ms.completed } : ms
    );
    const done = updated.filter((ms) => ms.completed).length;
    const progress = updated.length > 0 ? Math.round((done / updated.length) * 100) : mission.progress;
    await db.monthlyMissions.update(mission.id, {
      milestones: updated,
      progress,
      updatedAt: new Date().toISOString(),
    });
  };

  const saveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTarget) return;
    await db.learningTargets.update(editingTarget.id, {
      workingDayMinutes: Number(workMin) || 0,
      leaveDayMinutes: Number(leaveMin) || 0,
      approvedByUser: true,
      updatedAt: new Date().toISOString(),
    });
    setEditingTarget(null);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Monthly Missions & Progressive Learning</h1>
        <p className="text-sm text-[var(--text-muted)]">
          12 editable monthly themes for 2027. Official exam dates and real-life priorities always take precedence.
        </p>
      </div>

      {/* Progressive Learning Targets */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-[#5146C7]" />
          <h2 className="text-base font-semibold">Progressive Learning Targets (User-Approved Only)</h2>
        </div>
        <p className="mb-4 text-xs text-[var(--text-muted)]">
          Targets increase gradually across 2027 and never auto-increase without your explicit approval.
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {learningTargets.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between rounded-xl border border-[var(--border-color)] p-3 text-xs"
            >
              <div>
                <div className="font-semibold">{t.id}</div>
                <div className="text-[var(--text-muted)]">
                  Work: {t.workingDayMinutes}m · Leave: {t.leaveDayMinutes}m
                </div>
                <div className="mt-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">
                  {t.approvedByUser ? 'Approved' : 'Suggested'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingTarget(t);
                  setWorkMin(t.workingDayMinutes);
                  setLeaveMin(t.leaveDayMinutes);
                }}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                aria-label={`Edit learning target for ${t.id}`}
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 12 Monthly Missions */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {missions.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm ${
              m.status === 'active'
                ? 'border-[#5146C7] bg-[var(--bg-surface)]'
                : 'border-[var(--border-color)] bg-[var(--bg-surface)]'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Flag className="h-4 w-4 text-[#5146C7]" />
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium capitalize">
                    {m.status}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openEditMission(m)}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                  aria-label={`Edit ${m.title}`}
                >
                  <Edit3 className="h-4 w-4" />
                </button>
              </div>
              <h3 className="mt-2 text-base font-semibold">{m.title}</h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{m.primaryObjective}</p>

              <div className="mt-3">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Milestones</span>
                  <span className="font-semibold">{m.progress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div className="h-full bg-[#5146C7]" style={{ width: `${m.progress}%` }} />
                </div>
              </div>

              <div className="mt-3 space-y-1">
                {m.milestones.map((ms) => (
                  <button
                    key={ms.id}
                    type="button"
                    onClick={() => void toggleMilestone(m, ms.id)}
                    className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs hover:bg-[var(--bg-subtle)]"
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        ms.completed ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                      }`}
                    />
                    <span className={ms.completed ? 'line-through text-[var(--text-muted)]' : ''}>
                      {ms.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 border-t border-[var(--border-color)] pt-2.5 text-[11px] text-[var(--text-muted)]">
              Planned learning: {m.plannedLearningHours}h
            </div>
          </div>
        ))}
      </section>

      {/* Edit Mission Modal */}
      <Modal
        open={Boolean(editingMission)}
        onClose={() => setEditingMission(null)}
        title="Edit Monthly Mission"
      >
        <form onSubmit={saveMission} className="space-y-4">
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
            <label className="mb-1 block text-xs font-medium">Primary Objective</label>
            <textarea
              rows={2}
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MonthlyMission['status'])}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              >
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Planned Learning Hours</label>
              <input
                type="number"
                min={0}
                value={plannedHours}
                onChange={(e) => setPlannedHours(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Review Notes</label>
            <textarea
              rows={2}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingMission(null)}
              className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white"
            >
              Save Mission
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Learning Target Modal */}
      <Modal
        open={Boolean(editingTarget)}
        onClose={() => setEditingTarget(null)}
        title={`Approve Learning Target (${editingTarget?.id})`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={saveTarget} className="space-y-4">
          <p className="text-xs text-[var(--text-muted)]">{editingTarget?.label}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Working Day (min)</label>
              <input
                type="number"
                min={0}
                value={workMin}
                onChange={(e) => setWorkMin(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Leave Day (min)</label>
              <input
                type="number"
                min={0}
                value={leaveMin}
                onChange={(e) => setLeaveMin(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingTarget(null)}
              className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white"
            >
              Approve & Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
