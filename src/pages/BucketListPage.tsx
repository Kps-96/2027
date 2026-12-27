import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Edit3, HeartPulse, ListChecks, Plus, ShoppingBag, Sparkles, ShieldAlert, Trash2 } from 'lucide-react';
import { db } from '../database/db';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { formatINR, generateId } from '../utils/dateUtils';
import type { BucketCategory, BucketItem, PurchasePriority } from '../types';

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
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PurchasePriority)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              >
                <option value="must_have">Must have</option>
                <option value="important">Important</option>
                <option value="optional">Optional</option>
                <option value="future">Future</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BucketItem['status'])}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              >
                {activeTab === 'buying' ? (
                  <>
                    <option value="researching">Researching</option>
                    <option value="planned">Planned</option>
                    <option value="saving">Saving</option>
                    <option value="ready_to_purchase">Ready to purchase</option>
                    <option value="purchased">Purchased</option>
                    <option value="postponed">Postponed</option>
                  </>
                ) : (
                  <>
                    <option value="not_started">Not started</option>
                    <option value="in_progress">In progress</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="postponed">Postponed</option>
                  </>
                )}
              </select>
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
              <label className="mb-1 block text-xs font-medium">Target Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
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

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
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
