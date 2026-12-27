import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Save, ShieldAlert, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import {
  exportBackup,
  resetApplicationData,
  restoreBackup,
  validateBackupJson,
  type BackupValidationResult,
} from '../services/backupService';
import type { ThemePreference, TimeFormat } from '../types';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [appName, setAppName] = useState(settings.appName);
  const [annualTheme, setAnnualTheme] = useState(settings.annualTheme);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [timeFormat, setTimeFormat] = useState<TimeFormat>(settings.timeFormat);
  const [theme, setTheme] = useState<ThemePreference>(settings.theme);

  const [officeStart, setOfficeStart] = useState(settings.officeStart);
  const [officeEnd, setOfficeEnd] = useState(settings.officeEnd);
  const [sleepTargetHours, setSleepTargetHours] = useState(settings.sleepTargetHours);
  const [wakeUpTime, setWakeUpTime] = useState(settings.wakeUpTime);
  const [bedtime, setBedtime] = useState(settings.bedtime);
  const [workingSaturdays, setWorkingSaturdays] = useState<number[]>(settings.workingSaturdays);
  const [fridayLeisureStart, setFridayLeisureStart] = useState(settings.fridayLeisureStart);
  const [fridayBedtime, setFridayBedtime] = useState(settings.fridayBedtime);
  const [activeGoalLimit, setActiveGoalLimit] = useState(settings.activeGoalLimit);

  const [savedBanner, setSavedBanner] = useState(false);

  // Backup/Restore state
  const [importPreview, setImportPreview] = useState<BackupValidationResult | null>(null);
  const [importError, setImportError] = useState('');
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [resetOpen, setResetOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const saveAllSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      appName: appName.trim() || 'Stream Maintainer',
      annualTheme: annualTheme.trim(),
      timezone: timezone.trim() || 'Asia/Kolkata',
      timeFormat,
      theme,
      officeStart,
      officeEnd,
      sleepTargetHours: Number(sleepTargetHours) || 7,
      wakeUpTime,
      bedtime,
      workingSaturdays: [...workingSaturdays].sort(),
      fridayLeisureStart,
      fridayBedtime,
      activeGoalLimit: Math.max(1, Number(activeGoalLimit) || 3),
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const toggleWorkingSaturday = (occ: number) => {
    setWorkingSaturdays((prev) =>
      prev.includes(occ) ? prev.filter((x) => x !== occ) : [...prev, occ]
    );
  };

  const handleExport = async () => {
    const payload = await exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stream-maintainer-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('JSON backup exported successfully.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const text = await file.text();
    const validation = validateBackupJson(text);
    if (!validation.valid) {
      setImportError(validation.error ?? 'Invalid backup file.');
      return;
    }
    setImportPreview(validation);
    e.target.value = '';
  };

  const confirmRestore = async () => {
    if (!importPreview?.payload) return;
    await restoreBackup(importPreview.payload, restoreMode);
    setImportPreview(null);
    setStatusMessage(`Backup restored (${restoreMode} mode).`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings & Backup</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Configure your 2027 schedule, Saturday rotation, theme, and local IndexedDB backups.
        </p>
      </div>

      {savedBanner && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300">
          Settings saved to IndexedDB.
        </div>
      )}
      {statusMessage && (
        <div className="rounded-xl border border-[#5146C7]/40 bg-[#5146C7]/10 px-4 py-2.5 text-sm font-medium text-[#5146C7] dark:text-[#8E82F0]">
          {statusMessage}
        </div>
      )}

      <form onSubmit={saveAllSettings} className="space-y-6">
        {/* General & Theme */}
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold">General & Appearance</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Application Name</label>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Annual Theme</label>
              <input
                type="text"
                value={annualTheme}
                onChange={(e) => setAnnualTheme(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Timezone</label>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Time Format</label>
                <select
                  value={timeFormat}
                  onChange={(e) => setTimeFormat(e.target.value as TimeFormat)}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
                >
                  <option value="12h">12-hour (AM/PM)</option>
                  <option value="24h">24-hour</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Theme</label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as ThemePreference)}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Office, Sleep & Saturday Rotation */}
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold">Schedule, Sleep & Saturday Rotation</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Office Start</label>
              <input
                type="time"
                value={officeStart}
                onChange={(e) => setOfficeStart(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Office End</label>
              <input
                type="time"
                value={officeEnd}
                onChange={(e) => setOfficeEnd(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Active Goal Limit</label>
              <input
                type="number"
                min={1}
                max={10}
                value={activeGoalLimit}
                onChange={(e) => setActiveGoalLimit(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Sleep Target (hours)</label>
              <input
                type="number"
                min={4}
                max={12}
                step="0.5"
                value={sleepTargetHours}
                onChange={(e) => setSleepTargetHours(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Preferred Wake-up</label>
              <input
                type="time"
                value={wakeUpTime}
                onChange={(e) => setWakeUpTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Preferred Bedtime</label>
              <input
                type="time"
                value={bedtime}
                onChange={(e) => setBedtime(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Fun Friday Leisure Start</label>
              <input
                type="time"
                value={fridayLeisureStart}
                onChange={(e) => setFridayLeisureStart(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Fun Friday Bedtime</label>
              <input
                type="time"
                value={fridayBedtime}
                onChange={(e) => setFridayBedtime(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium">
              Working Saturdays of Each Month (unchecked = Leave Saturday)
            </label>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((occ) => {
                const active = workingSaturdays.includes(occ);
                return (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => toggleWorkingSaturday(occ)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                      active
                        ? 'bg-amber-500 text-white'
                        : 'border border-[var(--border-color)] text-[var(--text-muted)]'
                    }`}
                  >
                    {occ}
                    {occ === 1 ? 'st' : occ === 2 ? 'nd' : occ === 3 ? 'rd' : 'th'} Sat
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-5 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              <Save className="h-4 w-4" />
              Save Settings
            </button>
          </div>
        </section>
      </form>

      {/* Backup & Restore */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm space-y-4">
        <h2 className="text-base font-semibold">Backup, Restore & Local Data</h2>
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Your data is stored locally in your browser’s IndexedDB (no cloud sync). Clearing browser site
          data will erase local records, so export a JSON backup regularly.
          {settings.lastBackupDate && (
            <>
              {' '}
              Last backup: <strong>{settings.lastBackupDate.slice(0, 10)}</strong>.
            </>
          )}
        </p>

        {importError && (
          <div className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-600">{importError}</div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
          >
            <Download className="h-4 w-4" />
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-medium hover:bg-[var(--bg-subtle)]"
          >
            <Upload className="h-4 w-4" />
            Import JSON Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to Default Seed
          </button>
        </div>
      </section>

      {/* Import Preview Modal */}
      <Modal
        open={Boolean(importPreview)}
        onClose={() => setImportPreview(null)}
        title="Preview & Confirm Backup Import"
      >
        {importPreview?.payload && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3 space-y-1">
              <div>
                Schema Version: <strong>v{importPreview.payload.schemaVersion}</strong>
              </div>
              <div>
                Exported At: <strong>{importPreview.payload.exportedAt}</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {Object.entries(importPreview.summary ?? {}).map(([table, count]) => (
                <div
                  key={table}
                  className="flex justify-between rounded-lg border border-[var(--border-color)] px-2.5 py-1.5"
                >
                  <span>{table}</span>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="font-semibold">Restore Mode</div>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                />
                <span>
                  <strong>Merge</strong> — Keep existing records and upsert matching IDs from backup.
                </span>
              </label>
              <label className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'replace'}
                  onChange={() => setRestoreMode('replace')}
                />
                <span>
                  <strong>Replace</strong> — Clear all current data and replace with backup.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmRestore()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146C7] px-4 py-2 text-sm font-medium text-white"
              >
                <ShieldAlert className="h-4 w-4" />
                Confirm Restore
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={async () => {
          await resetApplicationData();
          setStatusMessage('Application reset to initial 2027 seed data.');
        }}
        title="Reset Application Data"
        message="This will permanently delete all your tasks, daily plans, habit logs, and custom edits, and restore the initial 2027 seed data. Export a JSON backup first if you want to keep your data."
        confirmLabel="Reset Everything"
      />
    </div>
  );
};
