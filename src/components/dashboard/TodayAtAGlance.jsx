import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format, addDays, subDays, isToday, isSameDay, parseISO } from 'date-fns';
import { CheckCircle2, Circle, Pill, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// Shows a 7-day rolling strip centered on today with dose markers
export default function TodayAtAGlance({ peptideLogs = [], cycles = [] }) {
  const today = new Date();

  // Build a 7-day window: 3 days back, today, 3 days ahead
  const days = Array.from({ length: 7 }, (_, i) => addDays(subDays(today, 3), i));

  // Gather today's scheduled + logged doses
  const todayStr = format(today, 'yyyy-MM-dd');
  const todayLogs = peptideLogs.filter(l => l.date?.slice(0, 10) === todayStr);
  const todayLogged = todayLogs.filter(l => l.status === 'logged');
  const todayScheduled = todayLogs.filter(l => l.status === 'scheduled');
  const todayMissed = todayLogs.filter(l => l.status === 'missed');

  // Unique peptides logged today
  const uniquePeptidesToday = [...new Set(todayLogged.map(l => l.peptide_name))];

  // Dot color per day
  const getDayStatus = (day) => {
    const ds = format(day, 'yyyy-MM-dd');
    const dayLogs = peptideLogs.filter(l => l.date?.slice(0, 10) === ds);
    const hasLogged = dayLogs.some(l => l.status === 'logged');
    const hasScheduled = dayLogs.some(l => l.status === 'scheduled');
    const hasMissed = dayLogs.some(l => l.status === 'missed');
    if (hasLogged) return 'logged';
    if (hasMissed) return 'missed';
    if (hasScheduled) return 'scheduled';
    return 'empty';
  };

  const statusColors = {
    logged: 'bg-emerald-400',
    missed: 'bg-red-400',
    scheduled: 'bg-violet-400',
    empty: 'bg-slate-200',
  };

  const totalToday = todayLogged.length + todayScheduled.length + todayMissed.length;
  const allDoneToday = totalToday > 0 && todayScheduled.length === 0 && todayMissed.length === 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-semibold text-slate-900 text-sm">Today at a Glance</h2>
          <p className="text-xs text-slate-400 mt-0.5">{format(today, 'EEEE, MMMM d')}</p>
        </div>
        <Link
          to={createPageUrl('Schedule')}
          className="flex items-center gap-1 text-xs text-violet-600 hover:text-violet-700 font-medium"
        >
          Full Schedule <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 7-day strip */}
      <div className="flex justify-between mb-5">
        {days.map((day) => {
          const status = getDayStatus(day);
          const isCurrentDay = isToday(day);
          return (
            <div key={day.toISOString()} className="flex flex-col items-center gap-1.5">
              <span className={cn('text-xs font-medium', isCurrentDay ? 'text-violet-600' : 'text-slate-400')}>
                {format(day, 'EEE').charAt(0)}
              </span>
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all',
                isCurrentDay
                  ? 'bg-violet-600 text-white shadow-md shadow-violet-200'
                  : 'text-slate-500'
              )}>
                {format(day, 'd')}
              </div>
              <div className={cn('w-1.5 h-1.5 rounded-full', statusColors[status])} />
            </div>
          );
        })}
      </div>

      {/* Today's dose summary */}
      {totalToday === 0 ? (
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 text-slate-400 text-sm">
          <Circle className="w-4 h-4 shrink-0" />
          <span>No doses scheduled today</span>
        </div>
      ) : allDoneToday ? (
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
          <span>All doses logged today 🎉</span>
        </div>
      ) : (
        <div className="space-y-2">
          {todayLogged.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="text-xs text-emerald-700 font-medium">
                {todayLogged.length} logged — {[...new Set(todayLogged.map(l => l.peptide_name))].join(', ')}
              </span>
            </div>
          )}
          {todayScheduled.length > 0 && (
            <Link to={createPageUrl('LogPeptide')} className="flex items-center justify-between px-3 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 transition-colors group">
              <div className="flex items-center gap-2">
                <Pill className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                <span className="text-xs text-violet-700 font-medium">
                  {todayScheduled.length} pending — {[...new Set(todayScheduled.map(l => l.peptide_name))].join(', ')}
                </span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-violet-400 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          )}
          {todayMissed.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50">
              <Circle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span className="text-xs text-red-600 font-medium">
                {todayMissed.length} missed
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}