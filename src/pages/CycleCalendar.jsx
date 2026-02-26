import React, { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { cancelDoseNotification } from '../components/schedule/useNotificationScheduler';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format, addMonths, subMonths, addWeeks, subWeeks, startOfWeek, endOfWeek, parseISO } from 'date-fns';
import {
  ArrowLeft, ChevronLeft, ChevronRight, CalendarDays, List,
  Maximize2, Minimize2, CalendarClock
} from 'lucide-react';
import { useSubscription } from '../components/premium/useSubscription';
import { useAppSync } from '../components/core/useAppSync';
import { EventBus } from '../components/core/eventBus';
import CalendarMonthView from '../components/calendar/CalendarMonthView';
import CalendarWeekView from '../components/calendar/CalendarWeekView.jsx';
import CalendarListView from '../components/calendar/CalendarListView.jsx';
import ConsistencyHeatmap from '../components/calendar/ConsistencyHeatmap.jsx';
import DayDetailSheet from '../components/calendar/DayDetailSheet.jsx';
import CycleProgressBar from '../components/calendar/CycleProgressBar.jsx';

export default function CycleCalendar() {
  const queryClient = useQueryClient();
  const { isPremium } = useSubscription();
  useAppSync();

  const [view, setView] = useState('month'); // 'month' | 'week' | 'list'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 2000),
    initialData: [],
    staleTime: 0,
    refetchOnMount: true,
    refetchInterval: 5000,
  });

  const { data: reminders } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.Reminder.list(),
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

  const activeCycles = React.useMemo(
    () => cycles.filter(c => c.status === 'active' || c.status === 'paused'),
    [cycles]
  );

  // Real-time subscriptions
  React.useEffect(() => {
    const unsubLog = base44.entities.PeptideLog.subscribe(() => {
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
    });
    const unsubCycle = base44.entities.PeptideCycle.subscribe(() => {
      queryClient.invalidateQueries({ queryKey: ['peptideCycles'] });
    });
    return () => { unsubLog(); unsubCycle(); };
  }, [queryClient]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['peptideCycles'] });
    queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
    queryClient.invalidateQueries({ queryKey: ['reminders'] });
    queryClient.invalidateQueries({ queryKey: ['wellnessLogs'] });
    queryClient.invalidateQueries({ queryKey: ['userGoals'] });
    queryClient.invalidateQueries({ queryKey: ['goals'] });
  };

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PeptideLog.delete(id),
    onSuccess: () => { invalidateAll(); }
  });

  const markCompletedMutation = useMutation({
    mutationFn: async (id) => {
      const log = await base44.entities.PeptideLog.update(id, { status: 'logged' });
      // Cancel its scheduled notification
      if (log?.cycle_id && log?.date) {
        const notif_id = `cycle-${log.cycle_id}-${log.date}-${(log.time || '08:00').replace(':', '')}`;
        cancelDoseNotification(notif_id);
      }
      return log;
    },
    onSuccess: () => invalidateAll()
  });

  const quickLogMutation = useMutation({
    mutationFn: async (payload) => {
      const newLog = await base44.entities.PeptideLog.create({ ...payload, status: 'logged' });
      // If this peptide matches an active cycle, mark its scheduled dose on that date as logged
      const matchingCycles = cycles.filter(c =>
        (c.status === 'active' || c.status === 'paused') &&
        c.peptide_name?.toLowerCase() === payload.peptide_name?.toLowerCase()
      );
      for (const cycle of matchingCycles) {
        const scheduledLogs = await base44.entities.PeptideLog.filter({
          cycle_id: cycle.id,
          date: payload.date,
          status: 'scheduled'
        });
        for (const sl of scheduledLogs) {
          await base44.entities.PeptideLog.update(sl.id, { status: 'logged' });
          const notif_id = `cycle-${cycle.id}-${sl.date}-${(sl.time || '08:00').replace(':', '')}`;
          cancelDoseNotification(notif_id);
        }
        await base44.entities.PeptideCycle.update(cycle.id, {
          total_doses_logged: (cycle.total_doses_logged || 0) + 1
        });
      }
      return newLog;
    },
    onSuccess: () => invalidateAll()
  });

  const editLogMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PeptideLog.update(id, data),
    onSuccess: () => invalidateAll()
  });

  const handleDayClick = (date, logs, scheduledReminders) => {
    setSelectedDay({ date, logs, scheduledReminders });
  };

  const goToToday = () => setCurrentDate(new Date());

  const goBack = () => {
    if (view === 'month') setCurrentDate(subMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(subWeeks(currentDate, 1));
  };

  const goForward = () => {
    if (view === 'month') setCurrentDate(addMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(addWeeks(currentDate, 1));
  };

  const getNavLabel = () => {
    if (view === 'month') return format(currentDate, 'MMMM yyyy');
    if (view === 'week') {
      const ws = startOfWeek(currentDate, { weekStartsOn: 0 });
      const we = endOfWeek(currentDate, { weekStartsOn: 0 });
      return `${format(ws, 'MMM d')} – ${format(we, 'MMM d, yyyy')}`;
    }
    return 'List View';
  };

  const VIEW_TABS = [
    { id: 'month', label: 'Month', icon: CalendarDays },
    { id: 'week',  label: 'Week',  icon: CalendarClock },
    { id: 'list',  label: 'List',  icon: List },
  ];

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden">
        {/* Fullscreen top bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1">
            {VIEW_TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  view === t.id ? 'bg-teal-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <t.icon className="w-3.5 h-3.5" />{t.label}
              </button>
            ))}
          </div>

          {view !== 'list' && (
            <div className="flex items-center gap-2">
              <button onClick={goBack} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-white min-w-[140px] text-center">{getNavLabel()}</span>
              <button onClick={goForward} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
                <ChevronRight className="w-5 h-5" />
              </button>
              <button onClick={goToToday} className="px-3 py-1.5 rounded-xl text-xs font-medium text-teal-400 border border-teal-500/30 hover:bg-teal-500/10 transition-all">
                Today
              </button>
            </div>
          )}

          <button
            onClick={() => setIsFullscreen(false)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white border border-slate-700 hover:border-slate-500 transition-all"
          >
            <Minimize2 className="w-3.5 h-3.5" /> Exit
          </button>
        </div>

        {/* Fullscreen calendar */}
        <div className="flex-1 overflow-auto p-2">
          {view === 'month' && (
            <CalendarMonthView currentDate={currentDate} peptideLogs={peptideLogs} reminders={reminders} cycles={cycles} onDayClick={handleDayClick} fullscreen isPremium={isPremium} />
          )}
          {view === 'week' && (
            <CalendarWeekView currentDate={currentDate} peptideLogs={peptideLogs} reminders={reminders} onDayClick={handleDayClick} />
          )}
          {view === 'list' && (
            <CalendarListView peptideLogs={peptideLogs} reminders={reminders} />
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
            onDelete={(id) => deleteMutation.mutateAsync(id)}
            onMarkCompleted={(id) => markCompletedMutation.mutateAsync(id)}
            onQuickLog={(payload) => quickLogMutation.mutateAsync(payload)}
            onEditLog={(id, data) => editLogMutation.mutateAsync({ id, data })}
            isLogging={quickLogMutation.isPending || markCompletedMutation.isPending}
            isSaving={editLogMutation.isPending}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="px-4 lg:px-8 py-8 max-w-5xl mx-auto">
        <Link to={createPageUrl('Schedule')} className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Cycle Schedule</span>
        </Link>

        {/* Header */}
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">Cycle Calendar</h1>
            <p className="text-sm text-slate-400">Track your peptide dose history and schedule</p>
          </div>
          <button
            onClick={() => setIsFullscreen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 border border-slate-700 hover:border-teal-500/50 hover:text-teal-400 transition-all"
          >
            <Maximize2 className="w-3.5 h-3.5" /> Expand to Full Screen
          </button>
        </div>

        {/* Cycle Progress */}
        <CycleProgressBar cycles={cycles} peptideLogs={peptideLogs} />

        {/* Controls row */}
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          {/* View toggle */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1">
            {VIEW_TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  view === t.id ? 'bg-teal-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <t.icon className="w-3.5 h-3.5" />{t.label}
              </button>
            ))}
          </div>

          {/* Nav + Today */}
          {view !== 'list' && (
            <div className="flex items-center gap-2">
              <button onClick={goBack} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-white min-w-[160px] text-center">{getNavLabel()}</span>
              <button onClick={goForward} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
                <ChevronRight className="w-5 h-5" />
              </button>
              <button onClick={goToToday} className="px-3 py-1.5 rounded-xl text-xs font-medium text-teal-400 border border-teal-500/30 hover:bg-teal-500/10 transition-all">
                Today
              </button>
            </div>
          )}
        </div>

        {/* Calendar — full width, no card */}
        <div className="min-h-[550px] lg:min-h-[750px]">
          {view === 'month' && (
            <CalendarMonthView currentDate={currentDate} peptideLogs={peptideLogs} reminders={reminders} cycles={cycles} onDayClick={handleDayClick} isPremium={isPremium} />
          )}
          {view === 'week' && (
            <CalendarWeekView currentDate={currentDate} peptideLogs={peptideLogs} reminders={reminders} onDayClick={handleDayClick} />
          )}
          {view === 'list' && (
            <CalendarListView peptideLogs={peptideLogs} reminders={reminders} />
          )}
        </div>

        {/* Consistency Heatmap */}
        <div className="mt-8">
          <ConsistencyHeatmap peptideLogs={peptideLogs} isPremium={isPremium} />
        </div>

        {selectedDay && (
          <DayDetailSheet
            date={selectedDay.date}
            logs={peptideLogs.filter(l => l.date?.slice(0,10) === format(selectedDay.date, 'yyyy-MM-dd'))}
            scheduledReminders={selectedDay.scheduledReminders}
            activeCycles={activeCycles}
            isPremium={isPremium}
            onClose={() => setSelectedDay(null)}
            onDelete={(id) => deleteMutation.mutateAsync(id)}
            onMarkCompleted={(id) => markCompletedMutation.mutateAsync(id)}
            onQuickLog={(payload) => quickLogMutation.mutateAsync(payload)}
            onEditLog={(id, data) => editLogMutation.mutateAsync({ id, data })}
            isLogging={quickLogMutation.isPending || markCompletedMutation.isPending}
            isSaving={editLogMutation.isPending}
          />
        )}
      </div>
    </div>
  );
}