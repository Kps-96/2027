import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock, Lock, Plus } from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import {
  classifyDate,
  getClassificationMeta,
  getTemplateKeyForClassification,
} from '../services/scheduleService';
import { formatDisplayDate, formatTimeDisplay, generateId } from '../utils/dateUtils';

/**
 * Day Schedule — today's hour-by-hour routine on its own page.
 * Blocks are loaded from the day-type routine template here and can
 * be marked done; full editing (add/change blocks) happens in the
 * Daily Planner, which this page links to.
 */
export const SchedulePage: React.FC = () => {
  const { settings, activePlanningDate } = useApp();

  const overrides = useLiveQuery(() => db.calendarOverrides.toArray(), []) ?? [];
  const blocks = useLiveQuery(
    () => db.timeBlocks.where('date').equals(activePlanningDate).toArray(),
    [activePlanningDate]
  ) ?? [];

  const overridesMap = useMemo(() => new Map(overrides.map((o) => [o.date, o])), [overrides]);
  const classification = classifyDate(activePlanningDate, overridesMap, settings);
  const classMeta = getClassificationMeta(classification);
  const sortedBlocks = [...blocks].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const doneCount = sortedBlocks.filter((b) => b.completed).length;

  const applyDayTemplate = async () => {
    const key = getTemplateKeyForClassification(classification);
    const tpl = await db.scheduleTemplates.get(key);
    if (!tpl) return;
    await db.timeBlocks.bulkAdd(
      tpl.blocks.map((b) => ({
        id: generateId('tb'),
        date: activePlanningDate,
        title: b.title,
        category: b.category,
        startTime: b.startTime,
        endTime: b.endTime,
        isOptional: b.isOptional,
        isProtected: b.isProtected,
        completed: false,
      }))
    );
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Clock className="h-6 w-6 text-[#5146C7] dark:text-[#8E82F0]" aria-hidden="true" />
            Day Schedule
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Your hour-by-hour routine for {formatDisplayDate(activePlanningDate, 'EEEE, dd MMM yyyy')}.
          </p>
        </div>
        <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${classMeta.badgeClass}`}>
          {classMeta.label}
        </span>
      </div>

      {sortedBlocks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] p-6 text-center shadow-sm">
          <p className="text-sm text-[var(--text-muted)]">
            No routine is loaded for this day yet. Load the standard {classMeta.shortLabel.toLowerCase()}{' '}
            routine, or build your own hour by hour in the Daily Planner.
          </p>
          <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void applyDayTemplate()}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#5146C7] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4338B5] sm:min-h-0"
            >
              <Plus className="h-4 w-4" />
              Load {classMeta.shortLabel} Routine
            </button>
            <Link
              to={`/planner/${activePlanningDate}`}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--bg-subtle)] sm:min-h-0"
            >
              Open Daily Planner
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between px-0.5 text-sm">
            <span className="font-medium text-[var(--text-muted)]">
              {doneCount} of {sortedBlocks.length} blocks done
            </span>
            <Link
              to={`/planner/${activePlanningDate}`}
              className="inline-flex min-h-[44px] items-center gap-1 font-medium text-[#5146C7] hover:underline dark:text-[#8E82F0] sm:min-h-0"
            >
              Edit in Daily Planner <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {sortedBlocks.map((b) => (
              <div
                key={b.id}
                className={`flex items-center gap-3 rounded-2xl border bg-[var(--bg-surface)] p-3.5 shadow-sm transition-opacity sm:p-4 ${
                  b.completed
                    ? 'border-emerald-500/40 opacity-75'
                    : b.isProtected
                      ? 'border-[#5146C7]/30'
                      : 'border-[var(--border-color)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void db.timeBlocks.update(b.id, { completed: !b.completed })}
                  aria-pressed={b.completed}
                  aria-label={`${b.completed ? 'Mark not done' : 'Mark done'}: ${b.title}`}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    b.completed
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-[var(--border-color)] text-transparent hover:border-emerald-500'
                  }`}
                >
                  <Check className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className={`truncate text-[15px] font-semibold sm:text-sm ${b.completed ? 'line-through' : ''}`}>
                    {b.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                    <span className="font-medium">
                      {formatTimeDisplay(b.startTime, settings.timeFormat)} –{' '}
                      {formatTimeDisplay(b.endTime, settings.timeFormat)}
                    </span>
                    <span className="capitalize">{b.category}</span>
                    {b.isProtected && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#5146C7]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#5146C7] dark:text-[#8E82F0]">
                        <Lock className="h-3 w-3" /> Protected
                      </span>
                    )}
                    {b.isOptional && (
                      <span className="rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium">
                        Optional
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="px-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
            Tap the circle to mark a block done. To add, move or remove blocks, open the Daily Planner —
            schedule editing will move to this page in a future update.
          </p>
        </>
      )}
    </div>
  );
};
