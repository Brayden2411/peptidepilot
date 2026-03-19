import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  ArrowLeft, Calendar, Trash2, Bell, BellOff, BellRing, Crown, Lock, AlertTriangle, RotateCcw, Search, Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useSubscription } from '../components/premium/useSubscription';
import { useAppSync } from '../components/core/useAppSync';
import { EventBus } from '../components/core/eventBus';
import { logDoseUnified } from '../components/core/logDoseUnified';
import { logBlendUnified } from '../components/blend/logBlendUnified';
import { formatBlendPeptides } from '../components/blend/blendUtils';
import {
  requestNotificationPermission, getNotificationPermission, registerServiceWorker,
  scheduleCycleNotifications, cancelCycleNotifications, cancelAllNotifications,
  restoreScheduledNotifications, cancelDoseNotification
} from '../components/schedule/useNotificationScheduler';

// New cycle components
import CycleSummaryCard from '../components/schedule/CycleSummaryCard.jsx';
import CycleBuilder from '../components/schedule/CycleBuilder.jsx';
import CycleHistory from '../components/schedule/CycleHistory.jsx';
import CycleProgressBar from '../components/calendar/CycleProgressBar.jsx';
import EditCycleDialog from '../components/schedule/EditCycleDialog.jsx';
// Calendar components
import CalendarMonthView from '../components/calendar/CalendarMonthView.jsx';
import DayDetailSheet from '../components/calendar/DayDetailSheet.jsx';

import { format, addMonths, subMonths, addDays, parseISO, addMinutes } from 'date-fns';

// ─── ICS Export Utility ───────────────────────────────────────────────────────
function toIcsDate(dateStr, timeStr) {
  // Returns local time as floating YYYYMMDDTHHMMSS (no Z, so calendar uses local tz)
  const [hh, mm] = (timeStr || '08:00').split(':');
  return `${dateStr.replace(/-/g, '')}T${hh}${mm}00`;
}

