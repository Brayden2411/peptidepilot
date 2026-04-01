import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { CheckCircle2, Circle, Clock, Pill, ChevronRight, PartyPopper } from 'lucide-react';

// Day names matching the Reminder entity's `days` array format
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function TodayCycleSchedule({ reminders = [], peptideLogs = [] }) {
  const todayDayName = DAY_NAMES[new Date().getDay()];
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  // Filter reminders scheduled for today
  // If `days` is empty/undefined → every day; otherwise check if today's name is included
  const todayReminders = reminders
    .filter(r => r.is_active !== false)
    .filter(r => !r.days || r.days.length === 0 || r.days.includes(todayDayName))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  // Build a set of peptide names logged today (status === 'logged')
  const loggedTodayNames = new Set(
    peptideLogs
      .filter(l => l.date?.slice(0, 10) === todayStr && l.status === 'logged')
      .map(l => l.peptide_name?.toLowerCase())
  );

  if (todayReminders.length === 0) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5">
        <h2 className="font-semibold text-slate-200 mb-1">Today's Cycle Schedule</h2>
        <p className="text-sm text-slate-500">No peptides scheduled today — enjoy the recovery.</p>
      </div>
    );
  }

  const allLogged = todayReminders.every(r => loggedTodayNames.has(r.peptide_name?.toLowerCase()));

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-slate-200">Today's Cycle Schedule</h2>
          <p className="text-xs text-slate-500 mt-0.5">Here's what you need to log today</p>
        </div>
        {allLogged && (
          <span className="flex items-center gap-1.5 text-xs bg-teal-500/10 text-teal-400 font-medium px-2.5 py-1 rounded-full border border-teal-500/30">
            <PartyPopper className="w-3 h-3" /> All done
          </span>
        )}
      </div>

      {allLogged && (
        <div className="mx-5 mb-4 px-4 py-3 bg-teal-500/10 border border-teal-500/20 rounded-xl text-sm text-teal-300 font-medium text-center">
          All peptides logged — great work. 🎉
        </div>
      )}

      <div className="px-5 pb-5 space-y-2">
        {todayReminders.map((reminder) => {
          const isLogged = loggedTodayNames.has(reminder.peptide_name?.toLowerCase());
          if (isLogged) {
            return (
              <div
                key={reminder.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-teal-500/10 border border-teal-500/20"
              >
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-teal-300 truncate">{reminder.peptide_name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {reminder.time && (
                      <span className="flex items-center gap-1 text-xs text-teal-500">
                        <Clock className="w-3 h-3" />{reminder.time}
                      </span>
                    )}
                    {reminder.dosage && (
                      <span className="text-xs text-teal-500">· {reminder.dosage} {reminder.unit || 'mcg'}</span>
                    )}
                  </div>
                </div>
                <span className="text-xs text-teal-400 font-medium shrink-0">Logged ✓</span>
              </div>
            );
          }

          return (
            <Link
              key={reminder.id}
              to={createPageUrl('LogPeptide')}
              className="flex items-center gap-3 p-3 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 transition-colors group border border-violet-500/10 hover:border-violet-500/30"
            >
              <Circle className="w-4 h-4 text-violet-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-violet-300 truncate">{reminder.peptide_name}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {reminder.time && (
                    <span className="flex items-center gap-1 text-xs text-violet-400">
                      <Clock className="w-3 h-3" />{reminder.time}
                    </span>
                  )}
                  {reminder.dosage && (
                    <span className="text-xs text-violet-400">· {reminder.dosage} {reminder.unit || 'mcg'}</span>
                  )}
                </div>
              </div>
              <span className="text-xs text-violet-400 font-medium shrink-0 flex items-center gap-1">
                Log <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}