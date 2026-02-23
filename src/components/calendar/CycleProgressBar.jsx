import React from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday } from 'date-fns';

export default function CycleProgressBar({ reminders, peptideLogs }) {
  const today = new Date();
  const monthStart = startOfMonth(today);
  const daysElapsed = eachDayOfInterval({ start: monthStart, end: today });
  const totalDaysInMonth = endOfMonth(today).getDate();

  // Count how many scheduled doses occurred in elapsed days
  const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const activeReminders = reminders.filter(r => r.is_active);

  let scheduledCount = 0;
  daysElapsed.forEach(d => {
    const dow = DOW[d.getDay()];
    activeReminders.forEach(r => {
      const days = r.days?.length ? r.days : DOW;
      if (days.includes(dow)) scheduledCount++;
    });
  });

  // Count actual logs this month
  const monthKey = format(today, 'yyyy-MM');
  const loggedCount = peptideLogs.filter(l => l.date?.startsWith(monthKey)).length;

  const pct = scheduledCount === 0 ? 0 : Math.min(100, Math.round((loggedCount / scheduledCount) * 100));
  const color = pct >= 80 ? 'bg-teal-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500';
  const label = pct >= 80 ? 'Great consistency!' : pct >= 50 ? 'Keep it up' : 'Falling behind';

  if (activeReminders.length === 0) return null;

  return (
    <div className="mb-5">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-slate-400">Cycle Progress — {format(today, 'MMMM')}</span>
        <span className="text-xs font-bold text-white">{pct}% <span className="text-slate-500 font-normal">· {label}</span></span>
      </div>
      <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-[10px] text-slate-600">{loggedCount} doses logged</span>
        <span className="text-[10px] text-slate-600">{scheduledCount} scheduled so far</span>
      </div>
    </div>
  );
}