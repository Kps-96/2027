import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { differenceInCalendarDays } from 'date-fns';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  GraduationCap,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { formatDisplayDate, generateId, parseDateOnly } from '../utils/dateUtils';
import type { ExamApplicationStatus, ExamPreparationStatus, ExamRecord } from '../types';

const APP_STATUS_LABELS: Record<ExamApplicationStatus, string> = {
  not_applied: 'Not Applied',
  upcoming: 'Upcoming',
  applied: 'Applied',
  admit_card: 'Admit Card Out',
  appeared: 'Appeared',
  qualified: 'Qualified',
  not_qualified: 'Not Qualified',
  backlog: 'Backlog',
};

const PREP_STATUS_LABELS: Record<ExamPreparationStatus, string> = {
  not_started: 'Not Started',
  planning: 'Planning',
  in_progress: 'In Progress',
  revision: 'Revision',
  backlog: 'Backlog',
  completed: 'Completed',
};

const APP_STATUS_COLORS: Record<ExamApplicationStatus, string> = {
  not_applied: 'bg-gray-500/10 text-gray-600 dark:text-gray-300',
  upcoming: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  applied: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  admit_card: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  appeared: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  qualified: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  not_qualified: 'bg-red-500/10 text-red-700 dark:text-red-300',
  backlog: 'bg-slate-500/10 text-slate-600 dark:text-slate-400',
};

const PREP_STATUS_COLORS: Record<ExamPreparationStatus, string> = {
  not_started: 'bg-gray-500/10 text-gray-600 dark:text-gray-300',
  planning: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  in_progress: 'bg-[#5146C7]/10 text-[#5146C7] dark:text-[#8E82F0]',
  revision: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  backlog: 'bg-slate-500/10 text-slate-600 dark:text-slate-400',
  completed: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
};

interface MilestoneDate {
  label: string;
  date: string;
  daysLeft: number;
}

