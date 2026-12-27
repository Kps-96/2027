import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  HeartPulse,
  Info,
  Moon,
  Pencil,
  Plus,
  Smile,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { db } from '../database/db';
import { useApp } from '../context/AppContext';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { formatDisplayDate, generateId } from '../utils/dateUtils';
import type { HealthAppointment, HealthLog } from '../types';

const SCALE_OPTIONS = [1, 2, 3, 4, 5];

function averageNullable(values: Array<number | null | undefined>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length === 0) return null;
  const sum = valid.reduce((acc, v) => acc + v, 0);
  return Math.round((sum / valid.length) * 10) / 10;
}

export const HealthPage: React.FC = () => {
  const { todayStr, activePlanningDate } = useApp();

  const healthLogs = useLiveQuery(() => db.healthLogs.toArray(), []) ?? [];
  const appointments = useLiveQuery(() => db.healthAppointments.toArray(), []) ?? [];

  const [activeTab, setActiveTab] = useState<'logs' | 'appointments'>('logs');
  const [searchQuery, setSearchQuery] = useState('');

  // HealthLog modal state
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<HealthLog | null>(null);
  const [deleteLogTarget, setDeleteLogTarget] = useState<HealthLog | null>(null);

  const [logDate, setLogDate] = useState(activePlanningDate);
  const [sleepHours, setSleepHours] = useState<string>('');
  const [bedtime, setBedtime] = useState('');
  const [wakeUpTime, setWakeUpTime] = useState('');
  const [exerciseMinutes, setExerciseMinutes] = useState<string>('');
  const [exerciseType, setExerciseType] = useState('');
  const [walkingMinutes, setWalkingMinutes] = useState<string>('');
  const [mood, setMood] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [neckDiscomfort, setNeckDiscomfort] = useState<number | null>(null);
  const [postureNotes, setPostureNotes] = useState('');
  const [hairFallNotes, setHairFallNotes] = useState('');
  const [stomachNotes, setStomachNotes] = useState('');
  const [generalNotes, setGeneralNotes] = useState('');

  // Appointment modal state
  const [apptModalOpen, setApptModalOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState<HealthAppointment | null>(null);
  const [deleteApptTarget, setDeleteApptTarget] = useState<HealthAppointment | null>(null);

  const [apptDate, setApptDate] = useState(activePlanningDate);
  const [doctorOrClinic, setDoctorOrClinic] = useState('');
  const [concern, setConcern] = useState('');
  const [apptNotes, setApptNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [apptCompleted, setApptCompleted] = useState(false);

  const sortedLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...healthLogs]
      .filter((log) => {
        if (!q) return true;
        return (
          log.date.includes(q) ||
          log.exerciseType.toLowerCase().includes(q) ||
          log.postureNotes.toLowerCase().includes(q) ||
          log.hairFallNotes.toLowerCase().includes(q) ||
          log.stomachNotes.toLowerCase().includes(q) ||
          log.generalNotes.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [healthLogs, searchQuery]);

  const sortedAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...appointments]
      .filter((a) => {
        if (!q) return true;
        return (
          a.doctorOrClinic.toLowerCase().includes(q) ||
          a.concern.toLowerCase().includes(q) ||
          a.notes.toLowerCase().includes(q) ||
          a.date.includes(q)
        );
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return b.date.localeCompare(a.date);
      });
  }, [appointments, searchQuery]);

  const summary = useMemo(() => {
    const avgSleep = averageNullable(healthLogs.map((l) => l.sleepHours));
    const avgMood = averageNullable(healthLogs.map((l) => l.mood));
    const avgEnergy = averageNullable(healthLogs.map((l) => l.energy));
    const avgNeck = averageNullable(healthLogs.map((l) => l.neckDiscomfort));
    const avgExercise = averageNullable(healthLogs.map((l) => l.exerciseMinutes));
    const pendingFollowUps = appointments.filter(
      (a) => !a.completed || (a.followUpDate && a.followUpDate >= todayStr)
    ).length;
    return { avgSleep, avgMood, avgEnergy, avgNeck, avgExercise, pendingFollowUps };
  }, [healthLogs, appointments, todayStr]);

  const openCreateLog = () => {
    setEditingLog(null);
    setLogDate(activePlanningDate);
    setSleepHours('');
    setBedtime('');
    setWakeUpTime('');
    setExerciseMinutes('');
    setExerciseType('');
    setWalkingMinutes('');
    setMood(null);
    setEnergy(null);
    setNeckDiscomfort(null);
    setPostureNotes('');
    setHairFallNotes('');
    setStomachNotes('');
    setGeneralNotes('');
    setLogModalOpen(true);
  };

  const openEditLog = (log: HealthLog) => {
    setEditingLog(log);
    setLogDate(log.date);
    setSleepHours(log.sleepHours !== null ? String(log.sleepHours) : '');
    setBedtime(log.bedtime);
    setWakeUpTime(log.wakeUpTime);
    setExerciseMinutes(log.exerciseMinutes !== null ? String(log.exerciseMinutes) : '');
    setExerciseType(log.exerciseType);
    setWalkingMinutes(log.walkingMinutes !== null ? String(log.walkingMinutes) : '');
    setMood(log.mood);
    setEnergy(log.energy);
    setNeckDiscomfort(log.neckDiscomfort);
    setPostureNotes(log.postureNotes);
    setHairFallNotes(log.hairFallNotes);
    setStomachNotes(log.stomachNotes);
    setGeneralNotes(log.generalNotes);
    setLogModalOpen(true);
  };

  const saveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logDate) return;

    const payload: Omit<HealthLog, 'id'> = {
      date: logDate,
      sleepHours: sleepHours.trim() === '' ? null : Number(sleepHours),
      bedtime: bedtime.trim(),
      wakeUpTime: wakeUpTime.trim(),
      exerciseMinutes: exerciseMinutes.trim() === '' ? null : Number(exerciseMinutes),
      exerciseType: exerciseType.trim(),
      walkingMinutes: walkingMinutes.trim() === '' ? null : Number(walkingMinutes),
      mood,
      energy,
      neckDiscomfort,
      postureNotes: postureNotes.trim(),
      hairFallNotes: hairFallNotes.trim(),
      stomachNotes: stomachNotes.trim(),
      generalNotes: generalNotes.trim(),
    };

    if (editingLog) {
      await db.healthLogs.update(editingLog.id, payload);
    } else {
      await db.healthLogs.add({
        id: generateId('hlog'),
        ...payload,
      });
    }
    setLogModalOpen(false);
  };

  const openCreateAppt = () => {
    setEditingAppt(null);
    setApptDate(activePlanningDate);
    setDoctorOrClinic('');
    setConcern('');
    setApptNotes('');
    setFollowUpDate('');
    setApptCompleted(false);
    setApptModalOpen(true);
  };

  const openEditAppt = (appt: HealthAppointment) => {
    setEditingAppt(appt);
    setApptDate(appt.date);
    setDoctorOrClinic(appt.doctorOrClinic);
    setConcern(appt.concern);
    setApptNotes(appt.notes);
    setFollowUpDate(appt.followUpDate ?? '');
    setApptCompleted(appt.completed);
    setApptModalOpen(true);
  };

  const saveAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorOrClinic.trim() || !apptDate) return;

    const payload: Omit<HealthAppointment, 'id'> = {
      date: apptDate,
      doctorOrClinic: doctorOrClinic.trim(),
      concern: concern.trim(),
      notes: apptNotes.trim(),
      followUpDate: followUpDate.trim() || undefined,
      completed: apptCompleted,
    };

    if (editingAppt) {
      await db.healthAppointments.update(editingAppt.id, payload);
    } else {
      await db.healthAppointments.add({
        id: generateId('happt'),
        ...payload,
      });
    }
    setApptModalOpen(false);
  };

  const toggleApptCompleted = async (appt: HealthAppointment) => {
    await db.healthAppointments.update(appt.id, { completed: !appt.completed });
  };

  const renderScaleSelector = (
    label: string,
    value: number | null,
    onChange: (val: number | null) => void,
    lowLabel: string,
    highLabel: string
  ) => (
    <div>
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-[var(--text-primary)]">{label}</label>
        {value !== null && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Clear
          </button>
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-1.5">
        {SCALE_OPTIONS.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onChange(value === num ? null : num)}
            className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
              value === num
                ? 'border-[#5146C7] bg-[#5146C7] text-white'
                : 'border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[#5146C7]/50'
            }`}
          >
            {num}
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-[var(--text-muted)]">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Wellness Tracker</h1>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Track daily sleep, movement, comfort observations, and doctor consultations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openCreateAppt}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Stethoscope className="h-4 w-4 text-[#5146C7]" />
            Add Consultation
          </button>
          <button
            type="button"
            onClick={openCreateLog}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
          >
            <Plus className="h-4 w-4" />
            Log Wellness
          </button>
        </div>
      </div>

      {/* Supportive Actions Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#5146C7]/25 bg-[#5146C7]/5 px-4 py-3 text-sm text-[var(--text-primary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5146C7]" />
        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
          <span className="font-semibold text-[var(--text-primary)]">
            Supportive Actions & Personal Awareness Only:
          </span>{' '}
          This module logs daily routines, comfort observations, and consultation reminders. It
          does not provide medical diagnoses or clinical advice—always consult a qualified
          healthcare professional for medical concerns.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <Moon className="h-3.5 w-3.5 text-[#5146C7]" />
            Avg Sleep
          </div>
          <p className="mt-1.5 text-xl font-bold text-[var(--text-primary)]">
            {summary.avgSleep !== null ? `${summary.avgSleep} hrs` : '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <Activity className="h-3.5 w-3.5 text-emerald-500" />
            Avg Exercise
          </div>
          <p className="mt-1.5 text-xl font-bold text-[var(--text-primary)]">
            {summary.avgExercise !== null ? `${summary.avgExercise} min` : '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <Smile className="h-3.5 w-3.5 text-amber-500" />
            Mood / Energy
          </div>
          <p className="mt-1.5 text-xl font-bold text-[var(--text-primary)]">
            {summary.avgMood !== null ? summary.avgMood : '—'} /{' '}
            {summary.avgEnergy !== null ? summary.avgEnergy : '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <HeartPulse className="h-3.5 w-3.5 text-rose-500" />
            Avg Neck Discomfort
          </div>
          <p className="mt-1.5 text-xl font-bold text-[var(--text-primary)]">
            {summary.avgNeck !== null ? `${summary.avgNeck} / 5` : '—'}
          </p>
        </div>
        <div className="col-span-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 lg:col-span-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <CalendarClock className="h-3.5 w-3.5 text-[#5146C7]" />
            Open Consultations
          </div>
          <p className="mt-1.5 text-xl font-bold text-[var(--text-primary)]">
            {summary.pendingFollowUps}
          </p>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              activeTab === 'logs'
                ? 'bg-[#5146C7] text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Daily Wellness Logs ({healthLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('appointments')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              activeTab === 'appointments'
                ? 'bg-[#5146C7] text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Consultations & Follow-ups ({appointments.length})
          </button>
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search notes, observations, clinics..."
          className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#5146C7] focus:outline-none sm:w-72"
        />
      </div>

      {/* Content */}
      {activeTab === 'logs' ? (
        sortedLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] p-10 text-center">
            <HeartPulse className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
            <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
              No wellness logs yet
            </h3>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Log your sleep, exercise, posture, and daily observations to spot patterns over time.
            </p>
            <button
              type="button"
              onClick={openCreateLog}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              <Plus className="h-4 w-4" />
              Log First Entry
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {formatDisplayDate(log.date)}
                    </h3>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs text-[var(--text-muted)]">
                      {log.sleepHours !== null && (
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5">
                          Sleep: <strong className="text-[var(--text-primary)]">{log.sleepHours}h</strong>
                          {log.bedtime && log.wakeUpTime ? ` (${log.bedtime}–${log.wakeUpTime})` : ''}
                        </span>
                      )}
                      {log.exerciseMinutes !== null && (
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5">
                          Exercise:{' '}
                          <strong className="text-[var(--text-primary)]">{log.exerciseMinutes}m</strong>
                          {log.exerciseType ? ` · ${log.exerciseType}` : ''}
                        </span>
                      )}
                      {log.walkingMinutes !== null && (
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5">
                          Walking:{' '}
                          <strong className="text-[var(--text-primary)]">{log.walkingMinutes}m</strong>
                        </span>
                      )}
                      {log.mood !== null && (
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5">
                          Mood: <strong className="text-[var(--text-primary)]">{log.mood}/5</strong>
                        </span>
                      )}
                      {log.energy !== null && (
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5">
                          Energy: <strong className="text-[var(--text-primary)]">{log.energy}/5</strong>
                        </span>
                      )}
                      {log.neckDiscomfort !== null && (
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5">
                          Neck Discomfort:{' '}
                          <strong className="text-[var(--text-primary)]">{log.neckDiscomfort}/5</strong>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditLog(log)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      aria-label="Edit wellness log"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteLogTarget(log)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500"
                      aria-label="Delete wellness log"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {(log.postureNotes || log.hairFallNotes || log.stomachNotes || log.generalNotes) && (
                  <div className="mt-3 grid gap-2 border-t border-[var(--border-color)] pt-3 text-xs sm:grid-cols-2">
                    {log.postureNotes && (
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">Posture: </span>
                        <span className="text-[var(--text-muted)]">{log.postureNotes}</span>
                      </div>
                    )}
                    {log.hairFallNotes && (
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">Hair Fall: </span>
                        <span className="text-[var(--text-muted)]">{log.hairFallNotes}</span>
                      </div>
                    )}
                    {log.stomachNotes && (
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">Stomach: </span>
                        <span className="text-[var(--text-muted)]">{log.stomachNotes}</span>
                      </div>
                    )}
                    {log.generalNotes && (
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">Notes: </span>
                        <span className="text-[var(--text-muted)]">{log.generalNotes}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : sortedAppointments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] p-10 text-center">
          <Stethoscope className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
            No consultations recorded
          </h3>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Keep track of doctor visits, questions to ask, and follow-up dates.
          </p>
          <button
            type="button"
            onClick={openCreateAppt}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
          >
            <Plus className="h-4 w-4" />
            Add Consultation
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedAppointments.map((appt) => {
            const hasUpcomingFollowUp = Boolean(appt.followUpDate && appt.followUpDate >= todayStr);
            const hasOverdueFollowUp = Boolean(
              !appt.completed && appt.followUpDate && appt.followUpDate < todayStr
            );

            return (
              <div
                key={appt.id}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleApptCompleted(appt)}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        appt.completed
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-[var(--border-color)] hover:border-[#5146C7]'
                      }`}
                      aria-label={appt.completed ? 'Mark as pending' : 'Mark as completed'}
                    >
                      {appt.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`text-base font-semibold ${
                            appt.completed
                              ? 'text-[var(--text-muted)] line-through'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {appt.doctorOrClinic}
                        </h3>
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs text-[var(--text-muted)]">
                          {formatDisplayDate(appt.date)}
                        </span>
                        {appt.followUpDate && (
                          <span
                            className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                              hasOverdueFollowUp
                                ? 'bg-rose-500/15 text-rose-500'
                                : hasUpcomingFollowUp
                                ? 'bg-[#5146C7]/15 text-[#5146C7]'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                            }`}
                          >
                            Follow-up: {formatDisplayDate(appt.followUpDate)}
                          </span>
                        )}
                      </div>
                      {appt.concern && (
                        <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                          Concern: {appt.concern}
                        </p>
                      )}
                      {appt.notes && (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                          {appt.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditAppt(appt)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      aria-label="Edit consultation"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteApptTarget(appt)}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500"
                      aria-label="Delete consultation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Wellness Log Modal */}
      <Modal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        title={editingLog ? 'Edit Wellness Log' : 'New Wellness Log'}
        subtitle="Supportive daily observations (non-diagnostic)"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={saveLog} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">Date</label>
              <input
                type="date"
                required
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Sleep Hours
              </label>
              <input
                type="number"
                step="0.25"
                min="0"
                max="24"
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                placeholder="e.g. 7.5"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-medium text-[var(--text-primary)]">Bedtime</label>
                <input
                  type="time"
                  value={bedtime}
                  onChange={(e) => setBedtime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--text-primary)]">Wake Up</label>
                <input
                  type="time"
                  value={wakeUpTime}
                  onChange={(e) => setWakeUpTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Exercise (min)
              </label>
              <input
                type="number"
                min="0"
                value={exerciseMinutes}
                onChange={(e) => setExerciseMinutes(e.target.value)}
                placeholder="e.g. 30"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Exercise Type
              </label>
              <input
                type="text"
                value={exerciseType}
                onChange={(e) => setExerciseType(e.target.value)}
                placeholder="Mobility, strength, yoga..."
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Walking (min)
              </label>
              <input
                type="number"
                min="0"
                value={walkingMinutes}
                onChange={(e) => setWalkingMinutes(e.target.value)}
                placeholder="e.g. 20"
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {renderScaleSelector('Mood (1–5)', mood, setMood, 'Low', 'Great')}
            {renderScaleSelector('Energy (1–5)', energy, setEnergy, 'Drained', 'High')}
            {renderScaleSelector(
              'Neck Discomfort (1–5)',
              neckDiscomfort,
              setNeckDiscomfort,
              'Minimal',
              'High'
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Posture Observations
              </label>
              <textarea
                rows={2}
                value={postureNotes}
                onChange={(e) => setPostureNotes(e.target.value)}
                placeholder="Desk ergonomics, breaks taken, stretches..."
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Hair Fall Observations
              </label>
              <textarea
                rows={2}
                value={hairFallNotes}
                onChange={(e) => setHairFallNotes(e.target.value)}
                placeholder="Routine, oiling/wash, noticeable changes..."
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Stomach Observations
              </label>
              <textarea
                rows={2}
                value={stomachNotes}
                onChange={(e) => setStomachNotes(e.target.value)}
                placeholder="Meal timing, hydration, comfort notes..."
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                General Notes
              </label>
              <textarea
                rows={2}
                value={generalNotes}
                onChange={(e) => setGeneralNotes(e.target.value)}
                placeholder="Any supportive actions taken today..."
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setLogModalOpen(false)}
              className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              {editingLog ? 'Save Changes' : 'Save Log'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Appointment Modal */}
      <Modal
        open={apptModalOpen}
        onClose={() => setApptModalOpen(false)}
        title={editingAppt ? 'Edit Consultation' : 'New Consultation'}
        subtitle="Track doctor visits and follow-up reminders"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={saveAppt} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Consultation Date
              </label>
              <input
                type="date"
                required
                value={apptDate}
                onChange={(e) => setApptDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--text-primary)]">
                Follow-up Date (optional)
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-primary)]">
              Doctor or Clinic
            </label>
            <input
              type="text"
              required
              value={doctorOrClinic}
              onChange={(e) => setDoctorOrClinic(e.target.value)}
              placeholder="e.g. Dr. Sharma / City Clinic"
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-primary)]">
              Concern / Purpose
            </label>
            <input
              type="text"
              value={concern}
              onChange={(e) => setConcern(e.target.value)}
              placeholder="e.g. Neck posture check, routine blood work"
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[var(--text-primary)]">
              Notes & Action Items
            </label>
            <textarea
              rows={3}
              value={apptNotes}
              onChange={(e) => setApptNotes(e.target.value)}
              placeholder="Questions to ask, doctor recommendations, next steps..."
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={apptCompleted}
              onChange={(e) => setApptCompleted(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--border-color)] accent-[#5146C7]"
            />
            Consultation completed
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setApptModalOpen(false)}
              className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5146C7] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338B5]"
            >
              {editingAppt ? 'Save Changes' : 'Save Consultation'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteLogTarget)}
        onClose={() => setDeleteLogTarget(null)}
        onConfirm={() => {
          if (deleteLogTarget) void db.healthLogs.delete(deleteLogTarget.id);
        }}
        title="Delete Wellness Log"
        message={
          deleteLogTarget
            ? `Delete wellness log for ${formatDisplayDate(deleteLogTarget.date)}?`
            : ''
        }
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={Boolean(deleteApptTarget)}
        onClose={() => setDeleteApptTarget(null)}
        onConfirm={() => {
          if (deleteApptTarget) void db.healthAppointments.delete(deleteApptTarget.id);
        }}
        title="Delete Consultation"
        message={
          deleteApptTarget
            ? `Delete consultation with ${deleteApptTarget.doctorOrClinic}?`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
};
