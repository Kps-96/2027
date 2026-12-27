import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  BookOpen,
  CheckSquare,
  Flame,
  IndianRupee,
  ShoppingBag,
  Target,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { calculateHabitStats } from '../services/habitService';
import { addDaysToDateOnly, formatDisplayDate, formatINR, getWeekday } from '../utils/dateUtils';

type RangePreset = 'week' | 'month' | 'year_2027' | 'custom';

const CHART_COLORS = ['#5146C7', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6'];

function averageNullable(values: Array<number | null | undefined>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length === 0) return null;
  return Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10;
}

function getWeekBounds(anchorDate: string, weekStart: 'monday' | 'sunday'): { start: string; end: string } {
  const weekday = getWeekday(anchorDate); // 0=Sun..6=Sat
  const offset = weekStart === 'monday' ? (weekday === 0 ? -6 : 1 - weekday) : -weekday;
  const start = addDaysToDateOnly(anchorDate, offset);
  const end = addDaysToDateOnly(start, 6);
  return { start, end };
}

function getMonthBounds(anchorDate: string): { start: string; end: string } {
  const [y, m] = anchorDate.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return {
    start: `${y}-${mm}-01`,
    end: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export const AnalyticsPage: React.FC = () => {
  const { settings, todayStr, activePlanningDate } = useApp();

  const [preset, setPreset] = useState<RangePreset>('month');
  const [customStart, setCustomStart] = useState('2027-01-01');
  const [customEnd, setCustomEnd] = useState(activePlanningDate);

  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const dailyPlans = useLiveQuery(() => db.dailyPlans.toArray(), []) ?? [];
  const habits = useLiveQuery(() => db.habits.toArray(), []) ?? [];
  const habitEntries = useLiveQuery(() => db.habitEntries.toArray(), []) ?? [];
  const transactions = useLiveQuery(() => db.transactionRecords.toArray(), []) ?? [];
  const syllabusTopics = useLiveQuery(() => db.syllabusTopics.toArray(), []) ?? [];
  const mockTests = useLiveQuery(() => db.mockTests.toArray(), []) ?? [];
  const bucketItems = useLiveQuery(() => db.bucketItems.toArray(), []) ?? [];
  const goals = useLiveQuery(() => db.goals.toArray(), []) ?? [];

  const { startDate, endDate } = useMemo(() => {
    if (preset === 'week') {
      const b = getWeekBounds(activePlanningDate, settings.weekStart);
      return { startDate: b.start, endDate: b.end };
    }
    if (preset === 'month') {
      const b = getMonthBounds(activePlanningDate);
      return { startDate: b.start, endDate: b.end };
    }
    if (preset === 'year_2027') {
      return { startDate: '2027-01-01', endDate: '2027-12-31' };
    }
    const start = customStart <= customEnd ? customStart : customEnd;
    const end = customStart <= customEnd ? customEnd : customStart;
    return { startDate: start, endDate: end };
  }, [preset, activePlanningDate, settings.weekStart, customStart, customEnd]);

  // 1. Tasks in range
  const taskMetrics = useMemo(() => {
    const inRange = tasks.filter(
      (t) => t.scheduledDate >= startDate && t.scheduledDate <= endDate
    );
    const completed = inRange.filter((t) => t.status === 'completed').length;
    const total = inRange.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 1000) / 10 : null;

    const statusCounts = [
      { name: 'Completed', value: completed },
      { name: 'Planned', value: inRange.filter((t) => t.status === 'planned').length },
      { name: 'In Progress', value: inRange.filter((t) => t.status === 'in_progress').length },
      { name: 'Postponed', value: inRange.filter((t) => t.status === 'postponed').length },
      { name: 'Cancelled', value: inRange.filter((t) => t.status === 'cancelled').length },
    ].filter((s) => s.value > 0);

    return { total, completed, completionRate, statusCounts };
  }, [tasks, startDate, endDate]);

  // 2. DailyPlans in range (sleep, study/learning, mood/energy - never treat missing as 0)
  const planMetrics = useMemo(() => {
    const inRange = dailyPlans
      .filter((p) => p.date >= startDate && p.date <= endDate)
      .sort((a, b) => a.date.localeCompare(b.date));

    const avgSleep = averageNullable(inRange.map((p) => p.actualSleepHours));
    const avgMood = averageNullable(inRange.map((p) => p.mood));
    const avgEnergy = averageNullable(inRange.map((p) => p.energyLevel));

    const studyRows = inRange
      .filter(
        (p) =>
          p.examPrepMinutes !== null ||
          p.techLearningMinutes !== null ||
          p.freelanceMinutes !== null
      )
      .map((p) => ({
        date: p.date.slice(5),
        examPrep: p.examPrepMinutes,
        tech: p.techLearningMinutes,
        freelance: p.freelanceMinutes,
      }));

    const wellnessRows = inRange
      .filter((p) => p.actualSleepHours !== null || p.mood !== null || p.energyLevel !== null)
      .map((p) => ({
        date: p.date.slice(5),
        sleep: p.actualSleepHours,
        mood: p.mood,
        energy: p.energyLevel,
      }));

    return {
      loggedDays: inRange.length,
      avgSleep,
      avgMood,
      avgEnergy,
      studyRows,
      wellnessRows,
    };
  }, [dailyPlans, startDate, endDate]);

  // 3. Habits in range
  const habitMetrics = useMemo(() => {
    const activeHabits = habits.filter((h) => !h.isArchived && h.isActive);
    const entriesByHabit = new Map<string, typeof habitEntries>();
    for (const e of habitEntries) {
      const list = entriesByHabit.get(e.habitId) ?? [];
      list.push(e);
      entriesByHabit.set(e.habitId, list);
    }

    const perHabit = activeHabits
      .map((h) => {
        const stats = calculateHabitStats(
          h,
          entriesByHabit.get(h.id) ?? [],
          startDate,
          endDate,
          todayStr
        );
        return {
          name: h.name,
          consistency: stats.consistencyPercent,
          completed: stats.completedCount,
          scheduled: stats.scheduledCount,
        };
      })
      .filter((h) => h.scheduled > 0 && h.consistency !== null);

    const avgConsistency =
      perHabit.length > 0
        ? Math.round(
            (perHabit.reduce((sum, h) => sum + (h.consistency ?? 0), 0) / perHabit.length) * 10
          ) / 10
        : null;

    return { perHabit, avgConsistency };
  }, [habits, habitEntries, startDate, endDate, todayStr]);

  // 4. Transactions in range
  const financeMetrics = useMemo(() => {
    const inRange = transactions.filter((t) => t.date >= startDate && t.date <= endDate);
    if (inRange.length === 0) {
      return { count: 0, income: null, expense: null, net: null, byCategory: [] };
    }

    let income = 0;
    let expense = 0;
    const catMap = new Map<string, number>();

    for (const t of inRange) {
      if (t.type === 'income') income += t.amount;
      if (t.type === 'expense') {
        expense += t.amount;
        catMap.set(t.category || 'Other', (catMap.get(t.category || 'Other') ?? 0) + t.amount);
      }
    }

    const byCategory = Array.from(catMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return {
      count: inRange.length,
      income,
      expense,
      net: income - expense,
      byCategory,
    };
  }, [transactions, startDate, endDate]);

  // 5. Syllabus & Mock Tests
  const examMetrics = useMemo(() => {
    const statusOrder = [
      { key: 'not_started', label: 'Not Started' },
      { key: 'reading', label: 'Reading' },
      { key: 'notes_made', label: 'Notes Made' },
      { key: 'revised_1', label: 'Revised 1x' },
      { key: 'revised_2', label: 'Revised 2x' },
      { key: 'mastered', label: 'Mastered' },
    ] as const;

    const syllabusDist = statusOrder
      .map((s) => ({
        name: s.label,
        count: syllabusTopics.filter((t) => t.status === s.key).length,
      }))
      .filter((s) => s.count > 0);

    const attempted = syllabusTopics.reduce((sum, t) => sum + t.questionsAttempted, 0);
    const correct = syllabusTopics.reduce((sum, t) => sum + t.correctAnswers, 0);
    const topicAccuracy = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : null;

    const mocksInRange = mockTests
      .filter((m) => m.testDate >= startDate && m.testDate <= endDate)
      .sort((a, b) => a.testDate.localeCompare(b.testDate))
      .map((m) => ({
        name: `${m.testDate.slice(5)} (${m.testName.slice(0, 14)})`,
        score: m.score,
        accuracy: m.accuracy,
      }));

    const avgMockAccuracy = averageNullable(
      mockTests
        .filter((m) => m.testDate >= startDate && m.testDate <= endDate)
        .map((m) => m.accuracy)
    );

    return {
      totalTopics: syllabusTopics.length,
      syllabusDist,
      topicAccuracy,
      mocksInRange,
      avgMockAccuracy,
    };
  }, [syllabusTopics, mockTests, startDate, endDate]);

  // 6. Goals & Bucket List
  const goalsAndBucket = useMemo(() => {
    const activeGoals = goals.filter((g) => g.status === 'active' || g.status === 'in_progress');
    const completedGoals = goals.filter((g) => g.status === 'completed').length;
    const avgGoalProgress =
      goals.length > 0
        ? Math.round((goals.reduce((s, g) => s + g.progress, 0) / goals.length) * 10) / 10
        : null;

    const goalStatusData = [
      { name: 'Active/In Progress', value: activeGoals.length },
      { name: 'Planned/Backlog', value: goals.filter((g) => g.status === 'planned' || g.status === 'backlog').length },
      { name: 'Completed', value: completedGoals },
      { name: 'Paused/Archived', value: goals.filter((g) => g.status === 'paused' || g.status === 'archived').length },
    ].filter((d) => d.value > 0);

    const bucketCompleted = bucketItems.filter(
      (b) => b.status === 'completed' || b.status === 'purchased'
    ).length;

    return {
      totalGoals: goals.length,
      completedGoals,
      avgGoalProgress,
      goalStatusData,
      totalBucket: bucketItems.length,
      bucketCompleted,
    };
  }, [goals, bucketItems]);

  const EmptyChart = ({ label }: { label: string }) => (
    <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[var(--border-color)] text-xs text-[var(--text-muted)]">
      {label}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header & Date Range Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Analytics</h1>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Real metrics across {formatDisplayDate(startDate, 'dd MMM yyyy')} –{' '}
            {formatDisplayDate(endDate, 'dd MMM yyyy')}. Missing days are excluded, never counted as 0.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-1">
            {(
              [
                { key: 'week', label: 'Current Week' },
                { key: 'month', label: 'Current Month' },
                { key: 'year_2027', label: 'Full Year 2027' },
                { key: 'custom', label: 'Custom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setPreset(opt.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  preset === opt.key
                    ? 'bg-[#5146C7] text-white'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              />
              <span className="text-xs text-[var(--text-muted)]">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </div>
          )}
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <CheckSquare className="h-3.5 w-3.5 text-[#5146C7]" />
            Task Completion
          </div>
          <p className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
            {taskMetrics.completionRate !== null ? `${taskMetrics.completionRate}%` : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {taskMetrics.total > 0 ? `${taskMetrics.completed}/${taskMetrics.total} tasks` : 'No tasks'}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Flame className="h-3.5 w-3.5 text-emerald-500" />
            Habit Consistency
          </div>
          <p className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
            {habitMetrics.avgConsistency !== null ? `${habitMetrics.avgConsistency}%` : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {habitMetrics.perHabit.length > 0
              ? `${habitMetrics.perHabit.length} active habits`
              : 'No scheduled habits'}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <BarChart3 className="h-3.5 w-3.5 text-sky-500" />
            Avg Sleep / Mood
          </div>
          <p className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
            {planMetrics.avgSleep !== null ? `${planMetrics.avgSleep}h` : '—'} ·{' '}
            {planMetrics.avgMood !== null ? `${planMetrics.avgMood}/5` : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {planMetrics.loggedDays > 0 ? `${planMetrics.loggedDays} logged days` : 'No daily logs'}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <IndianRupee className="h-3.5 w-3.5 text-amber-500" />
            Net Cashflow
          </div>
          <p className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
            {financeMetrics.net !== null ? formatINR(financeMetrics.net) : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {financeMetrics.count > 0
              ? `${financeMetrics.count} transactions`
              : 'No transactions'}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <BookOpen className="h-3.5 w-3.5 text-purple-500" />
            Mock Accuracy
          </div>
          <p className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
            {examMetrics.avgMockAccuracy !== null ? `${examMetrics.avgMockAccuracy}%` : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {examMetrics.mocksInRange.length > 0
              ? `${examMetrics.mocksInRange.length} mock tests`
              : 'No mocks in range'}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Target className="h-3.5 w-3.5 text-rose-500" />
            Goals & Bucket
          </div>
          <p className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
            {goalsAndBucket.avgGoalProgress !== null ? `${goalsAndBucket.avgGoalProgress}%` : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {goalsAndBucket.bucketCompleted}/{goalsAndBucket.totalBucket} bucket done
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Habit Consistency */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Habit Consistency (%)
          </h2>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            Excludes future dates and planned rest days
          </p>
          {habitMetrics.perHabit.length === 0 ? (
            <EmptyChart label="No scheduled habit data in this range" />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={habitMetrics.perHabit}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="consistency" name="Consistency %" fill="#5146C7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Daily Learning Minutes */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Study, Tech & Freelance Minutes
          </h2>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            From logged daily plans in the selected range
          </p>
          {planMetrics.studyRows.length === 0 ? (
            <EmptyChart label="No learning minutes logged in this range" />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={planMetrics.studyRows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="examPrep" name="Exam Prep" fill="#5146C7" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="tech" name="Tech Learning" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="freelance" name="Freelance" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Sleep, Mood & Energy Trend */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Sleep, Mood & Energy Trend
          </h2>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            Only days with recorded values are plotted
          </p>
          {planMetrics.wellnessRows.length === 0 ? (
            <EmptyChart label="No sleep or mood entries in this range" />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={planMetrics.wellnessRows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="sleep" name="Sleep (hrs)" stroke="#5146C7" strokeWidth={2} connectNulls />
                  <Line type="monotone" dataKey="mood" name="Mood (1-5)" stroke="#10B981" strokeWidth={2} connectNulls />
                  <Line type="monotone" dataKey="energy" name="Energy (1-5)" stroke="#F59E0B" strokeWidth={2} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Expenses by Category */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Expense Breakdown
          </h2>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            {financeMetrics.income !== null
              ? `Income: ${formatINR(financeMetrics.income)} · Expenses: ${formatINR(financeMetrics.expense ?? 0)}`
              : 'From recorded transactions in range'}
          </p>
          {financeMetrics.byCategory.length === 0 ? (
            <EmptyChart label="No expenses recorded in this range" />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={financeMetrics.byCategory}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {financeMetrics.byCategory.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatINR(Number(val))} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Mock Test Scores & Accuracy */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Mock Test Score & Accuracy
          </h2>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            Performance across mock tests in the selected range
          </p>
          {examMetrics.mocksInRange.length === 0 ? (
            <EmptyChart label="No mock tests recorded in this range" />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={examMetrics.mocksInRange}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="score" name="Score" stroke="#5146C7" strokeWidth={2} />
                  <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#10B981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Syllabus & Goals Overview */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Syllabus Progress ({examMetrics.totalTopics} Topics)
          </h2>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            {examMetrics.topicAccuracy !== null
              ? `Overall Topic Question Accuracy: ${examMetrics.topicAccuracy}%`
              : 'Distribution across revision stages'}
          </p>
          {examMetrics.syllabusDist.length === 0 ? (
            <EmptyChart label="No syllabus topics added yet" />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={examMetrics.syllabusDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Topics" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Tasks & Goals Breakdown Footer */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Task Status Breakdown
          </h2>
          {taskMetrics.statusCounts.length === 0 ? (
            <EmptyChart label="No tasks scheduled in this range" />
          ) : (
            <div className="mt-3 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={taskMetrics.statusCounts}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    label
                  >
                    {taskMetrics.statusCounts.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Goals & Bucket List Snapshot
            </h2>
            <ShoppingBag className="h-4 w-4 text-[#5146C7]" />
          </div>
          {goalsAndBucket.goalStatusData.length === 0 ? (
            <EmptyChart label="No goals created yet" />
          ) : (
            <div className="mt-3 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={goalsAndBucket.goalStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    label
                  >
                    {goalsAndBucket.goalStatusData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
