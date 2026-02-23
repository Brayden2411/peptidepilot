import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format, addMonths, subMonths } from 'date-fns';
import { ArrowLeft, ChevronLeft, ChevronRight, CalendarDays, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSubscription } from '../components/premium/useSubscription';
import CalendarMonthView from '../components/calendar/CalendarMonthView';
import CalendarListView from '../components/calendar/CalendarListView';
import ConsistencyHeatmap from '../components/calendar/ConsistencyHeatmap';
import DayDetailSheet from '../components/calendar/DayDetailSheet';

export default function CycleCalendar() {
  const queryClient = useQueryClient();
  const { isPremium } = useSubscription();

  const [view, setView] = useState('month'); // 'month' | 'list'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null); // { date, logs, scheduledReminders }

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 200),
    initialData: []
  });

  const { data: reminders } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.Reminder.list(),
    initialData: []
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PeptideLog.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
      setSelectedDay(null);
    }
  });

  const handleDayClick = (date, logs, scheduledReminders) => {
    setSelectedDay({ date, logs, scheduledReminders });
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Schedule')} className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Cycle Schedule</span>
        </Link>

        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">Cycle Calendar</h1>
            <p className="text-sm text-slate-400">Track your peptide dose history and schedule</p>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1">
            <button
              onClick={() => setView('month')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                view === 'month' ? 'bg-teal-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" /> Month
            </button>
            <button
              onClick={() => setView('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                view === 'list' ? 'bg-teal-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>
        </div>

        {/* Month navigator (only for month view) */}
        {view === 'month' && (
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setCurrentDate(subMonths(currentDate, 1))}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-semibold text-white">
              {format(currentDate, 'MMMM yyyy')}
            </h2>
            <button
              onClick={() => setCurrentDate(addMonths(currentDate, 1))}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Main content */}
        <div className="bg-slate-950 rounded-2xl">
          {view === 'month' ? (
            <CalendarMonthView
              currentDate={currentDate}
              peptideLogs={peptideLogs}
              reminders={reminders}
              onDayClick={handleDayClick}
            />
          ) : (
            <CalendarListView
              peptideLogs={peptideLogs}
              reminders={reminders}
            />
          )}
        </div>

        {/* Consistency Heatmap (premium) */}
        <div className="mt-6">
          <ConsistencyHeatmap peptideLogs={peptideLogs} isPremium={isPremium} />
        </div>

        {/* Day detail sheet */}
        {selectedDay && (
          <DayDetailSheet
            date={selectedDay.date}
            logs={selectedDay.logs}
            scheduledReminders={selectedDay.scheduledReminders}
            onClose={() => setSelectedDay(null)}
            onDelete={(id) => deleteMutation.mutate(id)}
          />
        )}
      </div>
    </div>
  );
}