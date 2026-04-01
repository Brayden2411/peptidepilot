import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { CheckCircle2, Circle, Clock, ChevronRight, PartyPopper, Pill } from 'lucide-react';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function DoseRow({ reminder, isLogged }) {
  const timeStr = reminder.time || null;
  const doseStr = reminder.dosage ? `${reminder.dosage} ${reminder.unit || 'mcg'}` : null;

  if (isLogged) {
    return (
      <div className="flex items-start gap-3 px-4 py-4 rounded-2xl bg-teal-500/10 border border-teal-500/20">
        <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />

        <div className="flex-1 min-w-0">
          <p
            className="text-sm font-semibold text-teal-300"
            style={{ lineHeight: '1.4', wordBreak: 'break-word' }}
          >
            {reminder.peptide_name}
          </p>
          {(timeStr || doseStr) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
              {timeStr && (
                <span className="flex items-center gap-1 text-xs text-teal-500" style={{ lineHeight: '1.5' }}>
                  <Clock className="w-3 h-3 shrink-0" />
                  {timeStr}
                </span>
              )}
              {doseStr && (
                <span className="flex items-center gap-1 text-xs text-teal-500" style={{ lineHeight: '1.5' }}>
                  <Pill className="w-3 h-3 shrink-0" />
                  {doseStr}
                </span>
              )}
            </div>
          )}
        </div>

        <span className="text-xs font-semibold text-teal-400 shrink-0 whitespace-nowrap mt-0.5 px-2 py-1 bg-teal-500/15 rounded-lg">
          Logged ✓
        </span>
      </div>
    );
  }

  return (
    <Link
      to={createPageUrl('LogPeptide')}
      className="flex items-start gap-3 px-4 py-4 rounded-2xl bg-violet-500/10 hover:bg-violet-500/18 active:bg-violet-500/25 transition-colors group border border-violet-500/15 hover:border-violet-500/35"
    >
      <Circle className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />

      <div className="flex-1 min-w-0">
        <p
          className="text-sm font-semibold text-violet-200"
          style={{ lineHeight: '1.4', wordBreak: 'break-word' }}
        >
          {reminder.peptide_name}
        </p>
        {(timeStr || doseStr) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
            {timeStr && (
              <span className="flex items-center gap-1 text-xs text-violet-400" style={{ lineHeight: '1.5' }}>
                <Clock className="w-3 h-3 shrink-0" />
                {timeStr}
              </span>
            )}
            {doseStr && (
              <span className="flex items-center gap-1 text-xs text-violet-400" style={{ lineHeight: '1.5' }}>
                <Pill className="w-3 h-3 shrink-0" />
                {doseStr}
              </span>
            )}
          </div>
        )}
      </div>

      <span className="flex items-center gap-1 text-xs font-semibold text-violet-400 shrink-0 whitespace-nowrap mt-0.5 px-2 py-1 bg-violet-500/15 rounded-lg group-hover:bg-violet-500/25 transition-colors">
        Log <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
      </span>
    </Link>
  );
}

export default function TodayCycleSchedule({ reminders = [], peptideLogs = [] }) {
  const todayDayName = DAY_NAMES[new Date().getDay()];
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const todayReminders = reminders
    .filter(r => r.is_active !== false)
    .filter(r => !r.days || r.days.length === 0 || r.days.includes(todayDayName))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  const loggedTodayNames = new Set(
    peptideLogs
      .filter(l => l.date?.slice(0, 10) === todayStr && l.status === 'logged')
      .map(l => l.peptide_name?.toLowerCase())
  );

  if (todayReminders.length === 0) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 px-5 py-5">
        <h2 className="text-base font-semibold text-slate-200" style={{ lineHeight: '1.4' }}>
          Today's Cycle Schedule
        </h2>
        <p className="text-sm text-slate-500 mt-1" style={{ lineHeight: '1.6' }}>
          No peptides scheduled today — enjoy the recovery.
        </p>
      </div>
    );
  }

  const doneCount = todayReminders.filter(r => loggedTodayNames.has(r.peptide_name?.toLowerCase())).length;
  const allLogged = doneCount === todayReminders.length;

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-5 pt-5 pb-4 flex items-start justify-between gap-3 border-b border-slate-800">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-200" style={{ lineHeight: '1.4' }}>
            Today's Cycle Schedule
          </h2>
          <p className="text-xs text-slate-500 mt-1" style={{ lineHeight: '1.5' }}>
            {allLogged ? 'All doses logged — amazing work!' : `${doneCount} of ${todayReminders.length} logged`}
          </p>
        </div>
        {allLogged ? (
          <span className="flex items-center gap-1.5 text-xs bg-teal-500/10 text-teal-400 font-semibold px-3 py-1.5 rounded-full border border-teal-500/30 shrink-0 whitespace-nowrap">
            <PartyPopper className="w-3.5 h-3.5 shrink-0" /> All done
          </span>
        ) : (
          <span className="text-xs text-slate-500 font-medium shrink-0 whitespace-nowrap bg-slate-800 px-2.5 py-1.5 rounded-full">
            {doneCount}/{todayReminders.length}
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-slate-800">
        <div
          className="h-full bg-gradient-to-r from-violet-500 to-teal-400 transition-all duration-500 rounded-full"
          style={{ width: `${(doneCount / todayReminders.length) * 100}%` }}
        />
      </div>

      {/* Dose rows */}
      <div className="px-4 sm:px-5 py-4 flex flex-col gap-3">
        {todayReminders.map(reminder => (
          <DoseRow
            key={reminder.id}
            reminder={reminder}
            isLogged={loggedTodayNames.has(reminder.peptide_name?.toLowerCase())}
          />
        ))}
      </div>
    </div>
  );
}