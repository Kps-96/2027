import React, { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarDays, Edit3, HeartPulse, ListChecks, Plus, ShoppingBag, Sparkles, ShieldAlert, Trash2 } from 'lucide-react';
import { db } from '../database/db';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { formatINR, generateId } from '../utils/dateUtils';
import type { BucketCategory, BucketItem, PurchasePriority } from '../types';

// Option chips replace native <select> dropdowns: native pickers were
// reported not responding on the owner's phone, while tap buttons work
// everywhere. Values stored in the database are unchanged.
const PRIORITY_OPTIONS: Array<{ value: PurchasePriority; label: string }> = [
  { value: 'must_have', label: 'Must have' },
  { value: 'important', label: 'Important' },
  { value: 'optional', label: 'Optional' },
  { value: 'future', label: 'Future' },
];

const BUYING_STATUS_OPTIONS: Array<{ value: BucketItem['status']; label: string }> = [
  { value: 'researching', label: 'Researching' },
  { value: 'planned', label: 'Planned' },
  { value: 'saving', label: 'Saving' },
  { value: 'ready_to_purchase', label: 'Ready to purchase' },
  { value: 'purchased', label: 'Purchased' },
  { value: 'postponed', label: 'Postponed' },
];

const GENERAL_STATUS_OPTIONS: Array<{ value: BucketItem['status']; label: string }> = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
  { value: 'postponed', label: 'Postponed' },
];

const TABS: Array<{ id: BucketCategory; label: string; icon: React.ElementType }> = [
  { id: 'buying', label: 'Buying (INR)', icon: ShoppingBag },
  { id: 'common', label: 'Common Goals', icon: ListChecks },
  { id: 'health', label: 'Health', icon: HeartPulse },
  { id: 'experiences', label: 'Experiences', icon: Sparkles },
  { id: 'reduce', label: 'Activities to Reduce', icon: ShieldAlert },
];

