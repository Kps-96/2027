import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Award,
  BarChart3,
  ClipboardCheck,
  Edit3,
  Plus,
  Search,
  Target,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { formatDisplayDate, generateId } from '../utils/dateUtils';
import type { MockTest } from '../types';

function computeMockStats(
  totalQuestions: number,
  correct: number,
  incorrect: number,
  marksPerCorrect: number,
  negativeMarks: number
) {
  const safeTotal = Math.max(0, totalQuestions);
  const safeCorrect = Math.max(0, Math.min(correct, safeTotal));
  const safeIncorrect = Math.max(0, Math.min(incorrect, safeTotal - safeCorrect));
  const unattempted = Math.max(0, safeTotal - safeCorrect - safeIncorrect);
  const attempted = safeCorrect + safeIncorrect;

  const score = Number((safeCorrect * marksPerCorrect - safeIncorrect * negativeMarks).toFixed(2));
  const accuracy = attempted > 0 ? Number(((safeCorrect / attempted) * 100).toFixed(1)) : 0;

  return {
    totalQuestions: safeTotal,
    correct: safeCorrect,
    incorrect: safeIncorrect,
    unattempted,
    attempted,
    score,
    accuracy,
  };
}

export const MockTestsPage: React.FC = () => {
  const { activePlanningDate } = useApp();
  const exams = useLiveQuery(() => db.examRecords.toArray(), []) ?? [];
  const mockTests = useLiveQuery(() => db.mockTests.orderBy('testDate').toArray(), []) ?? [];

  const [examFilter, setExamFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<MockTest | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MockTest | null>(null);

  // Form state
  const [examId, setExamId] = useState('exam-tnpsc-g2');
  const [testName, setTestName] = useState('');
  const [testDate, setTestDate] = useState(activePlanningDate);
  const [subject, setSubject] = useState('Full Mock');
  const [totalQuestions, setTotalQuestions] = useState(200);
  const [correct, setCorrect] = useState(0);
  const [incorrect, setIncorrect] = useState(0);
  const [timeTakenMinutes, setTimeTakenMinutes] = useState(180);
  const [marksPerCorrect, setMarksPerCorrect] = useState(1.5);
  const [negativeMarks, setNegativeMarks] = useState(0);
  const [weakSubjectsInput, setWeakSubjectsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const examMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of exams) map.set(e.id, e.name);
    return map;
  }, [exams]);

  const filteredTests = useMemo(() => {
    return mockTests
      .filter((t) => {
        if (examFilter !== 'all' && t.examId !== examFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            t.testName.toLowerCase().includes(q) ||
            t.subject.toLowerCase().includes(q) ||
            t.weakSubjects.some((w) => w.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => b.testDate.localeCompare(a.testDate));
  }, [mockTests, examFilter, search]);

  const chartData = useMemo(() => {
    return [...filteredTests]
      .sort((a, b) => a.testDate.localeCompare(b.testDate))
      .map((t) => ({
        name: `${formatDisplayDate(t.testDate, 'dd MMM')} (${t.testName.slice(0, 12)})`,
        score: t.score,
        accuracy: t.accuracy,
      }));
  }, [filteredTests]);

  const summary = useMemo(() => {
    const count = filteredTests.length;
    if (count === 0) {
      return { count: 0, avgScore: 0, avgAccuracy: 0, bestScore: 0, totalAttempted: 0 };
    }
    const avgScore = Number((filteredTests.reduce((s, t) => s + t.score, 0) / count).toFixed(1));
    const avgAccuracy = Number((filteredTests.reduce((s, t) => s + t.accuracy, 0) / count).toFixed(1));
    const bestScore = Math.max(...filteredTests.map((t) => t.score));
    const totalAttempted = filteredTests.reduce((s, t) => s + t.correct + t.incorrect, 0);
    return { count, avgScore, avgAccuracy, bestScore, totalAttempted };
  }, [filteredTests]);

  const livePreview = useMemo(
    () => computeMockStats(totalQuestions, correct, incorrect, marksPerCorrect, negativeMarks),
    [totalQuestions, correct, incorrect, marksPerCorrect, negativeMarks]
  );

  const openCreate = () => {
    setEditingTest(null);
    setExamId(exams[0]?.id ?? 'exam-tnpsc-g2');
    setTestName('');
    setTestDate(activePlanningDate);
    setSubject('Full Mock');
    setTotalQuestions(200);
    setCorrect(0);
    setIncorrect(0);
    setTimeTakenMinutes(180);
    setMarksPerCorrect(1.5);
    setNegativeMarks(0);
    setWeakSubjectsInput('');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (t: MockTest) => {
    setEditingTest(t);
    setExamId(t.examId);
    setTestName(t.testName);
    setTestDate(t.testDate);
    setSubject(t.subject);
    setTotalQuestions(t.totalQuestions);
    setCorrect(t.correct);
    setIncorrect(t.incorrect);
    setTimeTakenMinutes(t.timeTakenMinutes);
    setMarksPerCorrect(t.marksPerCorrect);
    setNegativeMarks(t.negativeMarks);
    setWeakSubjectsInput(t.weakSubjects.join(', '));
    setNotes(t.notes);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testName.trim()) {
      setFormError('Test name is required.');
      return;
    }

    const computed = computeMockStats(
      Number(totalQuestions) || 0,
      Number(correct) || 0,
      Number(incorrect) || 0,
      Number(marksPerCorrect) || 0,
      Number(negativeMarks) || 0
    );

    const record: MockTest = {
      id: editingTest ? editingTest.id : generateId('mock'),
      examId,
      testName: testName.trim(),
      testDate,
      subject: subject.trim() || 'Full Mock',
      totalQuestions: computed.totalQuestions,
      correct: computed.correct,
      incorrect: computed.incorrect,
      unattempted: computed.unattempted,
      timeTakenMinutes: Math.max(0, Number(timeTakenMinutes) || 0),
      marksPerCorrect: Math.max(0, Number(marksPerCorrect) || 0),
      negativeMarks: Math.max(0, Number(negativeMarks) || 0),
      score: computed.score,
      accuracy: computed.accuracy,
      weakSubjects: weakSubjectsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      notes: notes.trim(),
    };

    await db.mockTests.put(record);
    setModalOpen(false);
  };

  const handleDelete = async (t: MockTest) => {
    await db.mockTests.delete(t.id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Mock Test Analytics</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Log mock tests with configurable marking schemes and track score &amp; accuracy trends.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#4338B5]"
        >
          <Plus className="h-4 w-4" />
          Log Mock Test
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>TESTS LOGGED</span>
            <ClipboardCheck className="h-4 w-4 text-[#5146C7]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{summary.count}</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{summary.totalAttempted} questions attempted</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>AVERAGE SCORE</span>
            <BarChart3 className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{summary.avgScore}</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">Across filtered tests</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>AVERAGE ACCURACY</span>
            <Target className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{summary.avgAccuracy}%</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">0 attempted = 0%</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>BEST SCORE</span>
            <Award className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{summary.bestScore}</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">Personal high</p>
        </div>
      </div>

      {/* Trend Chart */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
        <h2 className="mb-4 text-sm font-semibold text-[var(--text-primary)]">Score &amp; Accuracy Trend</h2>
        {chartData.length === 0 ? (
          <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[var(--border-color)] text-sm text-[var(--text-muted)]">
            Log at least one mock test to view your performance trend.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-color)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="score"
                  name="Score"
                  stroke="#5146C7"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="accuracy"
                  name="Accuracy (%)"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search test name, subject, or weak area..."
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
          />
        </div>
        <select
          value={examFilter}
          onChange={(e) => setExamFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
        >
          <option value="all">All Exams</option>
          {exams.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.name}
            </option>
          ))}
        </select>
      </div>

      {/* Mock Test List */}
      {filteredTests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] p-10 text-center">
          <ClipboardCheck className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">No mock tests recorded yet</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Click "Log Mock Test" to record your first attempt.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTests.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 shadow-sm"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md bg-[#5146C7]/10 px-2 py-0.5 font-medium text-[#5146C7] dark:text-[#8E82F0]">
                      {examMap.get(t.examId) ?? t.examId}
                    </span>
                    <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-medium text-[var(--text-muted)]">
                      {t.subject}
                    </span>
                    <span className="text-[var(--text-muted)]">{formatDisplayDate(t.testDate, 'dd MMM yyyy')}</span>
                    <span className="text-[var(--text-muted)]">• {t.timeTakenMinutes} min</span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-[var(--text-primary)]">{t.testName}</h3>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-lg font-bold text-[#5146C7] dark:text-[#8E82F0]">{t.score} pts</p>
                    <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{t.accuracy}% accuracy</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      aria-label={`Edit ${t.testName}`}
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(t)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-600"
                      aria-label={`Delete ${t.testName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[var(--border-color)] pt-2.5 text-xs text-[var(--text-muted)]">
                <span>
                  Correct: <strong className="text-emerald-600 dark:text-emerald-400">{t.correct}</strong>
                </span>
                <span>
                  Incorrect: <strong className="text-red-600 dark:text-red-400">{t.incorrect}</strong>
                </span>
                <span>
                  Unattempted: <strong className="text-[var(--text-primary)]">{t.unattempted}</strong> / {t.totalQuestions}
                </span>
                <span>
                  Scheme: <strong className="text-[var(--text-primary)]">+{t.marksPerCorrect} / -{t.negativeMarks}</strong>
                </span>
              </div>

              {t.weakSubjects.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-[var(--text-muted)]">Weak areas:</span>
                  {t.weakSubjects.map((w) => (
                    <span
                      key={w}
                      className="rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              )}

              {t.notes && <p className="mt-2 text-xs text-[var(--text-muted)]">{t.notes}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTest ? 'Edit Mock Test' : 'Log Mock Test'}
        subtitle="Score and accuracy are calculated automatically"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">{formError}</div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Exam *</label>
              <select
                value={examId}
                onChange={(e) => setExamId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Test Date</label>
              <input
                type="date"
                value={testDate}
                onChange={(e) => setTestDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-muted)]">Test Name *</label>
              <input
                type="text"
                value={testName}
                onChange={(e) => setTestName(e.target.value)}
                placeholder="e.g. TNPSC Group II Full Mock #1"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Subject / Scope</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Full Mock / Polity / Aptitude"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Time Taken (mins)</label>
              <input
                type="number"
                min={0}
                value={timeTakenMinutes}
                onChange={(e) => setTimeTakenMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          {/* Questions & Marking Scheme */}
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/50 p-3">
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-3">
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Total Questions</label>
                <input
                  type="number"
                  min={0}
                  value={totalQuestions}
                  onChange={(e) => setTotalQuestions(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Correct</label>
                <input
                  type="number"
                  min={0}
                  max={totalQuestions}
                  value={correct}
                  onChange={(e) => setCorrect(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Incorrect</label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, totalQuestions - correct)}
                  value={incorrect}
                  onChange={(e) => setIncorrect(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Marks / Correct</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={marksPerCorrect}
                  onChange={(e) => setMarksPerCorrect(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)]">Negative Marks</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="flex flex-col justify-end rounded-lg bg-[#5146C7]/10 px-2.5 py-1.5 text-xs">
                <span className="text-[var(--text-muted)]">Preview</span>
                <span className="font-bold text-[#5146C7] dark:text-[#8E82F0]">
                  {livePreview.score} pts ({livePreview.accuracy}%)
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">
              Weak Subjects (comma-separated)
            </label>
            <input
              type="text"
              value={weakSubjectsInput}
              onChange={(e) => setWeakSubjectsInput(e.target.value)}
              placeholder="e.g. Economy, Current Affairs"
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Analysis Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              {editingTest ? 'Save Changes' : 'Save Mock Test'}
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
        title="Delete Mock Test"
        message={`Delete "${deleteTarget?.testName}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
