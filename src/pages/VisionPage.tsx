import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Compass, Edit3, Pin, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { db } from '../database/db';
import { ConfirmDialog } from '../components/ui/Modal';
import { generateId } from '../utils/dateUtils';
import type { PersonalRule } from '../types';

export const VisionPage: React.FC = () => {
  const vision = useLiveQuery(() => db.annualVision.get('2027'), []);
  const rules = useLiveQuery(() => db.personalRules.orderBy('order').toArray(), []) ?? [];

  const [editingVision, setEditingVision] = useState(false);
  const [theme, setTheme] = useState('');
  const [statement, setStatement] = useState('');
  const [targetsText, setTargetsText] = useState('');

  const [newRuleText, setNewRuleText] = useState('');
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [editingRuleText, setEditingRuleText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PersonalRule | null>(null);

  const startEditVision = () => {
    if (!vision) return;
    setTheme(vision.theme);
    setStatement(vision.visionStatement);
    setTargetsText(vision.yearTargets.join('\n'));
    setEditingVision(true);
  };

  const saveVision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!theme.trim() || !statement.trim()) return;
    await db.annualVision.put({
      id: '2027',
      theme: theme.trim(),
      visionStatement: statement.trim(),
      yearTargets: targetsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString(),
    });
    setEditingVision(false);
  };

  const addRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleText.trim()) return;
    const maxOrder = rules.reduce((m, r) => Math.max(m, r.order), 0);
    await db.personalRules.add({
      id: generateId('rule'),
      text: newRuleText.trim(),
      isPinnedToDashboard: rules.length === 0,
      order: maxOrder + 1,
      createdAt: new Date().toISOString(),
    });
    setNewRuleText('');
  };

  const saveRuleEdit = async (rule: PersonalRule) => {
    if (!editingRuleText.trim()) return;
    await db.personalRules.update(rule.id, { text: editingRuleText.trim() });
    setEditingRuleId(null);
  };

  const pinRule = async (ruleId: string) => {
    await db.transaction('rw', db.personalRules, async () => {
      const all = await db.personalRules.toArray();
      for (const r of all) {
        await db.personalRules.update(r.id, { isPinnedToDashboard: r.id === ruleId });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Annual Vision & Personal Rules</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Your 2027 transformation north star and guiding principles.
          </p>
        </div>
      </div>

      {/* Annual Vision Card */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-[#5146C7]/10 p-2.5 text-[#5146C7] dark:text-[#8E82F0]">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5146C7] dark:text-[#8E82F0]">
                Annual Theme
              </span>
              <h2 className="text-xl font-bold">{vision?.theme ?? '2027 — My Year of Transformation'}</h2>
            </div>
          </div>
          {!editingVision && (
            <button
              type="button"
              onClick={startEditVision}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Vision
            </button>
          )}
        </div>

        {editingVision ? (
          <form onSubmit={saveVision} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium">Annual Theme *</label>
              <input
                type="text"
                required
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Vision Statement *</label>
              <textarea
                rows={4}
                required
                value={statement}
                onChange={(e) => setStatement(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                2027 Key Outcomes (one per line)
              </label>
              <textarea
                rows={5}
                value={targetsText}
                onChange={(e) => setTargetsText(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingVision(false)}
                className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm font-medium hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
              >
                <Save className="h-4 w-4" />
                Save Vision
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            <blockquote className="rounded-xl border-l-4 border-[#5146C7] bg-[var(--bg-subtle)] p-4 text-sm italic leading-relaxed">
              “{vision?.visionStatement}”
            </blockquote>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                By December 31, 2027
              </h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {vision?.yearTargets.map((t, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-xl border border-[var(--border-color)] p-3 text-sm"
                  >
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#7465E8]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* Personal Rules */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Personal Rules</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Pin one rule to display calmly on your Dashboard.
            </p>
          </div>
        </div>

        <form onSubmit={addRule} className="mb-4 flex gap-2">
          <input
            type="text"
            placeholder="Add a personal rule..."
            value={newRuleText}
            onChange={(e) => setNewRuleText(e.target.value)}
            className="flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
          >
            <Plus className="h-4 w-4" />
            Add Rule
          </button>
        </form>

        <div className="space-y-2">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                rule.isPinnedToDashboard
                  ? 'border-[#5146C7]/50 bg-[#5146C7]/5'
                  : 'border-[var(--border-color)]'
              }`}
            >
              {editingRuleId === rule.id ? (
                <div className="flex flex-1 items-center gap-2">
                  <input
                    type="text"
                    value={editingRuleText}
                    onChange={(e) => setEditingRuleText(e.target.value)}
                    className="flex-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => void saveRuleEdit(rule)}
                    className="rounded-lg bg-[#5146C7] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingRuleId(null)}
                    className="rounded-lg border border-[var(--border-color)] px-3 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <span className="text-sm">{rule.text}</span>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void pinRule(rule.id)}
                      className={`rounded-lg p-1.5 text-xs ${
                        rule.isPinnedToDashboard
                          ? 'bg-[#5146C7] text-white'
                          : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                      }`}
                      title={rule.isPinnedToDashboard ? 'Pinned to Dashboard' : 'Pin to Dashboard'}
                      aria-label="Pin rule to dashboard"
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRuleId(rule.id);
                        setEditingRuleText(rule.text);
                      }}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                      aria-label="Edit rule"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rule)}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
                      aria-label="Delete rule"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void db.personalRules.delete(deleteTarget.id);
        }}
        title="Delete Personal Rule"
        message={`Are you sure you want to delete "${deleteTarget?.text}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