function getUpcomingMilestones(exam: ExamRecord, todayStr: string): MilestoneDate[] {
  const candidates: Array<{ label: string; date: string }> = [
    { label: 'Notification', date: exam.notificationDate },
    { label: 'App Opens', date: exam.appOpenDate },
    { label: 'App Closes', date: exam.appCloseDate },
    { label: 'Prelims', date: exam.prelimDate },
    { label: 'Mains', date: exam.mainDate },
    { label: 'Interview', date: exam.interviewDate },
    { label: 'Result', date: exam.resultDate },
  ];

  const today = parseDateOnly(todayStr);
  return candidates
    .filter((c) => Boolean(c.date))
    .map((c) => ({
      ...c,
      daysLeft: differenceInCalendarDays(parseDateOnly(c.date), today),
    }))
    .filter((c) => c.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

export const ExamsPage: React.FC = () => {
  const { todayStr } = useApp();
  const exams = useLiveQuery(() => db.examRecords.toArray(), []) ?? [];

  const [search, setSearch] = useState('');
  const [authorityFilter, setAuthorityFilter] = useState<string>('all');
  const [prepFilter, setPrepFilter] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExamRecord | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [authority, setAuthority] = useState('TNPSC');
  const [group, setGroup] = useState('');
  const [postName, setPostName] = useState('');
  const [eligibilityNotes, setEligibilityNotes] = useState('');
  const [notificationUrl, setNotificationUrl] = useState('https://www.tnpsc.gov.in');
  const [syllabusUrl, setSyllabusUrl] = useState('https://www.tnpsc.gov.in');
  const [notificationDate, setNotificationDate] = useState('');
  const [appOpenDate, setAppOpenDate] = useState('');
  const [appCloseDate, setAppCloseDate] = useState('');
  const [prelimDate, setPrelimDate] = useState('');
  const [mainDate, setMainDate] = useState('');
  const [resultDate, setResultDate] = useState('');
  const [interviewDate, setInterviewDate] = useState('');
  const [applicationStatus, setApplicationStatus] = useState<ExamApplicationStatus>('upcoming');
  const [preparationStatus, setPreparationStatus] = useState<ExamPreparationStatus>('planning');
  const [dateVerified, setDateVerified] = useState(false);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const authorities = useMemo(() => {
    const set = new Set(exams.map((e) => e.authority).filter(Boolean));
    return Array.from(set).sort();
  }, [exams]);

  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      if (authorityFilter !== 'all' && e.authority !== authorityFilter) return false;
      if (prepFilter !== 'all' && e.preparationStatus !== prepFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          e.name.toLowerCase().includes(q) ||
          e.authority.toLowerCase().includes(q) ||
          e.group.toLowerCase().includes(q) ||
          e.postName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [exams, authorityFilter, prepFilter, search]);

  const nextExamCountdown = useMemo(() => {
    let best: { examName: string; milestone: MilestoneDate } | null = null;
    for (const exam of exams) {
      if (exam.preparationStatus === 'backlog') continue;
      const upcoming = getUpcomingMilestones(exam, todayStr);
      if (upcoming.length > 0) {
        if (!best || upcoming[0].daysLeft < best.milestone.daysLeft) {
          best = { examName: exam.name, milestone: upcoming[0] };
        }
      }
    }
    return best;
  }, [exams, todayStr]);

  const openCreate = () => {
    setEditingExam(null);
    setName('');
    setAuthority('TNPSC');
    setGroup('');
    setPostName('');
    setEligibilityNotes('');
    setNotificationUrl('https://www.tnpsc.gov.in');
    setSyllabusUrl('https://www.tnpsc.gov.in');
    setNotificationDate('');
    setAppOpenDate('');
    setAppCloseDate('');
    setPrelimDate('');
    setMainDate('');
    setResultDate('');
    setInterviewDate('');
    setApplicationStatus('upcoming');
    setPreparationStatus('planning');
    setDateVerified(false);
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (exam: ExamRecord) => {
    setEditingExam(exam);
    setName(exam.name);
    setAuthority(exam.authority);
    setGroup(exam.group);
    setPostName(exam.postName);
    setEligibilityNotes(exam.eligibilityNotes);
    setNotificationUrl(exam.notificationUrl);
    setSyllabusUrl(exam.syllabusUrl);
    setNotificationDate(exam.notificationDate);
    setAppOpenDate(exam.appOpenDate);
    setAppCloseDate(exam.appCloseDate);
    setPrelimDate(exam.prelimDate);
    setMainDate(exam.mainDate);
    setResultDate(exam.resultDate);
    setInterviewDate(exam.interviewDate);
    setApplicationStatus(exam.applicationStatus);
    setPreparationStatus(exam.preparationStatus);
    setDateVerified(exam.dateVerified);
    setNotes(exam.notes);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Exam name is required.');
      return;
    }

    const now = new Date().toISOString();
    const record: ExamRecord = {
      id: editingExam ? editingExam.id : generateId('exam'),
      name: name.trim(),
      authority: authority.trim() || 'TNPSC',
      group: group.trim(),
      postName: postName.trim(),
      eligibilityNotes: eligibilityNotes.trim(),
      notificationUrl: notificationUrl.trim(),
      syllabusUrl: syllabusUrl.trim(),
      notificationDate,
      appOpenDate,
      appCloseDate,
      prelimDate,
      mainDate,
      resultDate,
      interviewDate,
      applicationStatus,
      preparationStatus,
      dateVerified,
      notes: notes.trim(),
      createdAt: editingExam ? editingExam.createdAt : now,
      updatedAt: now,
    };

    await db.examRecords.put(record);
    setModalOpen(false);
  };

  const handleToggleVerified = async (exam: ExamRecord) => {
    await db.examRecords.update(exam.id, {
      dateVerified: !exam.dateVerified,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDelete = async (exam: ExamRecord) => {
    await db.examRecords.delete(exam.id);
  };

  const verifiedCount = exams.filter((e) => e.dateVerified).length;
  const activeCount = exams.filter(
    (e) => e.preparationStatus === 'in_progress' || e.preparationStatus === 'revision'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Exam Tracker</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Track TNPSC &amp; UPSC dates, verification status, eligibility, and preparation milestones.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="https://www.tnpsc.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <ExternalLink className="h-4 w-4 text-[#5146C7]" />
            TNPSC Annual Planner
          </a>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#4338B5]"
          >
            <Plus className="h-4 w-4" />
            Add Exam
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>TRACKED EXAMS</span>
            <GraduationCap className="h-4 w-4 text-[#5146C7]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{exams.length}</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{activeCount} actively preparing</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>DATE VERIFICATION</span>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {verifiedCount} / {exams.length}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {exams.length - verifiedCount} tentative dates pending
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:col-span-2">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>NEXT UPCOMING MILESTONE</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          {nextExamCountdown ? (
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-[var(--text-primary)]">
                  {nextExamCountdown.examName} — {nextExamCountdown.milestone.label}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {formatDisplayDate(nextExamCountdown.milestone.date)}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#5146C7]/10 px-3 py-1 text-sm font-semibold text-[#5146C7] dark:text-[#8E82F0]">
                {nextExamCountdown.milestone.daysLeft === 0
                  ? 'Today'
                  : `${nextExamCountdown.milestone.daysLeft} days left`}
              </span>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[var(--text-muted)]">No upcoming active exam dates set.</p>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exams, groups, posts..."
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
          />
        </div>
        <select
          value={authorityFilter}
          onChange={(e) => setAuthorityFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
        >
          <option value="all">All Authorities</option>
          {authorities.map((auth) => (
            <option key={auth} value={auth}>
              {auth}
            </option>
          ))}
        </select>
        <select
          value={prepFilter}
          onChange={(e) => setPrepFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
        >
          <option value="all">All Prep Statuses</option>
          {Object.entries(PREP_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {/* Exam Cards */}
      {filteredExams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] p-10 text-center">
          <GraduationCap className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">No exams match your filters</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Add a new exam or adjust search filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredExams.map((exam) => {
            const upcoming = getUpcomingMilestones(exam, todayStr);
            const nextM = upcoming[0];

            return (
              <div
                key={exam.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm"
              >
                <div>
                  {/* Card Top */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
                          {exam.authority}
                        </span>
                        {exam.group && (
                          <span className="text-xs font-medium text-[var(--text-muted)]">{exam.group}</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleVerified(exam)}
                          title="Click to toggle date verification"
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                            exam.dateVerified
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {exam.dateVerified ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Verified Dates
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="h-3 w-3" />
                              Tentative Dates
                            </>
                          )}
                        </button>
                      </div>
                      <h3 className="mt-2 text-lg font-semibold text-[var(--text-primary)]">{exam.name}</h3>
                      {exam.postName && (
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">{exam.postName}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(exam)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        aria-label={`Edit ${exam.name}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(exam)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-600"
                        aria-label={`Delete ${exam.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium ${APP_STATUS_COLORS[exam.applicationStatus]}`}
                    >
                      App: {APP_STATUS_LABELS[exam.applicationStatus]}
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium ${PREP_STATUS_COLORS[exam.preparationStatus]}`}
                    >
                      Prep: {PREP_STATUS_LABELS[exam.preparationStatus]}
                    </span>
                  </div>

                  {/* Countdown Banner */}
                  {nextM && (
                    <div className="mt-4 flex items-center justify-between rounded-xl border border-[#5146C7]/20 bg-[#5146C7]/5 px-3.5 py-2.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                        <Calendar className="h-4 w-4 text-[#5146C7]" />
                        <span>
                          Next: <strong>{nextM.label}</strong> ({formatDisplayDate(nextM.date, 'dd MMM yyyy')})
                        </span>
                      </div>
                      <span className="rounded-md bg-[#5146C7] px-2 py-0.5 text-xs font-semibold text-white">
                        {nextM.daysLeft === 0 ? 'Today' : `${nextM.daysLeft}d`}
                      </span>
                    </div>
                  )}

                  {/* Key Dates Grid */}
                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs sm:grid-cols-3">
                    <div>
                      <span className="text-[var(--text-muted)]">Notification</span>
                      <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                        {exam.notificationDate ? formatDisplayDate(exam.notificationDate, 'dd MMM yy') : 'TBD'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">App Close</span>
                      <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                        {exam.appCloseDate ? formatDisplayDate(exam.appCloseDate, 'dd MMM yy') : 'TBD'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Prelims</span>
                      <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                        {exam.prelimDate ? formatDisplayDate(exam.prelimDate, 'dd MMM yy') : 'TBD'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Mains</span>
                      <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                        {exam.mainDate ? formatDisplayDate(exam.mainDate, 'dd MMM yy') : 'TBD'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Interview</span>
                      <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                        {exam.interviewDate ? formatDisplayDate(exam.interviewDate, 'dd MMM yy') : 'TBD'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Result</span>
                      <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                        {exam.resultDate ? formatDisplayDate(exam.resultDate, 'dd MMM yy') : 'TBD'}
                      </p>
                    </div>
                  </div>

                  {/* Eligibility & Notes */}
                  {exam.eligibilityNotes && (
                    <div className="mt-3 text-xs text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--text-primary)]">Eligibility: </span>
                      {exam.eligibilityNotes}
                    </div>
                  )}
                  {exam.notes && (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{exam.notes}</p>
                  )}
                </div>

                {/* Links Footer */}
                {(exam.notificationUrl || exam.syllabusUrl) && (
                  <div className="mt-4 flex flex-wrap gap-3 border-t border-[var(--border-color)] pt-3 text-xs font-medium">
                    {exam.notificationUrl && (
                      <a
                        href={exam.notificationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#5146C7] hover:underline dark:text-[#8E82F0]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Official Portal
                      </a>
                    )}
                    {exam.syllabusUrl && (
                      <a
                        href={exam.syllabusUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#5146C7] hover:underline dark:text-[#8E82F0]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Syllabus Link
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExam ? 'Edit Exam' : 'Add Exam'}
        subtitle="Set official or tentative dates and preparation tracking"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">{formError}</div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-muted)]">Exam Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. TNPSC Group II / IIA"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Authority</label>
              <input
                type="text"
                value={authority}
                onChange={(e) => setAuthority(e.target.value)}
                placeholder="TNPSC / UPSC / SSC"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Group / Cadre</label>
              <input
                type="text"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                placeholder="e.g. Group II / IIA"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-muted)]">Post Name</label>
              <input
                type="text"
                value={postName}
                onChange={(e) => setPostName(e.target.value)}
                placeholder="e.g. Combined Civil Services Examination - II"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Application Status</label>
              <select
                value={applicationStatus}
                onChange={(e) => setApplicationStatus(e.target.value as ExamApplicationStatus)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              >
                {Object.entries(APP_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Preparation Status</label>
              <select
                value={preparationStatus}
                onChange={(e) => setPreparationStatus(e.target.value as ExamPreparationStatus)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              >
                {Object.entries(PREP_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dates */}
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Exam Timeline Dates</span>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={dateVerified}
                  onChange={(e) => setDateVerified(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#5146C7]"
                />
                Dates verified from official notification
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-3">
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Notification</label>
                <input
                  type="date"
                  value={notificationDate}
                  onChange={(e) => setNotificationDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">App Open</label>
                <input
                  type="date"
                  value={appOpenDate}
                  onChange={(e) => setAppOpenDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">App Close</label>
                <input
                  type="date"
                  value={appCloseDate}
                  onChange={(e) => setAppCloseDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Prelims</label>
                <input
                  type="date"
                  value={prelimDate}
                  onChange={(e) => setPrelimDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Mains</label>
                <input
                  type="date"
                  value={mainDate}
                  onChange={(e) => setMainDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Interview</label>
                <input
                  type="date"
                  value={interviewDate}
                  onChange={(e) => setInterviewDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Result</label>
                <input
                  type="date"
                  value={resultDate}
                  onChange={(e) => setResultDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Notification URL</label>
              <input
                type="url"
                value={notificationUrl}
                onChange={(e) => setNotificationUrl(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Syllabus URL</label>
              <input
                type="url"
                value={syllabusUrl}
                onChange={(e) => setSyllabusUrl(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Eligibility Notes</label>
            <textarea
              rows={2}
              value={eligibilityNotes}
              onChange={(e) => setEligibilityNotes(e.target.value)}
              placeholder="Degree, age limit, Tamil eligibility paper notes..."
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
            />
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
              {editingExam ? 'Save Changes' : 'Add Exam'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void handleDelete(deleteTarget);
        }}
        title="Delete Exam"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
