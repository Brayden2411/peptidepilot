import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  ArrowLeft, Calendar, Plus, Trash2, Bell, BellOff, BellRing, Crown, Search, CalendarDays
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
  scheduleReminder,
  cancelReminder,
  scheduleAllReminders,
  requestNotificationPermission,
  getNotificationPermission,
  registerServiceWorker
} from '../components/schedule/useNotificationScheduler';

const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const fallbackPeptides = [
  "BPC-157", "TB-500", "Ipamorelin", "CJC-1295", "Sermorelin",
  "Tesamorelin", "GHK-Cu", "Epithalon", "DSIP", "Selank"
];

const emptyReminder = {
  peptide_name: '',
  peptide_id: '',
  time: '08:00',
  days: [],
  dosage: '',
  unit: 'mcg',
  is_active: true
};

export default function Schedule() {
  const queryClient = useQueryClient();
  const { isPremium, isLoading: subLoading } = useSubscription();
  const [open, setOpen] = useState(false);
  const [newReminder, setNewReminder] = useState(emptyReminder);
  const [peptideSearch, setPeptideSearch] = useState('');
  const [notifPermission, setNotifPermission] = useState(getNotificationPermission());

  const { data: reminders } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.Reminder.list(),
    initialData: []
  });

  const { data: libraryPeptides } = useQuery({
    queryKey: ['peptides'],
    queryFn: () => base44.entities.Peptide.list(),
    initialData: []
  });

  // Merge library peptides with fallback list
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
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.register('/sw.js');
      }
      if (reminders.length > 0) scheduleAllReminders(reminders);
      alert('Notifications enabled');
    } else if (permission === 'denied') {
      alert('Notifications are blocked. Please enable them in your browser settings.');
    }
  };

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Reminder.create({
      ...data,
      dosage: parseFloat(data.dosage),
      notification_tag: `cycle-schedule-${data.peptide_name}-${Date.now()}`
    }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      if (notifPermission === 'granted') scheduleReminder(created);
      setOpen(false);
      setNewReminder(emptyReminder);
      setPeptideSearch('');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Reminder.update(id, data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      cancelReminder(updated.id);
      if (updated.is_active && notifPermission === 'granted') scheduleReminder(updated);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Reminder.delete(id),
    onSuccess: (_, id) => {
      cancelReminder(id);
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    }
  });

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

  // ── Premium gate ──────────────────────────────────────────────────────────
  if (!subLoading && !isPremium) {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-400 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-teal-500/30">
            <Bell className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Cycle Schedule</h1>
          <p className="text-slate-400 mb-2 text-lg">Stay consistent with your peptide routine.</p>
          <p className="text-slate-500 mb-10 max-w-md mx-auto">
            Cycle Schedule helps you stay on track with smart, peptide-specific reminders — timed precisely to your protocol.
          </p>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-left">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                <Crown className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-white font-semibold">Unlock Your True Potential</h2>
                <p className="text-slate-400 text-sm">$5.99/month · Cancel anytime</p>
              </div>
            </div>
            <p className="text-slate-400 text-sm mb-6">
              Get the edge with deeper insights, smarter analytics, and seamless health integrations.
            </p>
            <ul className="space-y-2 mb-6 text-sm text-slate-300">
              {[
                'Peptide-specific smart reminders (Cycle Schedule)',
                'AI-powered performance insights',
                'Advanced analytics & weekly reports',
                'Apple Health, Samsung & Garmin sync',
                'Expanded peptide research library',
              ].map((f, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to={createPageUrl('Premium')}>
              <Button className="w-full h-12 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl text-base font-medium">
                <Crown className="w-5 h-5 mr-2" />
                Get the edge. Upgrade for $5.99/month.
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Main page ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {/* Calendar link */}
        <div className="mb-4">
          <Link to={createPageUrl('CycleCalendar')} className="inline-flex items-center gap-2 text-teal-400 hover:text-teal-300 text-sm font-medium transition-colors">
            <CalendarDays className="w-4 h-4" />
            View Cycle Calendar
          </Link>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-teal-500/20">
                <Bell className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-white">Cycle Schedule</h1>
            </div>
            <p className="text-slate-400 text-sm ml-[52px]">
              Stay consistent with your peptide routine. Smart, peptide-specific reminders — timed to your protocol.
            </p>
          </div>

          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setNewReminder(emptyReminder); setPeptideSearch(''); } }}>
            <DialogTrigger asChild>
              <Button className="rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white shrink-0">
                <Plus className="w-4 h-4 mr-2" />
                Add to Cycle Schedule
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-slate-900 border-slate-800 text-white">
              <DialogHeader>
                <DialogTitle className="text-white">New Cycle Schedule Reminder</DialogTitle>
              </DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(newReminder); }} className="space-y-4 pt-4">

                {/* Peptide search */}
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
                        <button
                          key={p.name} type="button"
                          onClick={() => selectPeptide(p)}
                          className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
                        >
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
                    <Input
                      type="number" step="0.1"
                      value={newReminder.dosage}
                      onChange={(e) => setNewReminder({ ...newReminder, dosage: e.target.value })}
                      className="rounded-xl bg-slate-800 border-slate-700 text-white"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-300">Unit</Label>
                    <Select value={newReminder.unit} onValueChange={(v) => setNewReminder({ ...newReminder, unit: v })}>
                      <SelectTrigger className="rounded-xl bg-slate-800 border-slate-700 text-white">
                        <SelectValue />
                      </SelectTrigger>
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
                  <Input
                    type="time"
                    value={newReminder.time}
                    onChange={(e) => setNewReminder({ ...newReminder, time: e.target.value })}
                    className="rounded-xl bg-slate-800 border-slate-700 text-white"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-300">Days <span className="text-slate-500 font-normal">(empty = every day)</span></Label>
                  <div className="flex gap-2">
                    {daysOfWeek.map(day => (
                      <button
                        key={day} type="button" onClick={() => toggleDay(day)}
                        className={cn(
                          "w-9 h-9 rounded-lg text-xs font-medium transition-all",
                          newReminder.days.includes(day)
                            ? "bg-teal-500 text-white shadow-md shadow-teal-500/30"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        )}
                      >
                        {day.charAt(0)}
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600"
                  disabled={createMutation.isPending || !newReminder.peptide_name}
                >
                  {createMutation.isPending ? 'Creating...' : 'Add to Cycle Schedule'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Notification permission banner */}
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
              Enable Notifications
            </Button>
          </div>
        )}

        {notifPermission === 'granted' && reminders.length > 0 && (
          <div className="mb-5 bg-teal-950/40 border border-teal-700/40 rounded-2xl p-3 flex items-center gap-3">
            <Bell className="w-4 h-4 text-teal-400 shrink-0" />
            <p className="text-sm text-teal-300">Cycle Schedule notifications are active — you'll be alerted at each scheduled time.</p>
          </div>
        )}

        {/* Reminder list */}
        {reminders.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">
            <Calendar className="w-12 h-12 text-slate-700 mx-auto mb-4" />
            <h3 className="font-medium text-slate-400 mb-2">No reminders yet</h3>
            <p className="text-sm text-slate-600">Add your first reminder to start your Cycle Schedule</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reminders.map(reminder => (
              <div
                key={reminder.id}
                className={cn(
                  "bg-slate-900 border border-slate-800 rounded-2xl p-5 transition-opacity",
                  !reminder.is_active && "opacity-50"
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
                      reminder.is_active ? "bg-teal-500/20" : "bg-slate-800"
                    )}>
                      {reminder.is_active
                        ? <Bell className="w-5 h-5 text-teal-400" />
                        : <BellOff className="w-5 h-5 text-slate-600" />}
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{reminder.peptide_name}</h3>
                      <p className="text-sm text-slate-400">
                        {reminder.dosage} {reminder.unit} · {reminder.time}
                      </p>
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {daysOfWeek.map(day => (
                          <span
                            key={day}
                            className={cn(
                              "w-6 h-6 rounded text-xs flex items-center justify-center font-medium",
                              (reminder.days || []).includes(day)
                                ? "bg-teal-500/20 text-teal-400"
                                : "bg-slate-800 text-slate-600"
                            )}
                          >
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
                    {notifPermission !== 'granted' && (
                      <span className="text-xs text-slate-500">Enable notifications first</span>
                    )}
                    <Switch
                      checked={reminder.is_active}
                      disabled={notifPermission !== 'granted'}
                      onCheckedChange={(checked) =>
                        updateMutation.mutate({ id: reminder.id, data: { is_active: checked } })
                      }
                    />
                    <Button
                      variant="ghost" size="icon"
                      onClick={() => deleteMutation.mutate(reminder.id)}
                      className="text-slate-600 hover:text-red-400 h-8 w-8"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}