import React from 'react';
import { format, isToday, isPast, isFuture } from 'date-fns';
import { cn } from '@/lib/utils';
import { Syringe, Clock } from 'lucide-react';

export default function CalendarListView({ peptideLogs, reminders }) {
  const today = new Date();

  // Past logs (actual)
  const pastLogs = [...peptideLogs]
    .sort((a, b) => b.date?.localeCompare(a.date))
    .slice(0, 30);

  // Upcoming from reminders (next 7 days)
  const upcoming = [];
  const DOW_IDX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  for (let i = 0; i <= 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const dow = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
    const dateStr = format(d, 'yyyy-MM-dd');

    reminders.forEach(r => {
      if (!r.is_active) return;
      const days = r.days?.length ? r.days : Object.keys(DOW_IDX);
      if (days.includes(dow)) {
        upcoming.push({ ...r, scheduledDate: dateStr, _type: 'upcoming' });
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Upcoming */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Upcoming (next 7 days)</h3>
        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-600 italic">No upcoming doses scheduled.</p>
        ) : (
          <div className="space-y-2">
            {upcoming.map((item, i) => (
              <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center shrink-0">
                  <Syringe className="w-4 h-4 text-teal-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white">{item.peptide_name}</p>
                  <p className="text-xs text-slate-400">{item.dosage} {item.unit}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-medium text-teal-400">
                    {isToday(new Date(item.scheduledDate + 'T00:00')) ? 'Today' : format(new Date(item.scheduledDate + 'T00:00'), 'EEE, MMM d')}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1 justify-end">
                    <Clock className="w-3 h-3" />{item.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past logs */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Past Doses</h3>
        {pastLogs.length === 0 ? (
          <p className="text-sm text-slate-600 italic">No logged doses yet.</p>
        ) : (
          <div className="space-y-2">
            {pastLogs.map((log, i) => (
              <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                  <Syringe className="w-4 h-4 text-slate-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white">{log.peptide_name}</p>
                  <p className="text-xs text-slate-400">{log.dosage} {log.unit}</p>
                  {log.notes && <p className="text-xs text-slate-500 truncate">{log.notes}</p>}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-slate-400">{format(new Date(log.date + 'T00:00'), 'EEE, MMM d')}</p>
                  {log.time && <p className="text-xs text-slate-500">{log.time}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}