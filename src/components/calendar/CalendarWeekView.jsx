import React from 'react';
import { format, startOfWeek, endOfWeek, addDays, isSameDay, isToday } from 'date-fns';
import { cn } from '@/lib/utils';


const PEPTIDE_COLORS = [
  { bg: 'bg-teal-500',   text: 'text-teal-100',  dot: 'bg-teal-400' },
  { bg: 'bg-violet-500', text: 'text-violet-100', dot: 'bg-violet-400' },
  { bg: 'bg-amber-500',  text: 'text-amber-100',  dot: 'bg-amber-400' },
  { bg: 'bg-rose-500',   text: 'text-rose-100',   dot: 'bg-rose-400' },
  { bg: 'bg-blue-500',   text: 'text-blue-100',   dot: 'bg-blue-400' },
  { bg: 'bg-emerald-500',text: 'text-emerald-100',dot: 'bg-emerald-400' },
  { bg: 'bg-orange-500', text: 'text-orange-100', dot: 'bg-orange-400' },
  { bg: 'bg-pink-500',   text: 'text-pink-100',   dot: 'bg-pink-400' },
];

function getColor(name, colorMap) {
  if (colorMap[name] === undefined) {
    colorMap[name] = Object.keys(colorMap).length % PEPTIDE_COLORS.length;
  }
  return PEPTIDE_COLORS[colorMap[name]];
}

export default function CalendarWeekView({ currentDate, peptideLogs, reminders, onDayClick }) {
  const colorMap = React.useRef({}).current;
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const logsByDate = {};
  peptideLogs.forEach(log => {
    const d = log.date?.slice(0, 10);
    if (!d) return;
    if (!logsByDate[d]) logsByDate[d] = [];
    logsByDate[d].push(log);
  });

  const remindersByDow = {};
  const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  reminders.forEach(r => {
    if (!r.is_active) return;
    const activeDays = r.days?.length ? r.days : DOW;
    activeDays.forEach(d => {
      if (!remindersByDow[d]) remindersByDow[d] = [];
      remindersByDow[d].push(r);
    });
  });

  return (
    <div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d, i) => {
          const key = format(d, 'yyyy-MM-dd');
          const logs = logsByDate[key] || [];
          const dow = DOW[d.getDay()];
          const scheduled = remindersByDow[dow] || [];
          const isPast = d < new Date(new Date().setHours(0,0,0,0));
          const isMissed = isPast && scheduled.length > 0 && logs.length === 0;

          const visibleLogs = logs.filter(l => l.status !== 'canceled');
          return (
            <button
              key={i}
              onClick={() => onDayClick(d, visibleLogs, scheduled)}
              className={cn(
                'flex flex-col rounded-2xl p-2 transition-all text-left min-h-[140px] md:min-h-[180px]',
                isToday(d) ? 'bg-teal-950/60 ring-2 ring-teal-500' : 'bg-slate-900 hover:bg-slate-800',
                isMissed && 'bg-red-950/30 border border-red-900/40'
              )}
            >
              <div className="mb-2">
                <p className="text-xs text-slate-500 font-medium">{format(d, 'EEE')}</p>
                <p className={cn('text-lg font-bold', isToday(d) ? 'text-teal-400' : 'text-white')}>
                  {format(d, 'd')}
                </p>
              </div>

              {/* All doses with status badges */}
              <div className="space-y-1 flex-1">
                {visibleLogs.slice(0, 4).map((log, li) => {
                  const c = getColor(log.peptide_name, colorMap);
                  const effectiveStatus = (log.status === 'scheduled' && isPast) ? 'missed' : log.status;
                  const statusLabel = effectiveStatus === 'logged' ? 'Logged' : effectiveStatus === 'missed' ? 'Missed' : 'Pending';
                  const statusColor = effectiveStatus === 'logged' ? 'text-emerald-400' : effectiveStatus === 'missed' ? 'text-red-400' : 'text-amber-400';
                  return (
                    <div key={li} className={cn('flex flex-col rounded-lg px-1.5 py-1', c.bg + '/20')}>
                      <div className="flex items-center gap-1">
                        <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', c.dot)} />
                        <span className="text-[10px] text-slate-300 truncate leading-tight">{log.peptide_name}</span>
                      </div>
                      <div className="flex items-center gap-1 ml-2.5">
                        <span className={cn('text-[9px] font-semibold leading-none', statusColor)}>{statusLabel}</span>
                        {log.time && <span className="text-[8px] text-slate-500 leading-none">· {log.time}</span>}
                      </div>
                      {log.notes && <span className="text-[8px] text-slate-500 ml-2.5 truncate leading-none mt-0.5">{log.notes}</span>}
                    </div>
                  );
                })}
                {visibleLogs.length > 4 && (
                  <span className="text-[9px] text-slate-500">+{visibleLogs.length - 4} more</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      {Object.keys(colorMap).length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          {Object.entries(colorMap).map(([name, idx]) => (
            <div key={name} className="flex items-center gap-1.5">
              <div className={cn('w-2.5 h-2.5 rounded-full', PEPTIDE_COLORS[idx].dot)} />
              <span className="text-xs text-slate-400">{name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}