import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  Compass,
  Lightbulb,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { formatDisplayDate, generateId } from '../utils/dateUtils';
import type { JournalEntry, JournalEntryType } from '../types';

const ENTRY_TYPES: Array<{ value: JournalEntryType; label: string }> = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'annual', label: 'Annual' },
  { value: 'reflection', label: 'Reflection' },
  { value: 'experience', label: 'Experience' },
];

const DAILY_PROMPTS = [
  'What was the single most meaningful action I took today?',
  'What gave me energy today, and what quietly drained it?',
  'What is one small adjustment I want to make tomorrow?',
  'What am I genuinely grateful for right now?',
];

const PURPOSE_PROMPTS = [
  'How did my choices this week align with my 2027 vision?',
  'What kind of person am I becoming through my daily habits?',
  'Looking back at 2027 from 2028, what will I be proudest of?',
  'Which distraction or hesitation is currently costing me the most?',
];

const TYPE_BADGE_CLASS: Record<JournalEntryType, string> = {
  daily: 'bg-[#5146C7]/15 text-[#5146C7]',
  weekly: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  monthly: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  annual: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  reflection: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
  experience: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
};

export const JournalPage: React.FC = () => {
  const { activePlanningDate } = useApp();

  const entries = useLiveQuery(() => db.journalEntries.toArray(), []) ?? [];
  const goals = useLiveQuery(() => db.goals.orderBy('order').toArray(), []) ?? [];

  const [typeFilter, setTypeFilter] = useState<'all' | JournalEntryType>('all');
  const [goalFilter, setGoalFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [showDailyPrompts, setShowDailyPrompts] = useState(true);
  const [showPurposePrompts, setShowPurposePrompts] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JournalEntry | null>(null);

  // Form state
  const [date, setDate] = useState(activePlanningDate);
  const [type, setType] = useState<JournalEntryType>('daily');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<number | null>(null);
  const [linkedGoalId, setLinkedGoalId] = useState<string>('');

  const goalMap = useMemo(() => new Map(goals.map((g) => [g.id, g])), [goals]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...entries]
      .filter((entry) => {
        if (typeFilter !== 'all' && entry.type !== typeFilter) return false;
        if (goalFilter !== 'all' && entry.linkedGoalId !== goalFilter) return false;
        if (!q) return true;
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.content.toLowerCase().includes(q) ||
          entry.date.includes(q)
        );
      })
      .sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [entries, typeFilter, goalFilter, searchQuery]);

  const openCreate = (presetTitle = '', presetType: JournalEntryType = 'daily') => {
    setEditing(null);
    setDate(activePlanningDate);
    setType(presetType);
    setTitle(presetTitle);
    setContent('');
    setMood(null);
    setLinkedGoalId('');
    setModalOpen(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setDate(entry.date);
    setType(entry.type);
    setTitle(entry.title);
    setContent(entry.content);
    setMood(entry.mood);
    setLinkedGoalId(entry.linkedGoalId ?? '');
    setModalOpen(true);
  };

  const saveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;

    const now = new Date().toISOString();
    const payload = {
      date,
      type,
      title: title.trim() || `${ENTRY_TYPES.find((t) => t.value === type)?.label ?? 'Journal'} Entry`,
      content: content.trim(),
      mood,
      linkedGoalId: linkedGoalId || undefined,
      updatedAt: now,
    };

    if (editing) {
      await db.journalEntries.update(editing.id, payload);
    } else {
      await db.journalEntries.add({
        id: generateId('jrnl'),
        ...payload,
        createdAt: now,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Journal & Personal Purpose
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Capture daily reflections, milestones, experiences, and purpose-aligned thoughts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate()}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
        >
          <Plus className="h-4 w-4" />
          New Entry
        </button>
      </div>

      {/* Prompt Toggles */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowDailyPrompts((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
            showDailyPrompts
              ? 'border-[#5146C7]/40 bg-[#5146C7]/10 text-[#5146C7]'
              : 'border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5" />
          Daily Prompts {showDailyPrompts ? 'On' : 'Off'}
        </button>
        <button
          type="button"
          onClick={() => setShowPurposePrompts((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
            showPurposePrompts
              ? 'border-[#5146C7]/40 bg-[#5146C7]/10 text-[#5146C7]'
              : 'border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          Personal Purpose Prompts {showPurposePrompts ? 'On' : 'Off'}
        </button>
      </div>

      {/* Prompts Grid */}
      {(showDailyPrompts || showPurposePrompts) && (
        <div
          className={`grid gap-4 ${
            showDailyPrompts && showPurposePrompts ? 'lg:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {showDailyPrompts && (
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Sparkles className="h-4 w-4 text-[#5146C7]" />
                Daily Prompts
              </div>
              <div className="mt-3 space-y-2">
                {DAILY_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => openCreate(prompt, 'daily')}
                    className="block w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-left text-xs text-[var(--text-primary)] transition-colors hover:border-[#5146C7]/50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {showPurposePrompts && (
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Compass className="h-4 w-4 text-[#5146C7]" />
                Personal Purpose Prompts
              </div>
              <div className="mt-3 space-y-2">
                {PURPOSE_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => openCreate(prompt, 'reflection')}
                    className="block w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-left text-xs text-[var(--text-primary)] transition-colors hover:border-[#5146C7]/50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
              typeFilter === 'all'
                ? 'bg-[#5146C7] text-white'
                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            All ({entries.length})
          </button>
          {ENTRY_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTypeFilter(t.value)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                typeFilter === t.value
                  ? 'bg-[#5146C7] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={goalFilter}
            onChange={(e) => setGoalFilter(e.target.value)}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Goals</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search entries..."
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#5146C7] focus:outline-none"
          />
        </div>
      </div>

      {/* Entries List */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
            No journal entries found
          </h3>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Click a prompt above or create a new entry to start writing.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => {
            const linkedGoal = entry.linkedGoalId ? goalMap.get(entry.linkedGoalId) : undefined;
            return (
              <article
                key={entry.id}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          TYPE_BADGE_CLASS[entry.type]
                        }`}
                      >
                        {entry.type}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        {formatDisplayDate(entry.date)}
                      </span>
                      {entry.mood !== null && (
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                          Mood: <strong className="text-[var(--text-primary)]">{entry.mood}/5</strong>
                        </span>
                      )}
                      {linkedGoal && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-primary)]">
                          <Target className="h-3 w-3 text-[#5146C7]" />
                          {linkedGoal.title}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[var(--text-primary)]">
                      {entry.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(entry)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      aria-label="Edit entry"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(entry)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500"
                      aria-label="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {entry.content && (
                  <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-muted)]">
                    {entry.content}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Journal Entry' : 'New Journal Entry'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={saveEntry} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">Entry Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as JournalEntryType)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {ENTRY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Linked Goal (optional)
              </label>
              <select
                value={linkedGoalId}
                onChange={(e) => setLinkedGoalId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="">None</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-primary)]">Title / Prompt</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give this reflection a title..."
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-primary)]">Content</label>
            <textarea
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write freely..."
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Mood (optional, 1–5)
              </label>
              {mood !== null && (
                <button
                  type="button"
                  onClick={() => setMood(null)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="mt-1.5 flex gap-2">
              {[1, 2, 3, 4, 5].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(mood === m ? null : m)}
                  className={`flex-1 rounded-xl border py-1.5 text-xs font-semibold transition-colors ${
                    mood === m
                      ? 'border-[#5146C7] bg-[#5146C7] text-white'
                      : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              {editing ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void db.journalEntries.delete(deleteTarget.id);
        }}
        title="Delete Journal Entry"
        message={deleteTarget ? `Delete "${deleteTarget.title}"?` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
};
