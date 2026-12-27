import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { addDaysToDateOnly, formatDisplayDate, generateId } from '../utils/dateUtils';
import type { SyllabusSubject, SyllabusTopic, SyllabusTopicStatus } from '../types';

const SPACED_REVISION_INTERVALS = [1, 3, 7, 14, 30] as const;

const TOPIC_STATUS_LABELS: Record<SyllabusTopicStatus, string> = {
  not_started: 'Not Started',
  reading: 'Reading',
  notes_made: 'Notes Made',
  revised_1: 'Revised 1x',
  revised_2: 'Revised 2x',
  mastered: 'Mastered',
};

const TOPIC_STATUS_COLORS: Record<SyllabusTopicStatus, string> = {
  not_started: 'bg-gray-500/10 text-gray-600 dark:text-gray-300',
  reading: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  notes_made: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  revised_1: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  revised_2: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  mastered: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
};

function getNextIntervalDays(revisionCount: number): number {
  const idx = Math.min(Math.max(revisionCount, 0), SPACED_REVISION_INTERVALS.length - 1);
  return SPACED_REVISION_INTERVALS[idx];
}

export const SyllabusPage: React.FC = () => {
  const { todayStr } = useApp();
  const exams = useLiveQuery(() => db.examRecords.toArray(), []) ?? [];
  const subjects = useLiveQuery(() => db.syllabusSubjects.orderBy('order').toArray(), []) ?? [];
  const topics = useLiveQuery(() => db.syllabusTopics.toArray(), []) ?? [];

  const [selectedExamId, setSelectedExamId] = useState<string>('exam-tnpsc-g2');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [onlyDueRevision, setOnlyDueRevision] = useState(false);
  const [search, setSearch] = useState('');

  // Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SyllabusSubject | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [subjectOrder, setSubjectOrder] = useState(1);
  const [deleteSubjectTarget, setDeleteSubjectTarget] = useState<SyllabusSubject | null>(null);

  // Topic modal state
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<SyllabusTopic | null>(null);
  const [topicSubjectId, setTopicSubjectId] = useState('');
  const [topicName, setTopicName] = useState('');
  const [topicDesc, setTopicDesc] = useState('');
  const [topicPriority, setTopicPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [topicStatus, setTopicStatus] = useState<SyllabusTopicStatus>('not_started');
  const [topicResources, setTopicResources] = useState('');
  const [topicNotes, setTopicNotes] = useState('');
  const [questionsAttempted, setQuestionsAttempted] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [revisionCount, setRevisionCount] = useState(0);
  const [lastStudiedDate, setLastStudiedDate] = useState('');
  const [nextRevisionDate, setNextRevisionDate] = useState('');
  const [deleteTopicTarget, setDeleteTopicTarget] = useState<SyllabusTopic | null>(null);

  const activeExamId = useMemo(() => {
    if (exams.some((e) => e.id === selectedExamId)) return selectedExamId;
    return exams[0]?.id ?? '';
  }, [exams, selectedExamId]);

  const examSubjects = useMemo(
    () => subjects.filter((s) => s.examId === activeExamId).sort((a, b) => a.order - b.order),
    [subjects, activeExamId]
  );

  const examTopics = useMemo(
    () => topics.filter((t) => t.examId === activeExamId),
    [topics, activeExamId]
  );

  const subjectMap = useMemo(() => {
    const map = new Map<string, SyllabusSubject>();
    for (const s of examSubjects) map.set(s.id, s);
    return map;
  }, [examSubjects]);

  const filteredTopics = useMemo(() => {
    return examTopics.filter((t) => {
      if (selectedSubjectId !== 'all' && t.subjectId !== selectedSubjectId) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (onlyDueRevision && (!t.nextRevisionDate || t.nextRevisionDate > todayStr)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [examTopics, selectedSubjectId, statusFilter, onlyDueRevision, search, todayStr]);

  const stats = useMemo(() => {
    const total = examTopics.length;
    const mastered = examTopics.filter((t) => t.status === 'mastered').length;
    const dueCount = examTopics.filter((t) => t.nextRevisionDate && t.nextRevisionDate <= todayStr).length;
    const attempted = examTopics.reduce((acc, t) => acc + (t.questionsAttempted || 0), 0);
    const correct = examTopics.reduce((acc, t) => acc + (t.correctAnswers || 0), 0);
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { total, mastered, dueCount, attempted, correct, accuracy };
  }, [examTopics, todayStr]);

  // Subject CRUD
  const openCreateSubject = () => {
    setEditingSubject(null);
    setSubjectName('');
    setSubjectOrder(examSubjects.length + 1);
    setSubjectModalOpen(true);
  };

  const openEditSubject = (subj: SyllabusSubject) => {
    setEditingSubject(subj);
    setSubjectName(subj.name);
    setSubjectOrder(subj.order);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim() || !activeExamId) return;
    await db.syllabusSubjects.put({
      id: editingSubject ? editingSubject.id : generateId('subj'),
      examId: activeExamId,
      name: subjectName.trim(),
      order: Number(subjectOrder) || 1,
    });
    setSubjectModalOpen(false);
  };

  const handleDeleteSubject = async (subj: SyllabusSubject) => {
    await db.transaction('rw', [db.syllabusSubjects, db.syllabusTopics], async () => {
      await db.syllabusTopics.where('subjectId').equals(subj.id).delete();
      await db.syllabusSubjects.delete(subj.id);
    });
    if (selectedSubjectId === subj.id) setSelectedSubjectId('all');
  };

  // Topic CRUD
  const openCreateTopic = () => {
    const defaultSubj = selectedSubjectId !== 'all' ? selectedSubjectId : examSubjects[0]?.id ?? '';
    setEditingTopic(null);
    setTopicSubjectId(defaultSubj);
    setTopicName('');
    setTopicDesc('');
    setTopicPriority('medium');
    setTopicStatus('not_started');
    setTopicResources('');
    setTopicNotes('');
    setQuestionsAttempted(0);
    setCorrectAnswers(0);
    setRevisionCount(0);
    setLastStudiedDate('');
    setNextRevisionDate('');
    setTopicModalOpen(true);
  };

  const openEditTopic = (t: SyllabusTopic) => {
    setEditingTopic(t);
    setTopicSubjectId(t.subjectId);
    setTopicName(t.name);
    setTopicDesc(t.description);
    setTopicPriority(t.priority);
    setTopicStatus(t.status);
    setTopicResources(t.resourceLinks.join('\n'));
    setTopicNotes(t.notes);
    setQuestionsAttempted(t.questionsAttempted);
    setCorrectAnswers(t.correctAnswers);
    setRevisionCount(t.revisionCount);
    setLastStudiedDate(t.lastStudiedDate ?? '');
    setNextRevisionDate(t.nextRevisionDate ?? '');
    setTopicModalOpen(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicName.trim() || !topicSubjectId || !activeExamId) return;

    const safeAttempted = Math.max(0, Number(questionsAttempted) || 0);
    const safeCorrect = Math.min(safeAttempted, Math.max(0, Number(correctAnswers) || 0));

    const record: SyllabusTopic = {
      id: editingTopic ? editingTopic.id : generateId('topic'),
      subjectId: topicSubjectId,
      examId: activeExamId,
      name: topicName.trim(),
      description: topicDesc.trim(),
      priority: topicPriority,
      status: topicStatus,
      resourceLinks: topicResources
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      notes: topicNotes.trim(),
      firstReadingDate: editingTopic?.firstReadingDate ?? (topicStatus !== 'not_started' ? todayStr : undefined),
      lastStudiedDate: lastStudiedDate || undefined,
      nextRevisionDate: nextRevisionDate || undefined,
      questionsAttempted: safeAttempted,
      correctAnswers: safeCorrect,
      revisionCount: Math.max(0, Number(revisionCount) || 0),
    };

    await db.syllabusTopics.put(record);
    setTopicModalOpen(false);
  };

  const handleMarkRevised = async (topic: SyllabusTopic) => {
    const nextRevCount = (topic.revisionCount || 0) + 1;
    const intervalDays = getNextIntervalDays(nextRevCount - 1);
    const nextRevDate = addDaysToDateOnly(todayStr, intervalDays);

    let nextStatus: SyllabusTopicStatus = topic.status;
    if (nextRevCount === 1 && (topic.status === 'not_started' || topic.status === 'reading' || topic.status === 'notes_made')) {
      nextStatus = 'revised_1';
    } else if (nextRevCount === 2 && topic.status === 'revised_1') {
      nextStatus = 'revised_2';
    } else if (nextRevCount >= 5) {
      nextStatus = 'mastered';
    }

    await db.syllabusTopics.update(topic.id, {
      revisionCount: nextRevCount,
      firstReadingDate: topic.firstReadingDate ?? todayStr,
      lastStudiedDate: todayStr,
      nextRevisionDate: nextRevDate,
      status: nextStatus,
    });
  };

  const handleDeleteTopic = async (topic: SyllabusTopic) => {
    await db.syllabusTopics.delete(topic.id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Syllabus &amp; Spaced Revision</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Exam → Subject → Topic hierarchy with 1, 3, 7, 14, 30-day spaced revision &amp; practice accuracy.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateSubject}
            disabled={!activeExamId}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Subject
          </button>
          <button
            type="button"
            onClick={openCreateTopic}
            disabled={examSubjects.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#4338B5] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Topic
          </button>
        </div>
      </div>

      {/* Exam Tabs */}
      <div className="flex flex-wrap gap-2">
        {exams.map((exam) => {
          const active = exam.id === activeExamId;
          return (
            <button
              key={exam.id}
              type="button"
              onClick={() => {
                setSelectedExamId(exam.id);
                setSelectedSubjectId('all');
              }}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-[#5146C7] text-white shadow-sm'
                  : 'border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {exam.name}
            </button>
          );
        })}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <span className="text-xs font-medium text-[var(--text-muted)]">SUBJECTS / TOPICS</span>
          <p className="mt-1.5 text-2xl font-bold text-[var(--text-primary)]">
            {examSubjects.length} / {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <span className="text-xs font-medium text-[var(--text-muted)]">MASTERED TOPICS</span>
          <p className="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {stats.mastered}
            <span className="ml-1 text-sm font-normal text-[var(--text-muted)]">
              ({stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0}%)
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <span className="text-xs font-medium text-[var(--text-muted)]">DUE FOR REVISION</span>
          <p className="mt-1.5 text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.dueCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <span className="text-xs font-medium text-[var(--text-muted)]">PRACTICE ACCURACY</span>
          <p className="mt-1.5 text-2xl font-bold text-[#5146C7] dark:text-[#8E82F0]">
            {stats.accuracy}%
            <span className="ml-1.5 text-xs font-normal text-[var(--text-muted)]">
              ({stats.correct}/{stats.attempted})
            </span>
          </p>
        </div>
      </div>

      {/* Main Split: Subjects Sidebar + Topics List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Subjects Panel */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Subjects</h2>
            <span className="text-xs text-[var(--text-muted)]">{examSubjects.length} total</span>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setSelectedSubjectId('all')}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                selectedSubjectId === 'all'
                  ? 'bg-[#5146C7]/10 text-[#5146C7] dark:text-[#8E82F0]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span>All Subjects</span>
              <span className="text-xs text-[var(--text-muted)]">{examTopics.length}</span>
            </button>

            {examSubjects.map((subj) => {
              const subjTopics = examTopics.filter((t) => t.subjectId === subj.id);
              const masteredCount = subjTopics.filter((t) => t.status === 'mastered').length;
              const isSelected = selectedSubjectId === subj.id;
              return (
                <div
                  key={subj.id}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2 transition ${
                    isSelected
                      ? 'bg-[#5146C7]/10 text-[#5146C7] dark:text-[#8E82F0]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectId(subj.id)}
                    className="flex flex-1 items-center justify-between text-left text-sm font-medium"
                  >
                    <span className="truncate">{subj.name}</span>
                    <span className="ml-2 shrink-0 text-xs text-[var(--text-muted)]">
                      {masteredCount}/{subjTopics.length}
                    </span>
                  </button>
                  <div className="ml-2 flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => openEditSubject(subj)}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      aria-label={`Edit ${subj.name}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteSubjectTarget(subj)}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-red-600"
                      aria-label={`Delete ${subj.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Topics Panel */}
        <div className="space-y-4 lg:col-span-8">
          {/* Topic Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search topics..."
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="all">All Statuses</option>
              {Object.entries(TOPIC_STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={onlyDueRevision}
                onChange={(e) => setOnlyDueRevision(e.target.checked)}
                className="h-4 w-4 rounded accent-[#5146C7]"
              />
              Due Revision Only
            </label>
          </div>

          {/* Topic Cards */}
          {filteredTopics.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] p-10 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">No topics found</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Add syllabus topics under your selected subject to track reading, practice accuracy, and spaced revisions.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTopics.map((topic) => {
                const subj = subjectMap.get(topic.subjectId);
                const acc =
                  topic.questionsAttempted > 0
                    ? Math.round((topic.correctAnswers / topic.questionsAttempted) * 100)
                    : 0;
                const isDue = Boolean(topic.nextRevisionDate && topic.nextRevisionDate <= todayStr);
                const nextInterval = getNextIntervalDays(topic.revisionCount || 0);

                return (
                  <div
                    key={topic.id}
                    className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {subj && (
                            <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                              {subj.name}
                            </span>
                          )}
                          <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${TOPIC_STATUS_COLORS[topic.status]}`}>
                            {TOPIC_STATUS_LABELS[topic.status]}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                              topic.priority === 'high'
                                ? 'bg-red-500/10 text-red-600'
                                : topic.priority === 'medium'
                                ? 'bg-amber-500/10 text-amber-600'
                                : 'bg-slate-500/10 text-slate-600'
                            }`}
                          >
                            {topic.priority}
                          </span>
                          {isDue && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                              <CalendarClock className="h-3 w-3" />
                              Revision Due
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">{topic.name}</h3>
                        {topic.description && (
                          <p className="text-xs text-[var(--text-muted)]">{topic.description}</p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMarkRevised(topic)}
                          title={`Mark revised today (next in +${nextInterval}d)`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7]/10 px-3 py-1.5 text-xs font-semibold text-[#5146C7] hover:bg-[#5146C7]/20 dark:text-[#8E82F0]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Revise (+{nextInterval}d)
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditTopic(topic)}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                          aria-label={`Edit ${topic.name}`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTopicTarget(topic)}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-600"
                          aria-label={`Delete ${topic.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[var(--border-color)] pt-2.5 text-xs text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        Revisions: <strong className="text-[var(--text-primary)]">{topic.revisionCount}</strong>
                      </span>
                      <span>
                        Next Revision:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {topic.nextRevisionDate ? formatDisplayDate(topic.nextRevisionDate, 'dd MMM yyyy') : 'Not scheduled'}
                        </strong>
                      </span>
                      <span>
                        Practice:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {topic.correctAnswers}/{topic.questionsAttempted} ({acc}%)
                        </strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Subject Modal */}
      <Modal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title={editingSubject ? 'Edit Subject' : 'Add Subject'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveSubject} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Subject Name *</label>
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="e.g. Indian Polity"
              required
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Display Order</label>
            <input
              type="number"
              min={1}
              value={subjectOrder}
              onChange={(e) => setSubjectOrder(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSubjectModalOpen(false)}
              className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              Save Subject
            </button>
          </div>
        </form>
      </Modal>

      {/* Topic Modal */}
      <Modal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title={editingTopic ? 'Edit Topic' : 'Add Topic'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveTopic} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Subject *</label>
              <select
                value={topicSubjectId}
                onChange={(e) => setTopicSubjectId(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {examSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Status</label>
              <select
                value={topicStatus}
                onChange={(e) => setTopicStatus(e.target.value as SyllabusTopicStatus)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {Object.entries(TOPIC_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-muted)]">Topic Name *</label>
              <input
                type="text"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="e.g. Fundamental Rights & DPSP"
                required
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Priority</label>
              <select
                value={topicPriority}
                onChange={(e) => setTopicPriority(e.target.value as 'high' | 'medium' | 'low')}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Revision Count</label>
              <input
                type="number"
                min={0}
                value={revisionCount}
                onChange={(e) => setRevisionCount(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Questions Attempted</label>
              <input
                type="number"
                min={0}
                value={questionsAttempted}
                onChange={(e) => setQuestionsAttempted(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Correct Answers</label>
              <input
                type="number"
                min={0}
                max={questionsAttempted}
                value={correctAnswers}
                onChange={(e) => setCorrectAnswers(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Last Studied Date</label>
              <input
                type="date"
                value={lastStudiedDate}
                onChange={(e) => setLastStudiedDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Next Revision Date</label>
              <input
                type="date"
                value={nextRevisionDate}
                onChange={(e) => setNextRevisionDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Description</label>
            <input
              type="text"
              value={topicDesc}
              onChange={(e) => setTopicDesc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Resource Links (one per line)</label>
            <textarea
              rows={2}
              value={topicResources}
              onChange={(e) => setTopicResources(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Notes</label>
            <textarea
              rows={2}
              value={topicNotes}
              onChange={(e) => setTopicNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTopicModalOpen(false)}
              className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              {editingTopic ? 'Save Changes' : 'Add Topic'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteSubjectTarget)}
        onClose={() => setDeleteSubjectTarget(null)}
        onConfirm={() => {
          if (deleteSubjectTarget) void handleDeleteSubject(deleteSubjectTarget);
        }}
        title="Delete Subject"
        message={`Delete "${deleteSubjectTarget?.name}" and all its topics?`}
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={Boolean(deleteTopicTarget)}
        onClose={() => setDeleteTopicTarget(null)}
        onConfirm={() => {
          if (deleteTopicTarget) void handleDeleteTopic(deleteTopicTarget);
        }}
        title="Delete Topic"
        message={`Delete topic "${deleteTopicTarget?.name}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
