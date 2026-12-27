import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BellRing,
  Briefcase,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  IndianRupee,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { db } from '../database/db';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import {
  addDaysToDateOnly,
  formatDisplayDate,
  formatINR,
  generateId,
  getDefault2027Date,
} from '../utils/dateUtils';
import type { ClientRecord, ClientStatus } from '../types';

const STATUS_META: Record<
  ClientStatus,
  { label: string; badgeClass: string }
> = {
  lead: {
    label: 'Prospect / Lead',
    badgeClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
  },
  contacted: {
    label: 'Contacted',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  },
  follow_up: {
    label: 'Follow-up Required',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  proposal_sent: {
    label: 'Proposal Sent',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
  },
  negotiating: {
    label: 'Discussion / Negotiating',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  },
  active: {
    label: 'Won / Active',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
  },
  declined: {
    label: 'Lost / Declined',
    badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
  },
};

const ALL_STATUSES: ClientStatus[] = [
  'lead',
  'contacted',
  'follow_up',
  'proposal_sent',
  'negotiating',
  'active',
  'completed',
  'declined',
];

const CONTACT_METHODS = ['Email', 'LinkedIn', 'Cold Call', 'WhatsApp', 'Instagram', 'Referral'];

export const FreelancePage: React.FC = () => {
  const clients = useLiveQuery(() => db.clientRecords.toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);

  const today = getDefault2027Date(settings?.timezone);
  const nextWeek = addDaysToDateOnly(today, 7);

  const [statusFilter, setStatusFilter] = useState<ClientStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal & delete state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientRecord | null>(null);

  // Form fields
  const [businessName, setBusinessName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [website, setWebsite] = useState('');
  const [contactMethod, setContactMethod] = useState('Email');
  const [serviceRequired, setServiceRequired] = useState('');
  const [outreachDate, setOutreachDate] = useState(today);
  const [followUpDate, setFollowUpDate] = useState('');
  const [status, setStatus] = useState<ClientStatus>('lead');
  const [expectedValue, setExpectedValue] = useState<string>('0');
  const [agreedValue, setAgreedValue] = useState<string>('0');
  const [actualPaid, setActualPaid] = useState<string>('0');
  const [notes, setNotes] = useState('');

  // Pipeline summary counts & financial totals
  const summary = useMemo(() => {
    const counts: Record<ClientStatus, number> = {
      lead: 0,
      contacted: 0,
      follow_up: 0,
      proposal_sent: 0,
      negotiating: 0,
      active: 0,
      completed: 0,
      declined: 0,
    };

    let expectedPipeline = 0;
    let agreedTotal = 0;
    let actualPaidTotal = 0;

    for (const c of clients) {
      counts[c.status] = (counts[c.status] ?? 0) + 1;
      // Expected value is strictly pipeline projection (exclude declined), never actual income
      if (c.status !== 'declined') {
        expectedPipeline += c.expectedValue || 0;
      }
      agreedTotal += c.agreedValue || 0;
      actualPaidTotal += c.actualPaid || 0;
    }

    return {
      counts,
      total: clients.length,
      wonCount: counts.active + counts.completed,
      expectedPipeline,
      agreedTotal,
      actualPaidTotal,
      pendingReceivable: Math.max(0, agreedTotal - actualPaidTotal),
    };
  }, [clients]);

  // Follow-up reminders (overdue, today, or due within 7 days, excluding completed/declined)
  const followUpReminders = useMemo(() => {
    return clients
      .filter(
        (c) =>
          c.followUpDate &&
          c.status !== 'completed' &&
          c.status !== 'declined' &&
          c.followUpDate <= nextWeek
      )
      .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
  }, [clients, nextWeek]);

  // Filtered clients
  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clients
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (!q) return true;
        return (
          c.businessName.toLowerCase().includes(q) ||
          c.contactPerson.toLowerCase().includes(q) ||
          c.serviceRequired.toLowerCase().includes(q) ||
          c.contactMethod.toLowerCase().includes(q) ||
          c.notes.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.outreachDate || '').localeCompare(a.outreachDate || ''));
  }, [clients, statusFilter, searchQuery]);

  const openCreate = () => {
    setEditing(null);
    setBusinessName('');
    setContactPerson('');
    setWebsite('');
    setContactMethod('Email');
    setServiceRequired('');
    setOutreachDate(today);
    setFollowUpDate(addDaysToDateOnly(today, 3));
    setStatus('lead');
    setExpectedValue('0');
    setAgreedValue('0');
    setActualPaid('0');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (client: ClientRecord) => {
    setEditing(client);
    setBusinessName(client.businessName);
    setContactPerson(client.contactPerson);
    setWebsite(client.website);
    setContactMethod(client.contactMethod || 'Email');
    setServiceRequired(client.serviceRequired);
    setOutreachDate(client.outreachDate || today);
    setFollowUpDate(client.followUpDate || '');
    setStatus(client.status);
    setExpectedValue(String(client.expectedValue ?? 0));
    setAgreedValue(String(client.agreedValue ?? 0));
    setActualPaid(String(client.actualPaid ?? 0));
    setNotes(client.notes ?? '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) return;

    const payload: Omit<ClientRecord, 'id'> = {
      businessName: businessName.trim(),
      contactPerson: contactPerson.trim(),
      website: website.trim(),
      contactMethod: contactMethod.trim() || 'Email',
      serviceRequired: serviceRequired.trim(),
      outreachDate,
      followUpDate,
      status,
      expectedValue: Number(expectedValue) || 0,
      agreedValue: Number(agreedValue) || 0,
      actualPaid: Number(actualPaid) || 0,
      notes: notes.trim(),
    };

    if (editing) {
      await db.clientRecords.update(editing.id, payload);
    } else {
      await db.clientRecords.add({
        id: generateId('cli'),
        ...payload,
      });
    }
    setModalOpen(false);
  };

  const handleQuickStatusChange = async (client: ClientRecord, newStatus: ClientStatus) => {
    await db.clientRecords.update(client.id, { status: newStatus });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.clientRecords.delete(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Lo-Velora Client Pipeline
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Outreach tracker, follow-up reminders, and expected vs. agreed vs. actual payments.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#4338B5]"
        >
          <Plus className="h-4 w-4" />
          Add Client
        </button>
      </div>

      {/* Financial & Pipeline KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Total Clients
            </span>
            <span className="rounded-lg bg-[#5146C7]/15 p-2 text-[#5146C7] dark:text-[#8E82F0]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{summary.total}</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {summary.wonCount} won / completed
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Expected Pipeline
            </span>
            <span className="rounded-lg bg-purple-500/15 p-2 text-purple-600 dark:text-purple-400">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {formatINR(summary.expectedPipeline)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Projected value (not actual income)
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Agreed Value
            </span>
            <span className="rounded-lg bg-sky-500/15 p-2 text-sky-600 dark:text-sky-400">
              <Briefcase className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {formatINR(summary.agreedTotal)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Pending: {formatINR(summary.pendingReceivable)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Actual Paid
            </span>
            <span className="rounded-lg bg-emerald-500/15 p-2 text-emerald-600 dark:text-emerald-400">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatINR(summary.actualPaidTotal)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Confirmed payments received</p>
        </div>
      </div>

      {/* Follow-up Reminders */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Follow-up Reminders
            </h2>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Overdue & due within 7 days
          </span>
        </div>

        {followUpReminders.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-subtle)]/60 px-3 py-2.5 text-xs text-[var(--text-muted)]">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            No overdue or upcoming follow-ups in the next 7 days.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {followUpReminders.map((c) => {
              const isOverdue = c.followUpDate < today;
              const isDueToday = c.followUpDate === today;
              return (
                <div
                  key={c.id}
                  className={`flex items-center justify-between rounded-xl border p-3 ${
                    isOverdue
                      ? 'border-red-500/40 bg-red-500/5'
                      : isDueToday
                      ? 'border-amber-500/40 bg-amber-500/5'
                      : 'border-[var(--border-color)] bg-[var(--bg-app)]'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {c.businessName}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span>
                        {isOverdue ? 'Overdue: ' : isDueToday ? 'Due today: ' : 'Due: '}
                        {formatDisplayDate(c.followUpDate, 'dd MMM')}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="shrink-0 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Update
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pipeline Status Filter Pills */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === 'all'
                ? 'bg-[#5146C7] text-white'
                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            All ({summary.total})
          </button>
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === st
                  ? 'bg-[#5146C7] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {STATUS_META[st].label} ({summary.counts[st]})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search business, contact, service..."
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] py-1.5 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#5146C7] focus:outline-none"
          />
        </div>
      </div>

      {/* Client Cards */}
      {filteredClients.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-12 text-center">
          <Briefcase className="h-10 w-10 text-[var(--text-muted)] opacity-60" />
          <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
            No clients match this filter
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Add a Lo-Velora prospect or adjust your status/search filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredClients.map((client) => {
            const meta = STATUS_META[client.status];
            return (
              <div
                key={client.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-base font-semibold text-[var(--text-primary)]">
                          {client.businessName}
                        </h3>
                        {client.website && (
                          <a
                            href={
                              client.website.startsWith('http')
                                ? client.website
                                : `https://${client.website}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--text-muted)] hover:text-[#5146C7]"
                            aria-label="Open website"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {client.contactPerson || 'No contact name'} · {client.contactMethod}
                        {client.serviceRequired ? ` · ${client.serviceRequired}` : ''}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(client)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        aria-label="Edit client"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(client)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-600"
                        aria-label="Delete client"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Values Grid */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-subtle)]/70 p-2.5 text-xs">
                    <div>
                      <span className="block text-[11px] text-[var(--text-muted)]">Expected</span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {formatINR(client.expectedValue)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[var(--text-muted)]">Agreed</span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {formatINR(client.agreedValue)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[var(--text-muted)]">Actual Paid</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatINR(client.actualPaid)}
                      </span>
                    </div>
                  </div>

                  {client.notes && (
                    <p className="mt-3 line-clamp-2 text-xs text-[var(--text-muted)]">
                      {client.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-3">
                  <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                    {client.outreachDate && (
                      <span>Outreach: {formatDisplayDate(client.outreachDate, 'dd MMM')}</span>
                    )}
                    {client.followUpDate && (
                      <span>Follow-up: {formatDisplayDate(client.followUpDate, 'dd MMM')}</span>
                    )}
                  </div>

                  <select
                    value={client.status}
                    onChange={(e) =>
                      handleQuickStatusChange(client, e.target.value as ClientStatus)
                    }
                    className={`rounded-full px-2.5 py-1 text-xs font-medium focus:outline-none ${meta.badgeClass}`}
                    aria-label={`Status for ${client.businessName}`}
                  >
                    {ALL_STATUSES.map((st) => (
                      <option
                        key={st}
                        value={st}
                        className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                      >
                        {STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Client' : 'Add Client'}
        subtitle="Track Lo-Velora outreach, deal values (INR), and follow-ups."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Business Name *
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Studio Aura"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Contact Person
              </label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Name / role"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Contact Method
              </label>
              <select
                value={contactMethod}
                onChange={(e) => setContactMethod(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              >
                {CONTACT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ClientStatus)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Service Required
              </label>
              <input
                type="text"
                value={serviceRequired}
                onChange={(e) => setServiceRequired(e.target.value)}
                placeholder="e.g. Website Redesign, Full-Stack App"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Website
              </label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Outreach Date
              </label>
              <input
                type="date"
                value={outreachDate}
                onChange={(e) => setOutreachDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Follow-up Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Expected Value (INR)
              </label>
              <input
                type="number"
                min={0}
                value={expectedValue}
                onChange={(e) => setExpectedValue(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Agreed Value (INR)
              </label>
              <input
                type="number"
                min={0}
                value={agreedValue}
                onChange={(e) => setAgreedValue(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Actual Paid (INR)
              </label>
              <input
                type="number"
                min={0}
                value={actualPaid}
                onChange={(e) => setActualPaid(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Discussion details, scope, next steps..."
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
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
              {editing ? 'Save Changes' : 'Add Client'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Client"
        message={`Are you sure you want to remove "${deleteTarget?.businessName ?? 'this client'}" from the pipeline?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
