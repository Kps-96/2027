import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Edit3,
  PiggyBank,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { db } from '../database/db';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import {
  formatDisplayDate,
  formatINR,
  generateId,
  getDefault2027Date,
} from '../utils/dateUtils';
import type { TransactionRecord, TransactionType } from '../types';

const TYPE_META: Record<
  TransactionType,
  { label: string; badgeClass: string; sign: string }
> = {
  income: {
    label: 'Income',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    sign: '+',
  },
  expense: {
    label: 'Expense',
    badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
    sign: '-',
  },
  savings_contribution: {
    label: 'Savings In',
    badgeClass: 'bg-[#5146C7]/15 text-[#5146C7] dark:text-[#8E82F0]',
    sign: '→',
  },
  savings_withdrawal: {
    label: 'Savings Out',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    sign: '←',
  },
};

const CATEGORY_SUGGESTIONS: Record<TransactionType, string[]> = {
  income: ['Salary', 'Freelance (Lo-Velora)', 'Bonus', 'Interest / Dividend', 'Other Income'],
  expense: [
    'Rent & Housing',
    'Groceries',
    'Utilities & Internet',
    'Transport',
    'Health & Medical',
    'Learning & Books',
    'Tech & Gear',
    'Leisure & Dining',
    'Other Expense',
  ],
  savings_contribution: ['Emergency Fund', 'Bucket List Savings', 'Mutual Fund / SIP', 'FD / RD'],
  savings_withdrawal: ['Emergency Withdrawal', 'Bucket List Purchase', 'Investment Rebalance'],
};

