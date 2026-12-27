import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Briefcase,
  CheckCircle2,
  CheckSquare,
  Clock,
  Code2,
  Edit3,
  Plus,
  Scale,
  Square,
  Trash2,
} from 'lucide-react';
import { db } from '../database/db';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { formatINR, generateId } from '../utils/dateUtils';
import type { CareerDecision, LearningModule, LearningPath } from '../types';

const PATH_STATUS_COLORS: Record<LearningPath['status'], string> = {
  planned: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  active: 'bg-[#5146C7]/10 text-[#5146C7] dark:text-[#8E82F0]',
  paused: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  completed: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  backlog: 'bg-slate-500/10 text-slate-600 dark:text-slate-400',
};

const GOVT_TRANSITION_CHECKLIST = [
  '1. Official TNPSC / UPSC notification & eligibility criteria verified',
  '2. Minimum 6 months of living expenses saved in emergency fund',
  '3. Family financial commitments & monthly support aligned',
  '4. Mock test scores consistently above recent cut-off benchmarks',
  '5. Full syllabus 1st cycle + at least 2 complete revisions finished',
  '6. Prelims, Mains & Result waiting timeline (6–12 mo) mapped',
  '7. Current IT notice period, relieving letter & PF/gratuity terms checked',
  '8. Backup IT portfolio & Lo-Velora freelance pipeline kept warm',
  '9. Sleep (7h+), neck/posture & health routine stabilized',
  '10. Daily study hours sustainable without burnout for 90+ days',
  '11. Posting location preferences & relocation costs factored',
  '12. Net take-home pay vs current IT compensation gap acceptable',
  '13. Clear post-attempt re-entry plan if exam does not convert',
  '14. Written decision signed off after calm Sunday Review',
];

const CHECKLIST_STORAGE_KEY = 'sm_2027_govt_transition_checklist';

