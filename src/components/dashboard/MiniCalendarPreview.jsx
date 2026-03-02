import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format, addDays, isToday, isPast } from 'date-fns';
import { CheckCircle2, Circle, AlertCircle, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function MiniCalendarPreview({ peptideLogs = [] }) {
  // Show today + next 6 days
  const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));

  const getDayData = (day) => {
    const ds = format(day, 'yyyy-MM-dd');
    const dayLogs = peptideLogs.filter(l => l.date?.slice(0, 10) === ds);
    const logged = dayLogs.filter(l => l.status === 'logged');
    const scheduled = dayLogs.filter(l => l.status === 'scheduled');
    const missed = dayLogs.filter(l => l.status === 'missed');
    return { logged, scheduled, missed, total: dayLogs.length };
  };

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-sm overflow-hidden">
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <h2 className="font-semibold text-slate-200">Upcoming</h2>
        <Link
          to={createPageUrl('Schedule')}
          className="text-xs text-teal-400 hover:text-teal-300 font-medium flex items-center gap-0.5"
        >
          Full schedule <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="px-5 pb-5 space-y-1.5">
        {days.map((day) => {
          const { logged, scheduled, missed, total } = getDayData(day);
          const isCurrent = isToday(day);
          const allDone = total > 0 && scheduled.length === 0 && missed.length === 0;

          return (
            <div
              key={day.toISOString()}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors',
                isCurrent ? 'bg-violet-500/10 border border-violet-500/20' : 'hover:bg-slate-800'
              )}
            >
              {/* Day label */}
              <div className="w-14 shrink-0">
                <p className={cn('text-xs font-semibold', isCurrent ? 'text-violet-400' : 'text-slate-400')}>
                  {isCurrent ? 'Today' : format(day, 'EEE')}
                </p>
                <p className={cn('text-xs', isCurrent ? 'text-violet-500' : 'text-slate-500')}>
                  {format(day, 'MMM d')}
                </p>
              </div>

              {/* Status icon */}
              <div className="shrink-0">
                {total === 0 ? (
                  <div className="w-5 h-5 rounded-full bg-slate-800" />
                ) : allDone ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : missed.length > 0 && scheduled.length === 0 ? (
                  <AlertCircle className="w-5 h-5 text-red-400" />
                ) : (
                  <Circle className="w-5 h-5 text-violet-300" />
                )}
              </div>

              {/* Dose info */}
              <div className="flex-1 min-w-0">
                {total === 0 ? (
                  <p className="text-xs text-slate-600">No doses</p>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {[...new Set([
                      ...logged.map(l => l.peptide_name),
                      ...scheduled.map(l => l.peptide_name),
                      ...missed.map(l => l.peptide_name)
                    ])].slice(0, 3).map((name, i) => (
                      <span key={i} className={cn(
                        'text-xs px-2 py-0.5 rounded-full font-medium',
                        isCurrent ? 'bg-violet-500/20 text-violet-300' : 'bg-slate-800 text-slate-400'
                      )}>
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Count badges */}
              {total > 0 && (
                <div className="shrink-0 flex gap-1 text-xs">
                  {logged.length > 0 && (
                    <span className="text-emerald-500 font-medium">{logged.length}✓</span>
                  )}
                  {scheduled.length > 0 && (
                    <span className="text-violet-400 font-medium">{scheduled.length}○</span>
                  )}
                  {missed.length > 0 && (
                    <span className="text-red-400 font-medium">{missed.length}✗</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}