const PAYMENT_METHODS = ['UPI', 'Bank Transfer', 'Credit Card', 'Debit Card', 'Cash'];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const FinancePage: React.FC = () => {
  const transactions =
    useLiveQuery(() => db.transactionRecords.orderBy('date').reverse().toArray(), []) ?? [];
  const buyingItems =
    useLiveQuery(() => db.bucketItems.where('category').equals('buying').toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);

  const defaultDate = getDefault2027Date(settings?.timezone);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => defaultDate.slice(0, 7));
  const [showAllMonths, setShowAllMonths] = useState(false);
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal & delete state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TransactionRecord | null>(null);

  // Form fields
  const [date, setDate] = useState(defaultDate);
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [linkedPurchaseId, setLinkedPurchaseId] = useState('');
  const [notes, setNotes] = useState('');

  const buyingItemMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of buyingItems) {
      map.set(item.id, item.title);
    }
    return map;
  }, [buyingItems]);

  // Period transactions (selected month or all)
  const periodTransactions = useMemo(() => {
    if (showAllMonths) return transactions;
    return transactions.filter((t) => t.date.startsWith(selectedMonth));
  }, [transactions, selectedMonth, showAllMonths]);

  // KPI calculations: NEVER double-count savings_contribution as expense
  const kpis = useMemo(() => {
    let income = 0;
    let expenses = 0;
    let periodSavingsIn = 0;
    let periodSavingsOut = 0;

    for (const t of periodTransactions) {
      if (t.type === 'income') income += t.amount;
      else if (t.type === 'expense') expenses += t.amount;
      else if (t.type === 'savings_contribution') periodSavingsIn += t.amount;
      else if (t.type === 'savings_withdrawal') periodSavingsOut += t.amount;
    }

    // Cumulative savings balance across all recorded transactions
    let totalSavingsBalance = 0;
    for (const t of transactions) {
      if (t.type === 'savings_contribution') totalSavingsBalance += t.amount;
      else if (t.type === 'savings_withdrawal') totalSavingsBalance -= t.amount;
    }

    return {
      income,
      expenses,
      netCashFlow: income - expenses,
      periodNetSavings: periodSavingsIn - periodSavingsOut,
      totalSavingsBalance,
    };
  }, [periodTransactions, transactions]);

  // Monthly chart data for the selected year (default 2027)
  const chartYear = selectedMonth.slice(0, 4) || '2027';
  const monthlyChartData = useMemo(() => {
    const buckets = MONTH_NAMES.map((label, idx) => {
      const ym = `${chartYear}-${String(idx + 1).padStart(2, '0')}`;
      return {
        month: label,
        ym,
        income: 0,
        expenses: 0,
        netCashFlow: 0,
        savingsNet: 0,
      };
    });

    const bucketMap = new Map(buckets.map((b) => [b.ym, b]));
    for (const t of transactions) {
      const ym = t.date.slice(0, 7);
      const b = bucketMap.get(ym);
      if (!b) continue;
      if (t.type === 'income') b.income += t.amount;
      else if (t.type === 'expense') b.expenses += t.amount;
      else if (t.type === 'savings_contribution') b.savingsNet += t.amount;
      else if (t.type === 'savings_withdrawal') b.savingsNet -= t.amount;
    }

    for (const b of buckets) {
      b.netCashFlow = b.income - b.expenses;
    }
    return buckets;
  }, [transactions, chartYear]);

  // Filtered list for ledger table
  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodTransactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (!q) return true;
      const linkedTitle = t.linkedPurchaseId ? buyingItemMap.get(t.linkedPurchaseId) ?? '' : '';
      return (
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.paymentMethod.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q) ||
        linkedTitle.toLowerCase().includes(q)
      );
    });
  }, [periodTransactions, typeFilter, searchQuery, buyingItemMap]);

  const openCreate = () => {
    setEditing(null);
    const initialDate =
      !showAllMonths && selectedMonth ? `${selectedMonth}-01` : defaultDate;
    setDate(defaultDate.startsWith(selectedMonth) ? defaultDate : initialDate);
    setType('expense');
    setCategory('');
    setAmount('');
    setDescription('');
    setPaymentMethod('UPI');
    setLinkedPurchaseId('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (tx: TransactionRecord) => {
    setEditing(tx);
    setDate(tx.date);
    setType(tx.type);
    setCategory(tx.category);
    setAmount(String(tx.amount));
    setDescription(tx.description);
    setPaymentMethod(tx.paymentMethod || 'UPI');
    setLinkedPurchaseId(tx.linkedPurchaseId ?? '');
    setNotes(tx.notes ?? '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!date || !category.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return;
    }

    const payload: Omit<TransactionRecord, 'id'> = {
      date,
      type,
      category: category.trim(),
      amount: numericAmount,
      description: description.trim(),
      paymentMethod: paymentMethod.trim() || 'UPI',
      linkedPurchaseId: linkedPurchaseId || undefined,
      notes: notes.trim(),
    };

    if (editing) {
      await db.transactionRecords.update(editing.id, payload);
    } else {
      await db.transactionRecords.add({
        id: generateId('tx'),
        ...payload,
      });
    }
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.transactionRecords.delete(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Personal Finance</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Track income, expenses, and savings transfers in INR without double-counting savings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5">
            <input
              type="month"
              value={selectedMonth}
              disabled={showAllMonths}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-sm font-medium text-[var(--text-primary)] focus:outline-none disabled:opacity-50"
              aria-label="Filter by month"
            />
            <button
              type="button"
              onClick={() => setShowAllMonths((v) => !v)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                showAllMonths
                  ? 'bg-[#5146C7] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              All
            </button>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#4338B5]"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {showAllMonths ? 'Total Income' : 'Monthly Income'}
            </span>
            <span className="rounded-lg bg-emerald-500/15 p-2 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {formatINR(kpis.income)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Recorded inflows</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {showAllMonths ? 'Total Expenses' : 'Monthly Expenses'}
            </span>
            <span className="rounded-lg bg-red-500/15 p-2 text-red-600 dark:text-red-400">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {formatINR(kpis.expenses)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Excludes savings transfers</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Net Cash Flow
            </span>
            <span className="rounded-lg bg-[#5146C7]/15 p-2 text-[#5146C7] dark:text-[#8E82F0]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              kpis.netCashFlow >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatINR(kpis.netCashFlow)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Income minus expenses</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Savings Balance
            </span>
            <span className="rounded-lg bg-amber-500/15 p-2 text-amber-600 dark:text-amber-400">
              <PiggyBank className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {formatINR(kpis.totalSavingsBalance)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {showAllMonths ? 'All-time net' : `This month: ${formatINR(kpis.periodNetSavings)}`}
          </p>
        </div>
      </div>

      {/* Monthly Trend Chart */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {chartYear} Monthly Cash Flow Trend
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Income vs. expenses (bars) and net cash flow (line) in INR
            </p>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={monthlyChartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                axisLine={{ stroke: 'var(--border-color)' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) =>
                  v >= 1000 || v <= -1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-color)',
                  borderRadius: '12px',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                }}
                formatter={(value, name) => [formatINR(Number(value) || 0), String(name)]}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Bar dataKey="expenses" name="Expenses" fill="#EF4444" radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Line
                type="monotone"
                dataKey="netCashFlow"
                name="Net Cash Flow"
                stroke="#5146C7"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#5146C7' }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filters & Transactions Ledger */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)]">
        <div className="flex flex-col gap-3 border-b border-[var(--border-color)] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'income', 'expense', 'savings_contribution', 'savings_withdrawal'] as const).map(
              (t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    typeFilter === t
                      ? 'bg-[#5146C7] text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t === 'all' ? 'All' : TYPE_META[t].label}
                </button>
              )
            )}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search category, note, item..."
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] py-1.5 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#5146C7] focus:outline-none"
            />
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <Wallet className="h-10 w-10 text-[var(--text-muted)] opacity-60" />
            <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
              No transactions found
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Add an income, expense, or savings transfer to start tracking.
            </p>
          </div>
        ) : (
          <div className="table-scroll">
            <p className="px-4 pt-3 text-xs font-medium text-[var(--text-muted)] sm:hidden">
              Swipe sideways to see amounts and actions →
            </p>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Category & Details</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {filteredTransactions.map((tx) => {
                  const meta = TYPE_META[tx.type];
                  const linkedTitle = tx.linkedPurchaseId
                    ? buyingItemMap.get(tx.linkedPurchaseId)
                    : undefined;
                  return (
                    <tr key={tx.id} className="hover:bg-[var(--bg-subtle)]/50">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--text-muted)]">
                        {formatDisplayDate(tx.date, 'dd MMM yyyy')}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[var(--text-primary)]">{tx.category}</div>
                        {tx.description && (
                          <div className="text-xs text-[var(--text-muted)]">{tx.description}</div>
                        )}
                        {linkedTitle && (
                          <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-[#5146C7]/10 px-2 py-0.5 text-[11px] font-medium text-[#5146C7] dark:text-[#8E82F0]">
                            <ShoppingBag className="h-3 w-3" />
                            {linkedTitle}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--text-muted)]">
                        {tx.paymentMethod || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-[var(--text-primary)]">
                        <span
                          className={
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : tx.type === 'expense'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-[var(--text-primary)]'
                          }
                        >
                          {meta.sign} {formatINR(tx.amount)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(tx)}
                            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                            aria-label="Edit transaction"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tx)}
                            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-600"
                            aria-label="Delete transaction"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Transaction' : 'New Transaction'}
        subtitle="All amounts are stored in INR."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TransactionType)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
                <option value="savings_contribution">Savings Contribution</option>
                <option value="savings_withdrawal">Savings Withdrawal</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Category
              </label>
              <input
                type="text"
                required
                list="tx-category-suggestions"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Salary, Groceries, Emergency Fund"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
              <datalist id="tx-category-suggestions">
                {CATEGORY_SUGGESTIONS[type].map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Amount (INR)
              </label>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Link to Buying Bucket Item (Optional)
            </label>
            <select
              value={linkedPurchaseId}
              onChange={(e) => setLinkedPurchaseId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#5146C7] focus:outline-none"
            >
              <option value="">None</option>
              {buyingItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                  {item.estimatedPrice ? ` (${formatINR(item.estimatedPrice)})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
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
              {editing ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deleteTarget?.category ?? 'this transaction'}" (${formatINR(
          deleteTarget?.amount ?? 0
        )})?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
