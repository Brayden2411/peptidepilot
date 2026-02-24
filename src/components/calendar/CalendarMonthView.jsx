import React from 'react';
import { cn } from '@/lib/utils';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isToday } from 'date-fns';

const PEPTIDE_COLORS = [
  'bg-teal-500', 'bg-violet-500', 'bg-amber-500', 'bg-rose-500',
  'bg-blue-500', 'bg-emerald-500', 'bg-orange-500', 'bg-pink-500',
];

function getPeptideColorIdx(name, colorMap) {
  if (colorMap[name] === undefined) {
    colorMap[name] = Object.keys(colorMap).length % PEPTIDE_COLORS.length;
  }
  return colorMap[name];
}

function getPeptideColor(name, colorMap) {
  return PEPTIDE_COLORS[getPeptideColorIdx(name, colorMap)];
}

export default function CalendarMonthView({ currentDate, peptideLogs, reminders, onDayClick, fullscreen = false, isPremium = true }) {
  const colorMap = React.useRef({}).current;

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

  // Build day grid
  const weeks = [];
  let day = calStart;
  while (day <= calEnd) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      week.push(new Date(day));
      day = addDays(day, 1);
    }
    weeks.push(week);
  }

  // Group logs by date
  const logsByDate = {};
  peptideLogs.forEach(log => {
    const d = log.date?.slice(0, 10);
    if (!d) return;
    if (!logsByDate[d]) logsByDate[d] = [];
    logsByDate[d].push(log);
  });

  // Group reminders by day-of-week
  const remindersByDow = {};
  reminders.forEach(r => {
    if (!r.is_active) return;
    const days = r.days?.length ? r.days : ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    days.forEach(d => {
      if (!remindersByDow[d]) remindersByDow[d] = [];
      remindersByDow[d].push(r);
    });
  });

  const DOW_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  return (
    <div>
      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
          <div key={d} className="text-center text-xs font-medium text-slate-400 py-2">{d}</div>
        ))}
      </div>

      {/* Weeks */}
      <div className="space-y-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 gap-1">
            {week.map((d, di) => {
              const dateKey = format(d, 'yyyy-MM-dd');
              const inMonth = isSameMonth(d, currentDate);
              const logs = logsByDate[dateKey] || [];
              const dow = DOW_NAMES[d.getDay()];
              const scheduledReminders = remindersByDow[dow] || [];
              const today = new Date(new Date().setHours(0,0,0,0));
              const isPast = d < today;
              const isToday_ = isToday(d);

              // Determine per-reminder status
              const unloggedScheduled = scheduledReminders.filter(r =>
                !logs.some(l => l.peptide_name === r.peptide_name)
              );
              const hasUnlogged = unloggedScheduled.length > 0;
              const hasMissed = isPast && hasUnlogged;
              const hasLogged = logs.length > 0;
              const allLogged = scheduledReminders.length > 0 && unloggedScheduled.length === 0;

              return (
                <button
                  key={di}
                  onClick={() => onDayClick(d, logs, scheduledReminders)}
                  className={cn(
                    'relative rounded-xl p-1.5 flex flex-col items-center transition-all',
                    fullscreen ? 'min-h-[90px]' : 'min-h-[70px] md:min-h-[90px]',
                    inMonth ? 'bg-slate-900 hover:bg-slate-800' : 'opacity-30 bg-slate-950',
                    isToday_ && 'ring-2 ring-teal-500',
                    hasMissed && inMonth && 'bg-red-950/30 border border-red-900/40',
                    allLogged && !hasMissed && inMonth && 'bg-emerald-950/20 border border-emerald-900/30',
                    !hasMissed && hasUnlogged && !isPast && inMonth && 'border border-amber-700/30'
                  )}
                >
                  <span className={cn(
                    'text-xs font-medium mb-1',
                    isToday_ ? 'text-teal-400' : inMonth ? 'text-slate-300' : 'text-slate-600'
                  )}>
                    {format(d, 'd')}
                  </span>

                  {/* Dose dots for logged */}
                  <div className="flex flex-wrap justify-center gap-0.5 max-w-full">
                    {logs.slice(0, 3).map((log, li) => (
                      <div
                        key={li}
                        className={cn('w-2 h-2 rounded-full', getPeptideColor(log.peptide_name, colorMap))}
                        title={log.peptide_name}
                      />
                    ))}
                    {logs.length > 3 && (
                      <span className="text-[9px] text-slate-400">+{logs.length - 3}</span>
                    )}
                  </div>

                  {/* Status badge */}
                  {inMonth && (
                    <>
                      {allLogged && (
                        <span className="mt-0.5 text-[8px] font-bold text-emerald-400 leading-none">✓ Logged</span>
                      )}
                      {!allLogged && hasMissed && isPremium && (
                        <span className="mt-0.5 text-[8px] font-bold text-red-400 leading-none">Missed</span>
                      )}
                      {!allLogged && hasUnlogged && !isPast && isPremium && (
                        <span className="mt-0.5 text-[8px] font-bold text-amber-400 leading-none">Pending</span>
                      )}
                      {!allLogged && hasUnlogged && !isPast && !isPremium && (
                        <span className="mt-0.5 text-[8px] font-bold text-slate-600 leading-none blur-[2px]">Pending</span>
                      )}
                    </>
                  )}

                  {/* Corner dot indicators */}
                  {inMonth && hasMissed && (
                    <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-red-500" />
                  )}
                  {inMonth && allLogged && (
                    <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Legend */}
      {Object.keys(colorMap).length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3 px-1">
          {Object.entries(colorMap).map(([name, idx]) => (
            <div key={name} className="flex items-center gap-1.5">
              <div className={cn('w-2.5 h-2.5 rounded-full', PEPTIDE_COLORS[idx])} />
              <span className="text-xs text-slate-400">{name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}