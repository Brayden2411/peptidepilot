import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  ArrowLeft, Calendar, Plus, Trash2, Bell, BellOff, BellRing, Crown, Search, Lock, AlertTriangle, RotateCcw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useSubscription } from '../components/premium/useSubscription';
import {
  scheduleReminder, cancelReminder, scheduleAllReminders,
  requestNotificationPermission, getNotificationPermission, registerServiceWorker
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

import { format, addMonths, subMonths, addDays, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';

const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const fallbackPeptides = [
  "BPC-157", "TB-500", "Ipamorelin", "CJC-1295", "Sermorelin",
  "Tesamorelin", "GHK-Cu", "Epithalon", "DSIP", "Selank"
];

const emptyReminder = {
  peptide_name: '', peptide_id: '', time: '08:00', days: [], dosage: '', unit: 'mcg', is_active: true
};

// Premium-gated blurred section wrapper
function PremiumGate({ isPremium, children }) {
  if (isPremium) return children;
  return (
    <div className="relative">
      <div className="pointer-events-none select-none blur-sm opacity-60">{children}</div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/50 rounded-2xl">
        <Lock className="w-8 h-8 text-amber-400" />
        <p className="text-white font-semibold text-sm">Premium Feature</p>
        <Link to={createPageUrl('Premium')}>
          <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl">
            <Crown className="w-4 h-4 mr-1.5" /> Upgrade to Premium
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function Schedule() {
  const queryClient = useQueryClient();
  const { isPremium, isLoading: subLoading } = useSubscription();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [showDevReset, setShowDevReset] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);
  const [newReminder, setNewReminder] = useState(emptyReminder);
  const [peptideSearch, setPeptideSearch] = useState('');
  const [notifPermission, setNotifPermission] = useState(getNotificationPermission());
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);
  const [showCycleBuilder, setShowCycleBuilder] = useState(false);
  const [editingCycle, setEditingCycle] = useState(null);

  const { data: reminders } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.Reminder.list(),
    initialData: [],
    staleTime: 0,
    refetchOnMount: true,
    refetchInterval: 5000,
  });

  const { data: libraryPeptides } = useQuery({
    queryKey: ['peptides'],
    queryFn: () => base44.entities.Peptide.list(),
    initialData: []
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

  // Single helper — every mutation that touches cycles or logs must call this
  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['peptideCycles'] });
    queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
    queryClient.invalidateQueries({ queryKey: ['reminders'] });
  };

  // ── DEVELOPER-ONLY: resetCycleScheduleData() ──
  // Deletes ALL cycles + ALL doses sequentially to avoid rate limits.
  const resetCycleScheduleData = async () => {
    setIsResetting(true);
    try {
      // Delete logs one-at-a-time in small sequential chunks to stay under rate limit
      const deleteSequentially = async (items, deleteFn, chunkSize = 5) => {
        for (let i = 0; i < items.length; i += chunkSize) {
          const chunk = items.slice(i, i + chunkSize);
          await Promise.all(chunk.map(item => deleteFn(item.id)));
          if (i + chunkSize < items.length) {
            await new Promise(r => setTimeout(r, 300)); // small pause between chunks
          }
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

  const allPeptideNames = React.useMemo(() => {
    const fromLibrary = libraryPeptides.map(p => ({ id: p.id, name: p.name }));
    const fromFallback = fallbackPeptides
      .filter(name => !fromLibrary.some(p => p.name === name))
      .map(name => ({ id: null, name }));
    return [...fromLibrary, ...fromFallback];
  }, [libraryPeptides]);

  const filteredPeptides = allPeptideNames.filter(p =>
    p.name.toLowerCase().includes(peptideSearch.toLowerCase())
  );

  useEffect(() => {
    if (reminders.length > 0 && notifPermission === 'granted') {
      scheduleAllReminders(reminders);
    }
  }, [reminders, notifPermission]);

  const handleEnableNotifications = async () => {
    const permission = await Notification.requestPermission();
    setNotifPermission(permission);
    if (permission === 'granted') {
      if ('serviceWorker' in navigator) await navigator.serviceWorker.register('/sw.js');
      if (reminders.length > 0) scheduleAllReminders(reminders);
      alert('Notifications enabled');
    } else if (permission === 'denied') {
      alert('Notifications are blocked. Please enable them in your browser settings.');
    }
  };

  const createReminderMutation = useMutation({
    mutationFn: (data) => base44.entities.Reminder.create({
      ...data,
      dosage: parseFloat(data.dosage),
      notification_tag: `cycle-schedule-${data.peptide_name}-${Date.now()}`
    }),
    onSuccess: (created) => {
      invalidateAll();
      if (notifPermission === 'granted') scheduleReminder(created);
      setOpen(false);
      setNewReminder(emptyReminder);
      setPeptideSearch('');
    }
  });

  const updateReminderMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Reminder.update(id, data),
    onSuccess: (updated) => {
      invalidateAll();
      cancelReminder(updated.id);
      if (updated.is_active && notifPermission === 'granted') scheduleReminder(updated);
    }
  });

  const deleteReminderMutation = useMutation({
    mutationFn: (id) => base44.entities.Reminder.delete(id),
    onSuccess: (_, id) => {
      cancelReminder(id);
      invalidateAll();
    }
  });

  const createCycleMutation = useMutation({
    mutationFn: async (cycleData) => {
      const { doseDates = [], notifications_enabled = true, ...rest } = cycleData;
      // 1. Create the cycle record
      const cycle = await base44.entities.PeptideCycle.create({ ...rest, notifications_enabled, status: 'active' });

      // 2. Bulk-create PeptideLogs for every scheduled dose date
      if (doseDates.length > 0) {
        const logs = doseDates.map(date => ({
          peptide_name: cycleData.peptide_name,
          dosage: cycleData.dosage,
          unit: cycleData.unit,
          date,
          time: cycleData.time || '08:00',
          notes: cycleData.notes || '',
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
          dosage: cycleData.dosage,
          unit: cycleData.unit,
          is_active: true,
          notification_tag: `cycle-${cycleData.peptide_name}-${Date.now()}`
        });
      }
      return cycle;
    },
    onSuccess: () => { invalidateAll(); }
  });

  const deleteLogMutation = useMutation({
    mutationFn: (id) => base44.entities.PeptideLog.delete(id),
    onSuccess: () => {
      invalidateAll();
      setSelectedDay(null);
    }
  });

  const markCompletedMutation = useMutation({
    mutationFn: (id) => base44.entities.PeptideLog.update(id, { status: 'logged' }),
    onSuccess: () => invalidateAll()
  });

  const quickLogMutation = useMutation({
    mutationFn: (payload) => base44.entities.PeptideLog.create({ ...payload, status: 'logged' }),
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
    onSuccess: () => {
      invalidateAll();
      setEditingCycle(null);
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
    },
    onSuccess: () => { invalidateAll(); }
  });

  const pauseCycleMutation = useMutation({
    mutationFn: async (cycle) => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const futureLogs = await base44.entities.PeptideLog.filter({ cycle_id: cycle.id, status: 'scheduled' });
      await Promise.all(
        futureLogs.filter(l => l.date >= today).map(l => base44.entities.PeptideLog.update(l.id, { status: 'paused' }))
      );
      await base44.entities.PeptideCycle.update(cycle.id, { status: 'paused', paused_at: today });
    },
    onSuccess: () => { invalidateAll(); }
  });

  const resumeCycleMutation = useMutation({
    mutationFn: async (cycle) => {
      const today = format(new Date(), 'yyyy-MM-dd');
      // Re-activate paused doses from today onward
      const pausedLogs = await base44.entities.PeptideLog.filter({ cycle_id: cycle.id, status: 'paused' });
      await Promise.all(
        pausedLogs.filter(l => l.date >= today).map(l => base44.entities.PeptideLog.update(l.id, { status: 'scheduled' }))
      );
      await base44.entities.PeptideCycle.update(cycle.id, { status: 'active', paused_at: null });
    },
    onSuccess: () => { invalidateAll(); }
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

  // ── CASCADE DELETE: removes cycle + ALL associated logs + linked reminders ──
  const deleteCycleMutation = useMutation({
    mutationFn: async (cycle) => {
      // 1. Delete ALL logs tied to this cycle (any status)
      const allCycleLogs = await base44.entities.PeptideLog.filter({ cycle_id: cycle.id });
      await Promise.all(allCycleLogs.map(l => base44.entities.PeptideLog.delete(l.id)));

      // 2. Delete any reminders associated with this peptide name that were auto-created
      const cycleReminders = reminders.filter(r => r.peptide_name === cycle.peptide_name);
      await Promise.all(cycleReminders.map(r => base44.entities.Reminder.delete(r.id)));

      // 3. Delete the cycle itself
      await base44.entities.PeptideCycle.delete(cycle.id);
    },
    onSuccess: () => {
      invalidateAll();
      setSelectedDay(null);
    }
  });

  const activeCycles = React.useMemo(() => cycles.filter(c => c.status === 'active' || c.status === 'paused'), [cycles]);

  const toggleDay = (day) => {
    setNewReminder(prev => ({
      ...prev,
      days: prev.days.includes(day) ? prev.days.filter(d => d !== day) : [...prev.days, day]
    }));
  };

  const selectPeptide = (peptide) => {
    setNewReminder(prev => ({ ...prev, peptide_name: peptide.name, peptide_id: peptide.id || '' }));
    setPeptideSearch(peptide.name);
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {/* Header */}
        <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-teal-500/20">
                <Bell className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-white">Cycle Schedule</h1>
            </div>
            <p className="text-slate-400 text-sm ml-[52px]">
              Build, track, and manage your peptide cycles.
            </p>
          </div>

          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setNewReminder(emptyReminder); setPeptideSearch(''); } }}>
            <DialogTrigger asChild>
              <Button className="rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white shrink-0">
                <Plus className="w-4 h-4 mr-2" />
                Add Reminder
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-slate-900 border-slate-800 text-white">
              <DialogHeader>
                <DialogTitle className="text-white">New Reminder</DialogTitle>
              </DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); createReminderMutation.mutate(newReminder); }} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Peptide</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <Input
                      value={peptideSearch}
                      onChange={(e) => { setPeptideSearch(e.target.value); setNewReminder(prev => ({ ...prev, peptide_name: e.target.value, peptide_id: '' })); }}
                      placeholder="Search or type peptide name..."
                      className="pl-9 rounded-xl bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                    />
                  </div>
                  {peptideSearch && filteredPeptides.length > 0 && !newReminder.peptide_id && (
                    <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                      {filteredPeptides.slice(0, 8).map(p => (
                        <button key={p.name} type="button" onClick={() => selectPeptide(p)}
                          className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors">
                          {p.name}
                          {p.id && <span className="ml-2 text-xs text-teal-500">Library</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-slate-300">Dosage</Label>
                    <Input type="number" step="0.1" value={newReminder.dosage}
                      onChange={(e) => setNewReminder({ ...newReminder, dosage: e.target.value })}
                      className="rounded-xl bg-slate-800 border-slate-700 text-white" required />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-300">Unit</Label>
                    <Select value={newReminder.unit} onValueChange={(v) => setNewReminder({ ...newReminder, unit: v })}>
                      <SelectTrigger className="rounded-xl bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-700 text-white">
                        <SelectItem value="mcg" className="focus:bg-slate-700">mcg</SelectItem>
                        <SelectItem value="mg" className="focus:bg-slate-700">mg</SelectItem>
                        <SelectItem value="IU" className="focus:bg-slate-700">IU</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">Time</Label>
                  <Input type="time" value={newReminder.time}
                    onChange={(e) => setNewReminder({ ...newReminder, time: e.target.value })}
                    className="rounded-xl bg-slate-800 border-slate-700 text-white" required />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">Days <span className="text-slate-500 font-normal">(empty = every day)</span></Label>
                  <div className="flex gap-2">
                    {daysOfWeek.map(day => (
                      <button key={day} type="button" onClick={() => toggleDay(day)}
                        className={cn("w-9 h-9 rounded-lg text-xs font-medium transition-all",
                          newReminder.days.includes(day)
                            ? "bg-teal-500 text-white shadow-md shadow-teal-500/30"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        )}>
                        {day.charAt(0)}
                      </button>
                    ))}
                  </div>
                </div>
                <Button type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600"
                  disabled={createReminderMutation.isPending || !newReminder.peptide_name}>
                  {createReminderMutation.isPending ? 'Creating...' : 'Add Reminder'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* ── CYCLE CALENDAR (First for premium, blurred for non-premium) ── */}
        <PremiumGate isPremium={isPremium}>
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-white font-semibold">Cycle Calendar</h2>
              <div className="flex items-center gap-2">
                <button onClick={() => setCalendarDate(c => subMonths(c, 1))}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm text-slate-300 font-medium min-w-[110px] text-center">
                  {format(calendarDate, 'MMMM yyyy')}
                </span>
                <button onClick={() => setCalendarDate(c => addMonths(c, 1))}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button onClick={() => setCalendarDate(new Date())}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium text-teal-400 border border-teal-500/30 hover:bg-teal-500/10 transition-all">
                  Today
                </button>
                <Link to={createPageUrl('CycleCalendar')}>
                  <button className="p-1.5 rounded-lg text-slate-400 hover:text-teal-400 border border-slate-700 hover:border-teal-500/50 transition-all">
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
          <CycleBuilder
            libraryPeptides={libraryPeptides}
            onCreateCycle={(data) => createCycleMutation.mutateAsync(data)}
            isCreating={createCycleMutation.isPending}
            createError={createCycleMutation.isError}
            createSuccess={createCycleMutation.isSuccess}
            forceExpand={showCycleBuilder}
            onExpandChange={(v) => setShowCycleBuilder(v)}
          />
        </PremiumGate>

        {/* ── NOTIFICATION BANNERS ── */}
        {notifPermission === 'denied' && (
          <div className="mb-5 rounded-2xl p-4 flex items-center gap-4 border bg-red-950/40 border-red-800/50">
            <BellRing className="w-5 h-5 shrink-0 text-red-400" />
            <div className="flex-1">
              <p className="font-medium text-red-300 text-sm">Notifications blocked in your browser</p>
              <p className="text-xs text-red-400/70 mt-0.5">Please enable them in your browser settings to use Cycle reminders.</p>
            </div>
          </div>
        )}
        {notifPermission !== 'granted' && notifPermission !== 'denied' && notifPermission !== 'unsupported' && (
          <div className="mb-5 rounded-2xl p-4 flex items-center gap-4 border bg-teal-950/40 border-teal-700/50">
            <BellRing className="w-5 h-5 shrink-0 text-teal-400" />
            <div className="flex-1">
              <p className="font-medium text-teal-300 text-sm">Enable Cycle Schedule notifications</p>
              <p className="text-xs text-teal-400/70 mt-0.5">Please enable notifications to use reminders.</p>
            </div>
            <Button size="sm" onClick={handleEnableNotifications}
              className="rounded-xl bg-teal-600 hover:bg-teal-500 text-white shrink-0">
              Enable
            </Button>
          </div>
        )}

        {/* ── REMINDERS LIST ── */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-white font-semibold">Reminders</h2>
          {notifPermission === 'granted' && reminders.length > 0 && (
            <span className="text-xs text-teal-400 flex items-center gap-1">
              <Bell className="w-3 h-3" /> Active
            </span>
          )}
        </div>

        {reminders.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center mb-6">
            <Calendar className="w-10 h-10 text-slate-700 mx-auto mb-3" />
            <h3 className="font-medium text-slate-400 mb-1">No reminders yet</h3>
            <p className="text-sm text-slate-600">Use "Add Reminder" or "Build Your Cycle" to get started</p>
          </div>
        ) : (
          <div className="space-y-3 mb-6">
            {reminders.map(reminder => (
              <div key={reminder.id}
                className={cn("bg-slate-900 border border-slate-800 rounded-2xl p-5 transition-opacity", !reminder.is_active && "opacity-50")}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
                      reminder.is_active ? "bg-teal-500/20" : "bg-slate-800")}>
                      {reminder.is_active
                        ? <Bell className="w-5 h-5 text-teal-400" />
                        : <BellOff className="w-5 h-5 text-slate-600" />}
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{reminder.peptide_name}</h3>
                      <p className="text-sm text-slate-400">{reminder.dosage} {reminder.unit} · {reminder.time}</p>
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {daysOfWeek.map(day => (
                          <span key={day}
                            className={cn("w-6 h-6 rounded text-xs flex items-center justify-center font-medium",
                              (reminder.days || []).includes(day)
                                ? "bg-teal-500/20 text-teal-400"
                                : "bg-slate-800 text-slate-600"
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
                      className="text-slate-600 hover:text-red-400 h-8 w-8">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── CYCLE HISTORY ── */}
        <PremiumGate isPremium={isPremium}>
          <CycleHistory cycles={cycles} peptideLogs={peptideLogs} />
        </PremiumGate>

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
          onDelete={(id) => deleteLogMutation.mutate(id)}
          onMarkCompleted={(id) => markCompletedMutation.mutate(id)}
          onQuickLog={(payload) => quickLogMutation.mutateAsync(payload)}
          onEditLog={(id, data) => editLogMutation.mutateAsync({ id, data })}
          isLogging={quickLogMutation.isPending}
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