export const TechCareerPage: React.FC = () => {
  const learningPaths = useLiveQuery(() => db.learningPaths.toArray(), []) ?? [];
  const careerDecisions = useLiveQuery(() => db.careerDecisions.toArray(), []) ?? [];

  const [tab, setTab] = useState<'learning' | 'career'>('learning');

  // 14-point checklist state
  const [checkedPoints, setCheckedPoints] = useState<Record<number, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<number, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedPoints));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedPoints]);

  // Learning Path Modal
  const [lpModalOpen, setLpModalOpen] = useState(false);
  const [editingLp, setEditingLp] = useState<LearningPath | null>(null);
  const [lpName, setLpName] = useState('');
  const [lpCategory, setLpCategory] = useState('Full-Stack');
  const [lpStartDate, setLpStartDate] = useState('2027-01-01');
  const [lpTargetDate, setLpTargetDate] = useState('2027-12-31');
  const [lpPracticeHours, setLpPracticeHours] = useState(0);
  const [lpCertification, setLpCertification] = useState('');
  const [lpProjects, setLpProjects] = useState('');
  const [lpModulesText, setLpModulesText] = useState('');
  const [lpStatus, setLpStatus] = useState<LearningPath['status']>('active');
  const [lpNotes, setLpNotes] = useState('');
  const [deleteLpTarget, setDeleteLpTarget] = useState<LearningPath | null>(null);

  // Career Decision Modal
  const [cdModalOpen, setCdModalOpen] = useState(false);
  const [editingCd, setEditingCd] = useState<CareerDecision | null>(null);
  const [cdPathName, setCdPathName] = useState('');
  const [cdOfferStatus, setCdOfferStatus] = useState('');
  const [cdSalary, setCdSalary] = useState(0);
  const [cdBenefits, setCdBenefits] = useState('');
  const [cdWorkingHours, setCdWorkingHours] = useState('');
  const [cdLocation, setCdLocation] = useState('');
  const [cdRelocation, setCdRelocation] = useState(0);
  const [cdGrowth, setCdGrowth] = useState('');
  const [cdStability, setCdStability] = useState('');
  const [cdUpscTime, setCdUpscTime] = useState('');
  const [cdNotes, setCdNotes] = useState('');
  const [deleteCdTarget, setDeleteCdTarget] = useState<CareerDecision | null>(null);

  // Learning Path handlers
  const openCreateLp = () => {
    setEditingLp(null);
    setLpName('');
    setLpCategory('Full-Stack');
    setLpStartDate('2027-01-01');
    setLpTargetDate('2027-12-31');
    setLpPracticeHours(0);
    setLpCertification('');
    setLpProjects('');
    setLpModulesText('');
    setLpStatus('active');
    setLpNotes('');
    setLpModalOpen(true);
  };

  const openEditLp = (lp: LearningPath) => {
    setEditingLp(lp);
    setLpName(lp.name);
    setLpCategory(lp.category);
    setLpStartDate(lp.startDate);
    setLpTargetDate(lp.targetDate);
    setLpPracticeHours(lp.practiceHours);
    setLpCertification(lp.certification);
    setLpProjects(lp.projects.join(', '));
    setLpModulesText(lp.modules.map((m) => m.title).join('\n'));
    setLpStatus(lp.status);
    setLpNotes(lp.notes);
    setLpModalOpen(true);
  };

  const handleSaveLp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lpName.trim()) return;

    const existingCompleted = new Map(
      (editingLp?.modules ?? []).map((m) => [m.title.toLowerCase(), m.completed])
    );

    const modules: LearningModule[] = lpModulesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((title, idx) => ({
        id: editingLp?.modules[idx]?.id ?? generateId('mod'),
        title,
        completed: existingCompleted.get(title.toLowerCase()) ?? false,
      }));

    const completedCount = modules.filter((m) => m.completed).length;
    const progress = modules.length > 0 ? Math.round((completedCount / modules.length) * 100) : editingLp?.progress ?? 0;

    await db.learningPaths.put({
      id: editingLp ? editingLp.id : generateId('lp'),
      name: lpName.trim(),
      category: lpCategory.trim() || 'Tech',
      startDate: lpStartDate,
      targetDate: lpTargetDate,
      modules,
      projects: lpProjects
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      practiceHours: Math.max(0, Number(lpPracticeHours) || 0),
      certification: lpCertification.trim(),
      notes: lpNotes.trim(),
      progress,
      status: lpStatus,
    });
    setLpModalOpen(false);
  };

  const handleToggleModule = async (lp: LearningPath, moduleId: string) => {
    const updatedModules = lp.modules.map((m) =>
      m.id === moduleId ? { ...m, completed: !m.completed } : m
    );
    const completedCount = updatedModules.filter((m) => m.completed).length;
    const progress =
      updatedModules.length > 0 ? Math.round((completedCount / updatedModules.length) * 100) : 0;

    await db.learningPaths.update(lp.id, {
      modules: updatedModules,
      progress,
      status: progress === 100 ? 'completed' : lp.status === 'completed' ? 'active' : lp.status,
    });
  };

  const handleAddPracticeHours = async (lp: LearningPath, delta: number) => {
    await db.learningPaths.update(lp.id, {
      practiceHours: Math.max(0, Number(((lp.practiceHours || 0) + delta).toFixed(1))),
    });
  };

  // Career Decision handlers
  const openCreateCd = () => {
    setEditingCd(null);
    setCdPathName('');
    setCdOfferStatus('Evaluating');
    setCdSalary(0);
    setCdBenefits('');
    setCdWorkingHours('');
    setCdLocation('');
    setCdRelocation(0);
    setCdGrowth('');
    setCdStability('');
    setCdUpscTime('');
    setCdNotes('');
    setCdModalOpen(true);
  };

  const openEditCd = (cd: CareerDecision) => {
    setEditingCd(cd);
    setCdPathName(cd.pathName);
    setCdOfferStatus(cd.offerStatus);
    setCdSalary(cd.takeHomeSalary);
    setCdBenefits(cd.benefits);
    setCdWorkingHours(cd.workingHours);
    setCdLocation(cd.location);
    setCdRelocation(cd.relocationCosts);
    setCdGrowth(cd.careerGrowth);
    setCdStability(cd.stability);
    setCdUpscTime(cd.upscTime);
    setCdNotes(cd.notes);
    setCdModalOpen(true);
  };

  const handleSaveCd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cdPathName.trim()) return;

    await db.careerDecisions.put({
      id: editingCd ? editingCd.id : generateId('career'),
      pathName: cdPathName.trim(),
      offerStatus: cdOfferStatus.trim(),
      takeHomeSalary: Math.max(0, Number(cdSalary) || 0),
      benefits: cdBenefits.trim(),
      workingHours: cdWorkingHours.trim(),
      location: cdLocation.trim(),
      relocationCosts: Math.max(0, Number(cdRelocation) || 0),
      careerGrowth: cdGrowth.trim(),
      stability: cdStability.trim(),
      upscTime: cdUpscTime.trim(),
      notes: cdNotes.trim(),
    });
    setCdModalOpen(false);
  };

  const checklistCompletedCount = GOVT_TRANSITION_CHECKLIST.filter((_, idx) => checkedPoints[idx]).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Tech Skills &amp; Career Matrix</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Track Full-Stack &amp; Drupal learning paths and compare Path A (Govt) vs Path B (IT).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={tab === 'learning' ? openCreateLp : openCreateCd}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#4338B5]"
          >
            <Plus className="h-4 w-4" />
            {tab === 'learning' ? 'Add Learning Path' : 'Add Career Path'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--border-color)] pb-3">
        <button
          type="button"
          onClick={() => setTab('learning')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
            tab === 'learning'
              ? 'bg-[#5146C7] text-white'
              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          <Code2 className="h-4 w-4" />
          Tech Learning Paths ({learningPaths.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('career')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
            tab === 'career'
              ? 'bg-[#5146C7] text-white'
              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          <Scale className="h-4 w-4" />
          Career Decision &amp; 14-Point Checklist
        </button>
      </div>

      {tab === 'learning' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {learningPaths.map((lp) => (
            <div
              key={lp.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                        {lp.category}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 text-xs font-medium capitalize ${PATH_STATUS_COLORS[lp.status]}`}>
                        {lp.status}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-[var(--text-primary)]">{lp.name}</h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditLp(lp)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      aria-label={`Edit ${lp.name}`}
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteLpTarget(lp)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-600"
                      aria-label={`Delete ${lp.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-muted)]">Module Progress</span>
                    <span className="font-bold text-[#5146C7] dark:text-[#8E82F0]">{lp.progress}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full bg-[#5146C7] transition-all"
                      style={{ width: `${lp.progress}%` }}
                    />
                  </div>
                </div>

                {/* Practice Hours */}
                <div className="mt-4 flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                    <Clock className="h-4 w-4 text-[#5146C7]" />
                    Practice Hours: <strong>{lp.practiceHours}h</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAddPracticeHours(lp, 0.5)}
                      className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2 py-1 font-medium text-[var(--text-primary)] hover:bg-[#5146C7] hover:text-white"
                    >
                      +0.5h
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddPracticeHours(lp, 1)}
                      className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2 py-1 font-medium text-[var(--text-primary)] hover:bg-[#5146C7] hover:text-white"
                    >
                      +1h
                    </button>
                  </div>
                </div>

                {/* Modules Checklist */}
                <div className="mt-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">MODULES</p>
                  {lp.modules.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No modules added yet.</p>
                  ) : (
                    lp.modules.map((mod) => (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => handleToggleModule(lp, mod.id)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-[var(--bg-subtle)]"
                      >
                        {mod.completed ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span
                          className={
                            mod.completed
                              ? 'text-[var(--text-muted)] line-through'
                              : 'text-[var(--text-primary)]'
                          }
                        >
                          {mod.title}
                        </span>
                      </button>
                    ))
                  )}
                </div>

                {lp.projects.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-[var(--text-muted)]">Projects:</span>
                    {lp.projects.map((p) => (
                      <span
                        key={p}
                        className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs text-[var(--text-primary)]"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                )}

                {lp.notes && <p className="mt-3 text-xs text-[var(--text-muted)]">{lp.notes}</p>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Path A vs Path B Comparison Cards */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {careerDecisions.map((cd) => (
              <div
                key={cd.id}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#5146C7]/10 px-2.5 py-0.5 text-xs font-semibold text-[#5146C7] dark:text-[#8E82F0]">
                      <Briefcase className="h-3.5 w-3.5" />
                      {cd.offerStatus || 'Evaluating'}
                    </span>
                    <h3 className="mt-2 text-lg font-semibold text-[var(--text-primary)]">{cd.pathName}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditCd(cd)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      aria-label={`Edit ${cd.pathName}`}
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteCdTarget(cd)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-600"
                      aria-label={`Delete ${cd.pathName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs">
                  <div>
                    <span className="text-[var(--text-muted)]">Take-Home Salary</span>
                    <p className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                      {cd.takeHomeSalary > 0 ? formatINR(cd.takeHomeSalary) : 'TBD'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Relocation Costs</span>
                    <p className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                      {formatINR(cd.relocationCosts)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Location</span>
                    <p className="mt-0.5 font-medium text-[var(--text-primary)]">{cd.location || 'TBD'}</p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Stability</span>
                    <p className="mt-0.5 font-medium text-[var(--text-primary)]">{cd.stability || 'TBD'}</p>
                  </div>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">Working Hours: </span>
                    <span className="text-[var(--text-muted)]">{cd.workingHours || '—'}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">Benefits: </span>
                    <span className="text-[var(--text-muted)]">{cd.benefits || '—'}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">Career Growth: </span>
                    <span className="text-[var(--text-muted)]">{cd.careerGrowth || '—'}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">UPSC / Study Time: </span>
                    <span className="text-[var(--text-muted)]">{cd.upscTime || '—'}</span>
                  </div>
                  {cd.notes && <p className="pt-1 text-[var(--text-muted)]">{cd.notes}</p>}
                </div>
              </div>
            ))}
          </div>

          {/* 14-Point Govt Transition Checklist */}
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  14-Point Government Transition Decision Checklist
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Verify financial, exam-readiness, and career safety gates before transitioning full-time.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5146C7]/10 px-3 py-1 text-xs font-semibold text-[#5146C7] dark:text-[#8E82F0]">
                <CheckCircle2 className="h-4 w-4" />
                {checklistCompletedCount} / 14 Verified
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
              {GOVT_TRANSITION_CHECKLIST.map((label, idx) => {
                const checked = Boolean(checkedPoints[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setCheckedPoints((prev) => ({
                        ...prev,
                        [idx]: !prev[idx],
                      }))
                    }
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition ${
                      checked
                        ? 'border-emerald-500/30 bg-emerald-500/5 text-[var(--text-primary)]'
                        : 'border-[var(--border-color)] bg-[var(--bg-subtle)]/40 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    )}
                    <span className={checked ? 'font-medium' : ''}>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Learning Path Modal */}
      <Modal
        open={lpModalOpen}
        onClose={() => setLpModalOpen(false)}
        title={editingLp ? 'Edit Learning Path' : 'Add Learning Path'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveLp} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-muted)]">Path Name *</label>
              <input
                type="text"
                value={lpName}
                onChange={(e) => setLpName(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Category</label>
              <input
                type="text"
                value={lpCategory}
                onChange={(e) => setLpCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Status</label>
              <select
                value={lpStatus}
                onChange={(e) => setLpStatus(e.target.value as LearningPath['status'])}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
                <option value="backlog">Backlog</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Start Date</label>
              <input
                type="date"
                value={lpStartDate}
                onChange={(e) => setLpStartDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Target Date</label>
              <input
                type="date"
                value={lpTargetDate}
                onChange={(e) => setLpTargetDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Practice Hours</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={lpPracticeHours}
                onChange={(e) => setLpPracticeHours(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Certification</label>
              <input
                type="text"
                value={lpCertification}
                onChange={(e) => setLpCertification(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Modules (one per line)</label>
            <textarea
              rows={4}
              value={lpModulesText}
              onChange={(e) => setLpModulesText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Projects (comma-separated)</label>
            <input
              type="text"
              value={lpProjects}
              onChange={(e) => setLpProjects(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Notes</label>
            <textarea
              rows={2}
              value={lpNotes}
              onChange={(e) => setLpNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLpModalOpen(false)}
              className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              Save Path
            </button>
          </div>
        </form>
      </Modal>

      {/* Career Decision Modal */}
      <Modal
        open={cdModalOpen}
        onClose={() => setCdModalOpen(false)}
        title={editingCd ? 'Edit Career Path' : 'Add Career Path'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveCd} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-muted)]">Path Name *</label>
              <input
                type="text"
                value={cdPathName}
                onChange={(e) => setCdPathName(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Offer / Stage Status</label>
              <input
                type="text"
                value={cdOfferStatus}
                onChange={(e) => setCdOfferStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Take-Home Salary (INR)</label>
              <input
                type="number"
                min={0}
                value={cdSalary}
                onChange={(e) => setCdSalary(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Location</label>
              <input
                type="text"
                value={cdLocation}
                onChange={(e) => setCdLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Relocation Costs (INR)</label>
              <input
                type="number"
                min={0}
                value={cdRelocation}
                onChange={(e) => setCdRelocation(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Working Hours</label>
              <input
                type="text"
                value={cdWorkingHours}
                onChange={(e) => setCdWorkingHours(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)]">Stability</label>
              <input
                type="text"
                value={cdStability}
                onChange={(e) => setCdStability(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Benefits</label>
            <input
              type="text"
              value={cdBenefits}
              onChange={(e) => setCdBenefits(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Career Growth</label>
            <input
              type="text"
              value={cdGrowth}
              onChange={(e) => setCdGrowth(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">UPSC / Study Time</label>
            <input
              type="text"
              value={cdUpscTime}
              onChange={(e) => setCdUpscTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">Notes</label>
            <textarea
              rows={2}
              value={cdNotes}
              onChange={(e) => setCdNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCdModalOpen(false)}
              className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              Save Comparison
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteLpTarget)}
        onClose={() => setDeleteLpTarget(null)}
        onConfirm={() => {
          if (deleteLpTarget) void db.learningPaths.delete(deleteLpTarget.id);
        }}
        title="Delete Learning Path"
        message={`Delete "${deleteLpTarget?.name}"?`}
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={Boolean(deleteCdTarget)}
        onClose={() => setDeleteCdTarget(null)}
        onConfirm={() => {
          if (deleteCdTarget) void db.careerDecisions.delete(deleteCdTarget.id);
        }}
        title="Delete Career Path"
        message={`Delete "${deleteCdTarget?.pathName}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