function buildIcsContent(cycles) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PeptideTrack//Cycle Export//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const freqMap = {
    daily: 'DAILY',
    weekly: 'WEEKLY',
    every_other_day: 'DAILY;INTERVAL=2',
    custom: null,
  };

  for (const cycle of cycles) {
    if (!cycle.start_date) continue;

    const isBlend = !!cycle.blend_id;
    const time = cycle.time || '08:00';
    const [hh, mm] = time.split(':').map(Number);
    const endHH = String(Math.floor((hh * 60 + mm + 30) / 60) % 24).padStart(2, '0');
    const endMM = String((hh * 60 + mm + 30) % 60).padStart(2, '0');

    const dtStart = toIcsDate(cycle.start_date, time);
    const dtEnd = toIcsDate(cycle.start_date, `${endHH}:${endMM}`);

    // Description
    let description = '';
    if (isBlend && cycle.blend_peptides?.length) {
      description = cycle.blend_peptides.join(' • ');
    } else if (cycle.notes) {
      description = cycle.notes;
    } else if (cycle.dosage && cycle.unit) {
      description = `${cycle.dosage} ${cycle.unit}`;
    }

    // RRULE
    const freq = freqMap[cycle.frequency];
    let rrulePart = '';
    if (freq) {
      const untilDate = cycle.end_date ? `${cycle.end_date.replace(/-/g, '')}T235959` : '';
      rrulePart = `RRULE:FREQ=${freq}${untilDate ? `;UNTIL=${untilDate}` : ''}`;
    } else if (cycle.frequency === 'custom' && cycle.custom_every_days) {
      const untilDate = cycle.end_date ? `${cycle.end_date.replace(/-/g, '')}T235959` : '';
      rrulePart = `RRULE:FREQ=DAILY;INTERVAL=${cycle.custom_every_days}${untilDate ? `;UNTIL=${untilDate}` : ''}`;
    }

    const uid = `cycle-${cycle.id || Date.now()}@peptidetrack`;
    const summary = cycle.cycle_name || cycle.peptide_name;

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`SUMMARY:${summary}`);
    if (description) lines.push(`DESCRIPTION:${description}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    if (rrulePart) lines.push(rrulePart);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function downloadIcs(cycles) {
  const content = buildIcsContent(cycles);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'peptide-cycles.ics';
  a.click();
  URL.revokeObjectURL(url);
}
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';

const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const fallbackPeptides = [
  "BPC-157", "TB-500", "Ipamorelin", "CJC-1295", "Sermorelin",
  "Tesamorelin", "GHK-Cu", "Epithalon", "DSIP", "Selank"
];

// Premium-gated blurred section wrapper
function PremiumGate({ isPremium, children }) {
  if (isPremium) return children;
  return (
    <div className="relative mb-6">
      <div className="pointer-events-none select-none blur-sm opacity-40">{children}</div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/80 rounded-xl">
        <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shadow-[0_0_12px_rgba(45,212,191,0.35)]">
          <Lock className="w-5 h-5 text-teal-400" />
        </div>
        <p className="text-slate-200 font-semibold text-sm">Premium Feature</p>
        <Link to={createPageUrl('Premium')}>
          <button className="bg-teal-500 text-slate-950 rounded-xl px-4 py-2.5 font-semibold text-sm shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors">
            Unlock with Pro
          </button>
        </Link>
      </div>
    </div>
  );
}

export default function Schedule() {
  const queryClient = useQueryClient();
  const { isPremium, isLoading: subLoading } = useSubscription();
  useAppSync();
  const [user, setUser] = useState(null);
  const [showDevReset, setShowDevReset] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);
  const [notifPermission, setNotifPermission] = useState(getNotificationPermission());
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);
  const [editingCycle, setEditingCycle] = useState(null);

  // Read prefill params from CycleSuggestionCard navigation
  const urlParams = new URLSearchParams(window.location.search);
  const prefillPeptide = urlParams.get('prefill_peptide') || '';
  const prefillDosage = urlParams.get('prefill_dosage') || '';
  const prefillUnit = urlParams.get('prefill_unit') || 'mcg';
  const prefillTime = urlParams.get('prefill_time') || '';
  const openBuilder = urlParams.get('open_builder') === '1';

  const [showCycleBuilder, setShowCycleBuilder] = useState(openBuilder);

  const { data: reminders } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.Reminder.list(),
    initialData: [],
    staleTime: 0,
    refetchOnMount: true,
    refetchInterval: 5000,
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 2000),
    initialData: [],
    staleTime: 0,
    refetchOnMount: true,
    refetchInterval: 5000,
  });

  const { data: cycles } = useQuery({
    queryKey: ['peptideCycles'],
    queryFn: () => base44.entities.PeptideCycle.list('-start_date', 100),
    initialData: [],
    staleTime: 0,
    refetchOnMount: true,
    refetchInterval: 5000,
  });

  // Single helper — emits an event so the bus invalidates all dependent queries
  const invalidateAll = (event = EventBus.events.CYCLE_UPDATED) => {
    EventBus.emit(event);
  };

  // ── DEVELOPER-ONLY: resetCycleScheduleData() ──
  // Deletes ALL cycles + ALL doses sequentially to avoid rate limits.
  const resetCycleScheduleData = async () => {
    setIsResetting(true);
    try {
      // Delete one-at-a-time with a pause between each to avoid rate limits
      const deleteSequentially = async (items, deleteFn) => {
        for (const item of items) {
          await deleteFn(item.id);
          await new Promise(r => setTimeout(r, 150));
        }
      };

      const allLogs = await base44.entities.PeptideLog.list('-date', 2000);
      await deleteSequentially(allLogs, (id) => base44.entities.PeptideLog.delete(id));

      const allCycles = await base44.entities.PeptideCycle.list('-start_date', 500);
      await deleteSequentially(allCycles, (id) => base44.entities.PeptideCycle.delete(id));

      // Reset all local UI state
      setSelectedDay(null);
      setShowCycleBuilder(false);
      setEditingCycle(null);
      setResetConfirm(false);

      // Force full re-fetch
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['peptideCycles'] }),
        queryClient.refetchQueries({ queryKey: ['peptideLogs'] }),
        queryClient.refetchQueries({ queryKey: ['reminders'] }),
      ]);
    } finally {
      setIsResetting(false);
    }
  };

  // On mount: restore any persisted notifications from IndexedDB
  useEffect(() => {
    restoreScheduledNotifications();
  }, []);

  // Real-time subscriptions handled globally by useAppSync()

  const handleEnableNotifications = async () => {
    const permission = await requestNotificationPermission();
    setNotifPermission(permission);
    if (permission === 'denied') {
      alert('Notifications are disabled. You can enable them in Settings.');
    }
  };

  const updateReminderMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Reminder.update(id, data),
    onSuccess: () => {
      invalidateAll();
    }
  });

  const deleteReminderMutation = useMutation({
    mutationFn: (id) => base44.entities.Reminder.delete(id),
    onSuccess: () => {
      invalidateAll();
    }
  });

  const createCycleMutation = useMutation({
    mutationFn: async (cycleData) => {
      const { doseDates = [], notifications_enabled = true, isBlend = false, ...rest } = cycleData;
      // 1. Create the cycle record
      const cycle = await base44.entities.PeptideCycle.create({
        ...rest,
        blend_id: cycleData.blend_id || undefined,
        blend_peptides: cycleData.blend_peptides || undefined,
        notifications_enabled,
        status: 'active',
      });

      // 2. Bulk-create PeptideLogs for every scheduled dose date
      // For blends: one entry per date — notes field carries the encoded blend+doses string
      if (doseDates.length > 0) {
        const logs = doseDates.map(date => ({
          peptide_name: cycleData.peptide_name,
          dosage: isBlend ? 1 : cycleData.dosage,
          unit: cycleData.unit || 'mcg',
          date,
          time: cycleData.time || '08:00',
          // For blends: notes is the encoded string from BlendCycleForm (blend:<id>|BPC-157:250mcg,TB-500:2mg)
          // For peptides: plain notes
          notes: isBlend ? (cycleData.notes || `blend:${cycleData.blend_id}|${(cycleData.blend_peptides || []).join(',')}`) : (cycleData.notes || ''),
          status: 'scheduled',
          cycle_id: cycle.id,
        }));
        await base44.entities.PeptideLog.bulkCreate(logs);
      }

      // 3. Auto-create a reminder only if notifications are enabled
      if (notifications_enabled && cycleData.time) {
        const freqToDays = {
          daily: [],
          weekly: ['Mon'],
          every_other_day: ['Mon', 'Wed', 'Fri', 'Sun'],
          custom: [],
        };
        await base44.entities.Reminder.create({
          peptide_name: cycleData.peptide_name,
          time: cycleData.time,
          days: freqToDays[cycleData.frequency] || [],
          dosage: isBlend ? 1 : cycleData.dosage,
          unit: cycleData.unit || 'mcg',
          is_active: true,
          notification_tag: `cycle-${cycleData.peptide_name}-${Date.now()}`
        });
      }
      return cycle;
    },
    onSuccess: async (cycle, cycleData) => {
      invalidateAll(EventBus.events.CYCLE_CREATED);
      // Schedule per-dose notifications if enabled
      if (cycleData.notifications_enabled && cycleData.doseDates?.length > 0) {
        const doses = cycleData.doseDates.map(date => ({
          date,
          time: cycleData.time || '08:00',
          peptide_name: cycleData.peptide_name,
          cycle_name: cycleData.cycle_name || cycleData.peptide_name,
          dosage: cycleData.dosage,
          unit: cycleData.unit,
          cycle_id: cycle.id,
          status: 'scheduled',
        }));
        await scheduleCycleNotifications(cycle.id, doses);
      }
    }
  });

  const deleteLogMutation = useMutation({
    mutationFn: (id) => base44.entities.PeptideLog.delete(id),
    onSuccess: () => { invalidateAll(EventBus.events.DELETE_LOG); }
  });

  const markCompletedMutation = useMutation({
    mutationFn: async (id) => {
      // Fetch the log first to check if it's a blend
      const allLogs = await base44.entities.PeptideLog.filter({ id });
      const log = allLogs[0];
      if (!log) return;

      // If it's a blend scheduled log, fan out to individual peptide logs with their doses
      const blendMatch = log.notes?.match(/^blend:([^|]+)\|(.+)$/);
      if (blendMatch) {
        const blendId = blendMatch[1];
        const dosesPart = blendMatch[2];
        // Parse: "BPC-157:250mcg,TB-500:2mg" OR "BPC-157,TB-500" (legacy)
        const peptideDoses = {};
        const peptideNames = [];
        dosesPart.split(',').forEach(entry => {
          const match = entry.match(/^(.+):(\d+\.?\d*)(mcg|mg|IU)$/);
          if (match) {
            peptideDoses[match[1]] = { dosage: match[2], unit: match[3] };
            peptideNames.push(match[1]);
          } else {
            peptideNames.push(entry); // legacy plain name
          }
        });
        const fakeBlend = { id: blendId, name: log.peptide_name, peptides: peptideNames };
        await logBlendUnified({
          blend: fakeBlend,
          date: log.date,
          time: log.time,
          notes: '',
          activeCycles: cycles.filter(c => c.status === 'active' || c.status === 'paused'),
          userGoals: [],
          peptideDoses,
        });
      }

      // Mark the scheduled log as logged
      const updated = await base44.entities.PeptideLog.update(id, { status: 'logged' });
      if (updated?.cycle_id && updated?.date) {
        const notif_id = `cycle-${updated.cycle_id}-${updated.date}-${(updated.time || '08:00').replace(':', '')}`;
        cancelDoseNotification(notif_id);
      }
      return updated;
    },
    onSuccess: () => invalidateAll()
  });

  const quickLogMutation = useMutation({
    mutationFn: async (payload) => {
      // Detect blend scheduled doses (notes encoded as "blend:<id>|peptide1,peptide2")
      const blendMatch = payload.notes?.match(/^blend:([^|]+)\|(.+)$/);
      if (blendMatch) {
        const blendId = blendMatch[1];
        const dosesPart = blendMatch[2];
        const peptideDoses = {};
        const peptideNames = [];
        dosesPart.split(',').forEach(entry => {
          const match = entry.match(/^(.+):(\d+\.?\d*)(mcg|mg|IU)$/);
          if (match) {
            peptideDoses[match[1]] = { dosage: match[2], unit: match[3] };
            peptideNames.push(match[1]);
          } else {
            peptideNames.push(entry);
          }
        });
        const fakeBlend = { id: blendId, name: payload.peptide_name, peptides: peptideNames };
        return logBlendUnified({
          blend: fakeBlend,
          date: payload.date,
          time: payload.time,
          notes: payload.userNotes || '',
          activeCycles: cycles.filter(c => c.status === 'active' || c.status === 'paused'),
          userGoals: [],
          peptideDoses,
        });
      }
      return logDoseUnified({
        ...payload,
        source: 'cycleSchedule',
        activeCycles: cycles.filter(c => c.status === 'active' || c.status === 'paused'),
      });
    },
    onSuccess: () => invalidateAll()
  });

  const editLogMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PeptideLog.update(id, data),
    onSuccess: () => invalidateAll()
  });

  const editCycleMutation = useMutation({
    mutationFn: async ({ cycle, formData }) => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const notifEnabled = formData.notifications_enabled !== undefined ? formData.notifications_enabled : cycle.notifications_enabled !== false;

      // Cancel all future scheduled doses for this cycle
      const futureLogs = await base44.entities.PeptideLog.filter({ cycle_id: cycle.id, status: 'scheduled' });
      const cancelOps = futureLogs
        .filter(l => l.date >= today)
        .map(l => base44.entities.PeptideLog.update(l.id, { status: 'canceled' }));
      await Promise.all(cancelOps);

      // Handle notification toggle changes: delete or create reminders
      const existingReminders = reminders.filter(r => r.peptide_name === cycle.peptide_name && r.notification_tag?.startsWith('cycle-'));
      if (!notifEnabled) {
        // Turning OFF: delete all reminders for this cycle's peptide
        await Promise.all(existingReminders.map(r => base44.entities.Reminder.delete(r.id)));
      } else if (notifEnabled && !cycle.notifications_enabled && existingReminders.length === 0) {
        // Turning ON: create reminder
        const freqToDays = { daily: [], weekly: ['Mon'], every_other_day: ['Mon', 'Wed', 'Fri', 'Sun'], custom: [] };
        await base44.entities.Reminder.create({
          peptide_name: formData.peptide_name,
          time: formData.time || '08:00',
          days: freqToDays[formData.frequency] || [],
          dosage: formData.dosage,
          unit: formData.unit,
          is_active: true,
          notification_tag: `cycle-${formData.peptide_name}-${Date.now()}`
        });
      }

      // Update the cycle record
      await base44.entities.PeptideCycle.update(cycle.id, {
        cycle_name: formData.cycle_name || '',
        peptide_name: formData.peptide_name,
        start_date: formData.start_date,
        end_date: formData.end_date,
        cycle_length_weeks: Number(formData.cycle_length_weeks),
        frequency: formData.frequency,
        custom_every_days: Number(formData.custom_every_days),
        dosage: formData.dosage,
        unit: formData.unit,
        time: formData.time,
        notes: formData.notes,
        notifications_enabled: notifEnabled,
      });

      // Recreate future scheduled doses
      const newFutureDates = (formData.doseDates || []).filter(d => d >= today);
      if (newFutureDates.length > 0) {
        const newLogs = newFutureDates.map(date => ({
          peptide_name: formData.peptide_name,
          dosage: formData.dosage,
          unit: formData.unit,
          date,
          time: formData.time || '08:00',
          notes: formData.notes || '',
          status: 'scheduled',
          cycle_id: cycle.id,
        }));
        await base44.entities.PeptideLog.bulkCreate(newLogs);
      }
    },
    onSuccess: async (_, { cycle, formData }) => {
      invalidateAll();
      setEditingCycle(null);
      // Re-schedule notifications for the updated cycle
      const notifEnabled = formData.notifications_enabled !== undefined
        ? formData.notifications_enabled
        : cycle.notifications_enabled !== false;
      if (notifEnabled && formData.doseDates?.length > 0) {
        const today = format(new Date(), 'yyyy-MM-dd');
        const doses = formData.doseDates.filter(d => d >= today).map(date => ({
          date,
          time: formData.time || '08:00',
          peptide_name: formData.peptide_name,
          cycle_name: formData.cycle_name || formData.peptide_name,
          dosage: formData.dosage,
          unit: formData.unit,
          cycle_id: cycle.id,
          status: 'scheduled',
        }));
        await scheduleCycleNotifications(cycle.id, doses);
      } else {
        await cancelCycleNotifications(cycle.id);
      }
    }
  });

  const endCycleMutation = useMutation({
    mutationFn: async (cycle) => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const futureLogs = await base44.entities.PeptideLog.filter({ cycle_id: cycle.id, status: 'scheduled' });
      await Promise.all(
        futureLogs.filter(l => l.date >= today).map(l => base44.entities.PeptideLog.update(l.id, { status: 'canceled' }))
      );
      await base44.entities.PeptideCycle.update(cycle.id, { status: 'ended', ended_at: today });
      return cycle;
    },
    onSuccess: async (cycle) => {
      invalidateAll(EventBus.events.CYCLE_UPDATED);
      await cancelCycleNotifications(cycle.id);
    }
  });

  const pauseCycleMutation = useMutation({
    mutationFn: async (cycle) => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const futureLogs = await base44.entities.PeptideLog.filter({ cycle_id: cycle.id, status: 'scheduled' });
      await Promise.all(
        futureLogs.filter(l => l.date >= today).map(l => base44.entities.PeptideLog.update(l.id, { status: 'paused' }))
      );
      await base44.entities.PeptideCycle.update(cycle.id, { status: 'paused', paused_at: today });
      return cycle;
    },
    onSuccess: async (cycle) => {
      invalidateAll();
      await cancelCycleNotifications(cycle.id);
    }
  });

  const resumeCycleMutation = useMutation({
    mutationFn: async (cycle) => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const pausedLogs = await base44.entities.PeptideLog.filter({ cycle_id: cycle.id, status: 'paused' });
      const futurePaused = pausedLogs.filter(l => l.date >= today);
      await Promise.all(futurePaused.map(l => base44.entities.PeptideLog.update(l.id, { status: 'scheduled' })));
      await base44.entities.PeptideCycle.update(cycle.id, { status: 'active', paused_at: null });
      return { cycle, futurePaused };
    },
    onSuccess: async ({ cycle, futurePaused }) => {
      invalidateAll();
      // Re-schedule notifications if enabled
      if (cycle.notifications_enabled !== false && futurePaused.length > 0) {
        const doses = futurePaused.map(l => ({
          date: l.date,
          time: l.time || cycle.time || '08:00',
          peptide_name: cycle.peptide_name,
          cycle_name: cycle.cycle_name || cycle.peptide_name,
          dosage: cycle.dosage,
          unit: cycle.unit,
          cycle_id: cycle.id,
          status: 'scheduled',
        }));
        await scheduleCycleNotifications(cycle.id, doses);
      }
    }
  });

  const restartCycleMutation = useMutation({
    mutationFn: async ({ cycle, formData }) => {
      const newCycle = await base44.entities.PeptideCycle.create({
        ...formData,
        status: 'active',
        total_doses_logged: 0,
      });
      if (formData.doseDates?.length > 0) {
        const logs = formData.doseDates.map(date => ({
          peptide_name: formData.peptide_name,
          dosage: formData.dosage,
          unit: formData.unit,
          date,
          time: formData.time || '08:00',
          notes: formData.notes || '',
          status: 'scheduled',
          cycle_id: newCycle.id,
        }));
        await base44.entities.PeptideLog.bulkCreate(logs);
      }
      return newCycle;
    },
    onSuccess: () => { invalidateAll(); }
  });

  // ── CASCADE DELETE: removes cycle + ALL associated logs + linked reminders + notifications ──
  const deleteCycleMutation = useMutation({
    mutationFn: async (cycle) => {
      // 1. Cancel all notifications for this cycle first
      await cancelCycleNotifications(cycle.id);

      // 2. Delete ALL logs tied to this cycle (any status)
      const allCycleLogs = await base44.entities.PeptideLog.filter({ cycle_id: cycle.id });
      await Promise.all(allCycleLogs.map(l => base44.entities.PeptideLog.delete(l.id)));

      // 3. Delete any reminders associated with this peptide name that were auto-created
      const cycleReminders = reminders.filter(r => r.peptide_name === cycle.peptide_name);
      await Promise.all(cycleReminders.map(r => base44.entities.Reminder.delete(r.id)));

      // 4. Delete the cycle itself
      await base44.entities.PeptideCycle.delete(cycle.id);
    },
    onSuccess: () => {
      invalidateAll(EventBus.events.CYCLE_DELETED);
      setSelectedDay(null);
    }
  });

  const activeCycles = React.useMemo(() => cycles.filter(c => c.status === 'active' || c.status === 'paused'), [cycles]);

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-6 transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
              <Bell className="w-5 h-5 text-teal-400" />
            </div>
            <h1 className="text-2xl font-semibold text-slate-200">Cycle Schedule</h1>
          </div>
          <p className="text-slate-400 text-sm ml-[52px]">
            Build, track, and manage your peptide cycles.
          </p>
        </div>

        {/* ── CYCLE CALENDAR (First for premium, blurred for non-premium) ── */}
        <PremiumGate isPremium={isPremium}>
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-slate-200 font-semibold">Cycle Calendar</h2>
              <div className="flex items-center gap-2">
                <button onClick={() => setCalendarDate(c => subMonths(c, 1))}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm text-slate-200 font-medium min-w-[110px] text-center">
                  {format(calendarDate, 'MMMM yyyy')}
                </span>
                <button onClick={() => setCalendarDate(c => addMonths(c, 1))}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all">
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button onClick={() => setCalendarDate(new Date())}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium text-teal-400 border border-teal-700/50 hover:bg-teal-500/10 transition-all">
                  Today
                </button>
                <Link to={createPageUrl('CycleCalendar')}>
                  <button className="p-1.5 rounded-lg text-slate-400 hover:text-teal-400 border border-slate-700 hover:border-teal-700/50 transition-all">
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </Link>
              </div>
            </div>
            <CycleProgressBar cycles={cycles} peptideLogs={peptideLogs} />
            <CalendarMonthView
              currentDate={calendarDate}
              peptideLogs={peptideLogs}
              reminders={reminders}
              cycles={cycles}
              onDayClick={(date, logs, scheduledReminders) => setSelectedDay({ date, logs, scheduledReminders })}
              isPremium={isPremium}
            />
          </div>
        </PremiumGate>

        {/* ── CYCLE SUMMARY ── */}
        <PremiumGate isPremium={isPremium}>
          <CycleSummaryCard
            cycles={cycles}
            peptideLogs={peptideLogs}
            onStartCycle={() => setShowCycleBuilder(true)}
            onEditCycle={(cycle) => setEditingCycle(cycle)}
            onEndCycle={(cycle) => endCycleMutation.mutate(cycle)}
            onPauseCycle={(cycle) => pauseCycleMutation.mutate(cycle)}
            onResumeCycle={(cycle) => resumeCycleMutation.mutate(cycle)}
            onRestartCycle={(cycle) => setEditingCycle({ ...cycle, _restart: true })}
            onDeleteCycle={(cycle) => deleteCycleMutation.mutate(cycle)}
          />
        </PremiumGate>

        {/* ── CYCLE BUILDER ── */}
        <PremiumGate isPremium={isPremium}>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl mb-6 overflow-hidden">
            {activeCycles.length > 0 && (
              <div className="flex justify-end px-5 pt-4">
                <button
                  onClick={() => downloadIcs(activeCycles)}
                  className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 border border-blue-800/50 hover:border-blue-600/50 bg-blue-950/20 hover:bg-blue-950/40 rounded-xl px-3 py-1.5 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export to Google Calendar
                </button>
              </div>
            )}
            <CycleBuilder
              onCreateCycle={(data) => createCycleMutation.mutateAsync(data)}
              isCreating={createCycleMutation.isPending}
              createError={createCycleMutation.isError}
              createSuccess={createCycleMutation.isSuccess}
              forceExpand={showCycleBuilder}
              onExpandChange={(v) => setShowCycleBuilder(v)}
              inlineMode
              prefillPeptide={prefillPeptide}
              prefillDosage={prefillDosage}
              prefillUnit={prefillUnit}
              prefillTime={prefillTime}
            />
          </div>
        </PremiumGate>

        {/* ── NOTIFICATION BANNERS ── */}
        {notifPermission === 'denied' && (
          <div className="mb-5 rounded-2xl p-4 flex items-center gap-4 border bg-red-950/20 border-red-800/40">
            <BellRing className="w-5 h-5 shrink-0 text-red-400" />
            <div className="flex-1">
              <p className="font-medium text-red-300 text-sm">Notifications blocked in your browser</p>
              <p className="text-xs text-red-400 mt-0.5">Please enable them in your browser settings to use Cycle reminders.</p>
            </div>
          </div>
        )}
        {notifPermission !== 'granted' && notifPermission !== 'denied' && notifPermission !== 'unsupported' && (
          <div className="mb-5 rounded-2xl p-4 flex items-center gap-4 border bg-teal-950/20 border-teal-800/40">
            <BellRing className="w-5 h-5 shrink-0 text-teal-400" />
            <div className="flex-1">
              <p className="font-medium text-teal-300 text-sm">Enable Cycle Schedule notifications</p>
              <p className="text-xs text-slate-400 mt-0.5">Please enable notifications to use reminders.</p>
            </div>
            <Button size="sm" onClick={handleEnableNotifications}
              className="rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold shrink-0">
              Enable
            </Button>
          </div>
        )}

        {/* ── REMINDERS LIST ── */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-slate-200 font-semibold">Reminders</h2>
          {notifPermission === 'granted' && reminders.length > 0 && (
            <span className="text-xs text-emerald-300 flex items-center gap-1">
              <Bell className="w-3 h-3" /> Active
            </span>
          )}
        </div>

        {reminders.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center mb-6">
            <Calendar className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <h3 className="font-medium text-slate-400 mb-1">No reminders yet</h3>
            <p className="text-sm text-slate-500">Build a cycle above to create automatic reminders</p>
          </div>
        ) : (
          <div className="space-y-3 mb-6">
            {reminders.map(reminder => (
              <div key={reminder.id}
                className={cn("bg-slate-900 border border-slate-800 rounded-2xl p-5 transition-opacity", !reminder.is_active && "opacity-50")}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
                      reminder.is_active ? "bg-teal-500/10 border border-teal-500/20" : "bg-slate-800")}>
                      {reminder.is_active
                        ? <Bell className="w-5 h-5 text-teal-400" />
                        : <BellOff className="w-5 h-5 text-slate-500" />}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-200">{reminder.peptide_name}</h3>
                      <p className="text-sm text-slate-400">{reminder.dosage} {reminder.unit} · {reminder.time}</p>
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {daysOfWeek.map(day => (
                          <span key={day}
                            className={cn("w-6 h-6 rounded text-xs flex items-center justify-center font-medium",
                              (reminder.days || []).includes(day)
                                ? "bg-teal-500/20 text-teal-400"
                                : "bg-slate-800 text-slate-500"
                            )}>
                            {day.charAt(0)}
                          </span>
                        ))}
                        {(!reminder.days || reminder.days.length === 0) && (
                          <span className="text-xs text-slate-500 ml-1 self-center">Every day</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Switch
                      checked={reminder.is_active}
                      disabled={notifPermission !== 'granted'}
                      onCheckedChange={(checked) =>
                        updateReminderMutation.mutate({ id: reminder.id, data: { is_active: checked } })
                      }
                    />
                    <Button variant="ghost" size="icon"
                      onClick={() => deleteReminderMutation.mutate(reminder.id)}
                      className="text-slate-500 hover:text-red-400 h-8 w-8">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── CYCLE HISTORY ── */}
        <CycleHistory cycles={cycles} peptideLogs={peptideLogs} />

        {/* ── DEVELOPER RESET PANEL (admin-only) ── */}
        {user?.role === 'admin' && (
          <div className="mt-10 border border-dashed border-red-800/50 rounded-2xl p-4 bg-red-950/10">
            <button
              onClick={() => setShowDevReset(v => !v)}
              className="flex items-center gap-2 text-red-400 text-xs font-mono font-semibold w-full text-left"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              [DEV] Cycle Schedule Reset
            </button>

            {showDevReset && (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-red-300/70 font-mono">
                  <strong>resetCycleScheduleData()</strong> — Deletes ALL cycles, doses, and statuses. Does NOT affect wellness, library, profile, or premium data.
                </p>

                {!resetConfirm ? (
                  <button
                    onClick={() => setResetConfirm(true)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-900/40 border border-red-700/50 text-red-300 text-xs font-mono hover:bg-red-900/60 transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Run resetCycleScheduleData()
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-400 font-mono">Are you sure? This cannot be undone.</span>
                    <button
                      onClick={resetCycleScheduleData}
                      disabled={isResetting}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-mono font-bold hover:bg-red-500 disabled:opacity-50 transition-all"
                    >
                      {isResetting ? 'Resetting...' : 'Confirm Reset'}
                    </button>
                    <button
                      onClick={() => setResetConfirm(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-xs font-mono hover:bg-slate-700 transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {selectedDay && (
        <DayDetailSheet
          date={selectedDay.date}
          logs={peptideLogs.filter(l => l.date?.slice(0,10) === format(selectedDay.date, 'yyyy-MM-dd'))}
          scheduledReminders={selectedDay.scheduledReminders}
          activeCycles={activeCycles}
          isPremium={isPremium}
          onClose={() => setSelectedDay(null)}
          onDelete={(id) => deleteLogMutation.mutateAsync(id)}
          onMarkCompleted={(id) => markCompletedMutation.mutateAsync(id)}
          onQuickLog={(payload) => quickLogMutation.mutateAsync(payload)}
          onEditLog={(id, data) => editLogMutation.mutateAsync({ id, data })}
          isLogging={quickLogMutation.isPending || markCompletedMutation.isPending}
          isSaving={editLogMutation.isPending}
        />
      )}

      {editingCycle && (
        <EditCycleDialog
          cycle={editingCycle}
          open={!!editingCycle}
          onClose={() => setEditingCycle(null)}
          isSaving={editCycleMutation.isPending || restartCycleMutation.isPending}
          onSave={(formData) => {
            if (editingCycle._restart) {
              restartCycleMutation.mutate({ cycle: editingCycle, formData });
            } else {
              editCycleMutation.mutate({ cycle: editingCycle, formData });
            }
          }}
        />
      )}
    </div>
  );
}