export const BucketListPage: React.FC = () => {
  const items = useLiveQuery(() => db.bucketItems.toArray(), []) ?? [];
  const [activeTab, setActiveTab] = useState<BucketCategory>('buying');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BucketItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BucketItem | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<PurchasePriority>('must_have');
  const [status, setStatus] = useState<BucketItem['status']>('planned');
  const [estimatedPrice, setEstimatedPrice] = useState<number>(0);
  const [amountSaved, setAmountSaved] = useState<number>(0);
  const [targetDate, setTargetDate] = useState('');
  const [productLink, setProductLink] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const dateInputRef = useRef<HTMLInputElement>(null);

  // Some phone browsers only open the calendar sheet from an explicit
  // picker call, not from tapping the date field itself.
  const openDatePicker = () => {
    const input = dateInputRef.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      input.focus();
    }
  };

  const tabItems = useMemo(
    () => items.filter((i) => i.category === activeTab),
    [items, activeTab]
  );

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setPriority('important');
    setStatus(activeTab === 'buying' ? 'planned' : activeTab === 'reduce' || activeTab === 'health' ? 'ongoing' : 'not_started');
    setEstimatedPrice(0);
    setAmountSaved(0);
    setTargetDate('');
    setProductLink('');
    setLocation('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (item: BucketItem) => {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description);
    setPriority(item.priority);
    setStatus(item.status);
    setEstimatedPrice(item.estimatedPrice ?? 0);
    setAmountSaved(item.amountSaved ?? 0);
    setTargetDate(item.targetDate ?? '');
    setProductLink(item.productLink ?? '');
    setLocation(item.location ?? '');
    setNotes(item.notes);
    setModalOpen(true);
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();

    if (editing) {
      await db.bucketItems.update(editing.id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        estimatedPrice: Number(estimatedPrice) || 0,
        amountSaved: Number(amountSaved) || 0,
        targetDate: targetDate || undefined,
        productLink: productLink.trim() || undefined,
        location: location.trim() || undefined,
        notes: notes.trim(),
        updatedAt: now,
      });
    } else {
      await db.bucketItems.add({
        id: generateId('bkt'),
        category: activeTab,
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        estimatedPrice: Number(estimatedPrice) || 0,
        amountSaved: Number(amountSaved) || 0,
        targetDate: targetDate || undefined,
        productLink: productLink.trim() || undefined,
        location: location.trim() || undefined,
        notes: notes.trim(),
        createdAt: now,
        updatedAt: now,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">2027 Bucket List</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Purchases, life milestones, health actions, experiences, and habits to reduce.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#5146C7] text-white'
                  : 'border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* List */}
      <div className="grid gap-4 md:grid-cols-2">
        {tabItems.map((item) => {
          const target = item.estimatedPrice ?? 0;
          const saved = item.amountSaved ?? 0;
          const remaining = Math.max(0, target - saved);
          const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-[#5146C7]/10 px-2 py-0.5 text-[11px] font-semibold capitalize text-[#5146C7] dark:text-[#8E82F0]">
                    {item.priority.replace('_', ' ')}
                  </span>
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] capitalize text-[var(--text-muted)]">
                    {item.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                    aria-label="Edit item"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
                    aria-label="Delete item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h3 className="mt-2 text-base font-semibold">{item.title}</h3>
              {item.description && (
                <p className="mt-1 text-xs text-[var(--text-muted)]">{item.description}</p>
              )}

              {activeTab === 'buying' && (
                <div className="mt-3 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span>Estimated: {target > 0 ? formatINR(target) : 'Not set'}</span>
                    <span>Saved: {formatINR(saved)}</span>
                  </div>
                  {target > 0 && (
                    <>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-color)]">
                        <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                        <span>Remaining: {formatINR(remaining)}</span>
                        <span>{pct}% saved</span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {item.notes && (
                <p className="mt-2 text-xs italic text-[var(--text-muted)]">{item.notes}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Bucket List Item' : 'Add Bucket List Item'}
      >
        <form onSubmit={saveItem} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Item Name *</label>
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span id="bucket-priority-label" className="mb-1.5 block text-xs font-medium">
                Priority
              </span>
              <div role="radiogroup" aria-labelledby="bucket-priority-label" className="flex flex-wrap gap-1.5">
                {PRIORITY_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={priority === option.value}
                    onClick={() => setPriority(option.value)}
                    className={`min-h-[44px] rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors sm:min-h-0 ${
                      priority === option.value
                        ? 'bg-[#5146C7] text-white'
                        : 'border border-[var(--border-color)] bg-[var(--bg-app)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span id="bucket-status-label" className="mb-1.5 block text-xs font-medium">
                Status
              </span>
              <div role="radiogroup" aria-labelledby="bucket-status-label" className="flex flex-wrap gap-1.5">
                {(activeTab === 'buying' ? BUYING_STATUS_OPTIONS : GENERAL_STATUS_OPTIONS).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={status === option.value}
                    onClick={() => setStatus(option.value)}
                    className={`min-h-[44px] rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors sm:min-h-0 ${
                      status === option.value
                        ? 'bg-[#5146C7] text-white'
                        : 'border border-[var(--border-color)] bg-[var(--bg-app)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {activeTab === 'buying' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Estimated Price (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={estimatedPrice}
                  onChange={(e) => setEstimatedPrice(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Amount Saved (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={amountSaved}
                  onChange={(e) => setAmountSaved(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium" htmlFor="bucket-target-date">
                Target Date
              </label>
              <div className="relative">
                <input
                  id="bucket-target-date"
                  ref={dateInputRef}
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 pr-12 text-sm"
                />
                <button
                  type="button"
                  onClick={openDatePicker}
                  className="absolute right-1.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  aria-label="Open calendar date picker"
                >
                  <CalendarDays className="h-5 w-5" />
                </button>
              </div>
            </div>
            {activeTab === 'buying' ? (
              <div>
                <label className="mb-1 block text-xs font-medium">Product Link</label>
                <input
                  type="url"
                  value={productLink}
                  onChange={(e) => setProductLink(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
                />
              </div>
            ) : activeTab === 'experiences' ? (
              <div>
                <label className="mb-1 block text-xs font-medium">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
                />
              </div>
            ) : null}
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

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[48px] rounded-xl border border-[var(--border-color)] px-4 py-2.5 text-sm font-medium sm:min-h-0 sm:rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-[#5146C7] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4338B5] sm:min-h-0 sm:rounded-lg sm:font-medium"
            >
              Save Item
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void db.bucketItems.delete(deleteTarget.id);
        }}
        title="Delete Bucket List Item"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
