import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { endOfWeek, startOfWeek } from 'date-fns';
import {
  Activity,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from '../components/ui/Modal';
import {
  addDaysToDateOnly,
  formatDateOnly,
  formatDisplayDate,
  generateId,
  parseDateOnly,
} from '../utils/dateUtils';
import type { WeeklyReview } from '../types';

const SUNDAY_REVIEW_QUESTIONS: Array<{ key: string; label: string; placeholder: string }> = [
  {
    key: 'q1_wins',
    label: '1. What were my top 3 wins this week?',
    placeholder: 'Completed polity revision, shipped client milestone, maintained sleep...',
  },
  {
    key: 'q2_exam_progress',
    label: '2. How did my TNPSC / exam preparation progress against target?',
    placeholder: 'Syllabus topics covered, mock test insights, weak areas...',
  },
  {
    key: 'q3_tech_freelance',
    label: '3. What did I build or learn in Tech / Lo-Velora freelance?',
    placeholder: 'Modules completed, outreach sent, client deliverables...',
  },
  {
    key: 'q4_health_sleep',
    label: '4. How were my sleep, posture, neck comfort, and exercise?',
    placeholder: 'Average sleep hours, workout consistency, physical signals...',
  },
  {
    key: 'q5_distractions',
    label: '5. What drained my time or broke my routine?',
    placeholder: 'Screen time, late nights, context switching...',
  },
  {
    key: 'q6_finance_discipline',
    label: '6. Did I stay aligned with my 2027 savings & spending rules?',
    placeholder: 'Impulse spends avoided, savings contributed...',
  },
  {
    key: 'q7_grateful',
    label: '7. What am I grateful for or proud of handling calmly?',
    placeholder: 'Patience, consistency, support from family/friends...',
  },
  {
    key: 'q8_drop_or_delegate',
    label: '8. What should I stop doing or simplify next week?',
    placeholder: 'Low-value tasks, extra courses, unnecessary commitments...',
  },
  {
    key: 'q9_key_adjustment',
    label: '9. What is the single highest-leverage adjustment for next week?',
    placeholder: 'e.g. Protect 6:00–7:30 AM strictly for TNPSC revision...',
  },
  {
    key: 'q10_mindset',
    label: '10. One-line mindset intention for the upcoming week',
    placeholder: 'Calm, steady execution — consistency over intensity.',
  },
];

function getWeekBounds(anchorDateStr: string, weekStartPref: 'monday' | 'sunday') {
  const d = parseDateOnly(anchorDateStr);
  const weekStartsOn = weekStartPref === 'sunday' ? 0 : 1;
  const start = startOfWeek(d, { weekStartsOn });
  const end = endOfWeek(d, { weekStartsOn });
  return {
    weekStart: formatDateOnly(start),
    weekEnd: formatDateOnly(end),
  };
}

export const WeeklyReviewPage: React.FC = () => {
  const { settings, activePlanningDate } = useApp();
  const initialBounds = useMemo(
    () => getWeekBounds(activePlanningDate, settings.weekStart),
    [activePlanningDate, settings.weekStart]
  );

  const [weekStart, setWeekStart] = useState(initialBounds.weekStart);
  const [weekEnd, setWeekEnd] = useState(initialBounds.weekEnd);
  const [savedNotice, setSavedNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<WeeklyReview | null>(null);

  const reviews = useLiveQuery(() => db.weeklyReviews.orderBy('weekStart').reverse().toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const dailyPlans = useLiveQuery(() => db.dailyPlans.toArray(), []) ?? [];
  const habitEntries = useLiveQuery(() => db.habitEntries.toArray(), []) ?? [];

  // Active review form state
  const existingReview = useMemo(
    () => reviews.find((r) => r.weekStart === weekStart && r.weekEnd === weekEnd) ?? null,
    [reviews, weekStart, weekEnd]
  );

  const [mainMission, setMainMission] = useState('');
  const [topThreeGoalsText, setTopThreeGoalsText] = useState('');
  const [nextWeekTargetsText, setNextWeekTargetsText] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    if (existingReview) {
      setMainMission(existingReview.mainMission);
      setTopThreeGoalsText(existingReview.topThreeGoals.join('\n'));
      setNextWeekTargetsText(existingReview.nextWeekTargets.join('\n'));
      setAnswers(existingReview.answers || {});
    } else {
      setMainMission('');
      setTopThreeGoalsText('');
      setNextWeekTargetsText('');
      setAnswers({});
    }
  }, [existingReview, weekStart, weekEnd]);

  // Real weekly stats from db.tasks, db.dailyPlans, db.habitEntries
  const weeklyStats = useMemo(() => {
    const weekTasks = tasks.filter(
      (t) => t.scheduledDate >= weekStart && t.scheduledDate <= weekEnd
    );
    const completedTasks = weekTasks.filter((t) => t.status === 'completed').length;
    const taskRate = weekTasks.length > 0 ? Math.round((completedTasks / weekTasks.length) * 100) : 0;

    const weekPlans = dailyPlans.filter((p) => p.date >= weekStart && p.date <= weekEnd);
    const sleepEntries = weekPlans.filter((p) => p.actualSleepHours !== null);
    const avgSleep =
      sleepEntries.length > 0
        ? Number(
            (
              sleepEntries.reduce((s, p) => s + (p.actualSleepHours || 0), 0) / sleepEntries.length
            ).toFixed(1)
          )
        : 0;
    const examMinutes = weekPlans.reduce((s, p) => s + (p.examPrepMinutes || 0), 0);
    const techMinutes = weekPlans.reduce((s, p) => s + (p.techLearningMinutes || 0), 0);
    const freelanceMinutes = weekPlans.reduce((s, p) => s + (p.freelanceMinutes || 0), 0);
    const exerciseMinutes = weekPlans.reduce((s, p) => s + (p.exerciseMinutes || 0), 0);

    const weekHabits = habitEntries.filter(
      (h) => h.date >= weekStart && h.date <= weekEnd && !h.isRestDay
    );
    const completedHabits = weekHabits.filter((h) => h.completed).length;
    const habitRate =
      weekHabits.length > 0 ? Math.round((completedHabits / weekHabits.length) * 100) : 0;

    return {
      totalTasks: weekTasks.length,
      completedTasks,
      taskRate,
      avgSleep,
      examHours: Number((examMinutes / 60).toFixed(1)),
      techHours: Number((techMinutes / 60).toFixed(1)),
      freelanceHours: Number((freelanceMinutes / 60).toFixed(1)),
      exerciseMinutes,
      completedHabits,
      totalHabits: weekHabits.length,
      habitRate,
    };
  }, [tasks, dailyPlans, habitEntries, weekStart, weekEnd]);

  const shiftWeek = (deltaWeeks: number) => {
    const newStart = addDaysToDateOnly(weekStart, deltaWeeks * 7);
    const newEnd = addDaysToDateOnly(weekEnd, deltaWeeks * 7);
    setWeekStart(newStart);
    setWeekEnd(newEnd);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const record: WeeklyReview = {
      id: existingReview ? existingReview.id : generateId('wrev'),
      weekStart,
      weekEnd,
      mainMission: mainMission.trim(),
      topThreeGoals: topThreeGoalsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      answers,
      nextWeekTargets: nextWeekTargetsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString(),
    };

    await db.weeklyReviews.put(record);
    setSavedNotice('Weekly review saved to IndexedDB.');
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleLoadReview = (rev: WeeklyReview) => {
    setWeekStart(rev.weekStart);
    setWeekEnd(rev.weekEnd);
  };

  const handleDeleteReview = async (rev: WeeklyReview) => {
    await db.weeklyReviews.delete(rev.id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Sunday Weekly Review</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Reflect on real weekly execution metrics and complete your 10-question Sunday Review.
          </p>
        </div>

        {/* Week Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => shiftWeek(-1)}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs">
            <Calendar className="h-4 w-4 text-[#5146C7]" />
            <input
              type="date"
              value={weekStart}
              onChange={(e) => setWeekStart(e.target.value)}
              className="bg-transparent text-[var(--text-primary)] focus:outline-none"
            />
            <span className="text-[var(--text-muted)]">to</span>
            <input
              type="date"
              value={weekEnd}
              onChange={(e) => setWeekEnd(e.target.value)}
              className="bg-transparent text-[var(--text-primary)] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => shiftWeek(1)}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Real Weekly Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>TASKS COMPLETED</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {weeklyStats.completedTasks} / {weeklyStats.totalTasks}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{weeklyStats.taskRate}% completion</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>HABIT ADHERENCE</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{weeklyStats.habitRate}%</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {weeklyStats.completedHabits}/{weeklyStats.totalHabits} entries
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>STUDY &amp; TECH HOURS</span>
            <BookOpen className="h-4 w-4 text-[#5146C7]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {weeklyStats.examHours}h / {weeklyStats.techHours}h
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Exam / Tech (+{weeklyStats.freelanceHours}h freelance)
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>AVG SLEEP &amp; EXERCISE</span>
            <Activity className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {weeklyStats.avgSleep > 0 ? `${weeklyStats.avgSleep}h` : '—'}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{weeklyStats.exerciseMinutes} mins exercise</p>
        </div>
      </div>

      {/* Main Content Grid: Review Form + Past Reviews */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Week of {formatDisplayDate(weekStart, 'dd MMM')} – {formatDisplayDate(weekEnd, 'dd MMM yyyy')}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {existingReview ? 'Editing saved review' : 'New weekly review'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {savedNotice && (
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{savedNotice}</span>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#4338B5]"
              >
                <Save className="h-4 w-4" />
                Save Review
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Weekly Main Mission
              </label>
              <input
                type="text"
                value={mainMission}
                onChange={(e) => setMainMission(e.target.value)}
                placeholder="What was the #1 focus of this week?"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Top 3 Goals (one per line)
              </label>
              <textarea
                rows={3}
                value={topThreeGoalsText}
                onChange={(e) => setTopThreeGoalsText(e.target.value)}
                placeholder="Goal 1&#10;Goal 2&#10;Goal 3"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Next Week Targets (one per line)
              </label>
              <textarea
                rows={3}
                value={nextWeekTargetsText}
                onChange={(e) => setNextWeekTargetsText(e.target.value)}
                placeholder="Target 1&#10;Target 2&#10;Target 3"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
          </div>

          {/* 10 Sunday Review Questions */}
          <div className="space-y-4 pt-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">10 Sunday Review Questions</h3>
            {SUNDAY_REVIEW_QUESTIONS.map((q) => (
              <div key={q.key}>
                <label className="block text-xs font-medium text-[var(--text-primary)]">{q.label}</label>
                <textarea
                  rows={2}
                  value={answers[q.key] ?? ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [q.key]: e.target.value,
                    }))
                  }
                  placeholder={q.placeholder}
                  className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
                />
              </div>
            ))}
          </div>
        </form>

        {/* Saved Reviews History */}
        <div className="space-y-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Saved Reviews ({reviews.length})</h2>
            <button
              type="button"
              onClick={() => {
                setWeekStart(initialBounds.weekStart);
                setWeekEnd(initialBounds.weekEnd);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5146C7] hover:underline dark:text-[#8E82F0]"
            >
              <Plus className="h-3.5 w-3.5" />
              Current Week
            </button>
          </div>

          {reviews.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No weekly reviews saved yet. Complete the form and click Save Review.
            </p>
          ) : (
            <div className="space-y-2">
              {reviews.map((rev) => {
                const isSelected = rev.weekStart === weekStart && rev.weekEnd === weekEnd;
                const answeredCount = Object.values(rev.answers || {}).filter((v) => v.trim()).length;
                return (
                  <div
                    key={rev.id}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3 transition ${
                      isSelected
                        ? 'border-[#5146C7] bg-[#5146C7]/5'
                        : 'border-[var(--border-color)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadReview(rev)}
                      className="flex-1 text-left"
                    >
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {formatDisplayDate(rev.weekStart, 'dd MMM')} – {formatDisplayDate(rev.weekEnd, 'dd MMM yyyy')}
                      </p>
                      {rev.mainMission && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-muted)]">{rev.mainMission}</p>
                      )}
                      <p className="mt-1 text-[11px] text-[var(--text-muted)]">{answeredCount}/10 questions answered</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rev)}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-600"
                      aria-label="Delete weekly review"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void handleDeleteReview(deleteTarget);
        }}
        title="Delete Weekly Review"
        message={`Delete review for ${deleteTarget?.weekStart} to ${deleteTarget?.weekEnd}?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
