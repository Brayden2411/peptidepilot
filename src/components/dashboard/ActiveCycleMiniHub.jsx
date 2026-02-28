import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format, addDays, differenceInDays, parseISO } from 'date-fns';
import { Pill, ChevronRight, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

function getNextDoseDate(cycle) {
  const today = new Date();
  const start = parseISO(cycle.start_date);
  const freq = cycle.frequency;

  if (freq === 'daily') return today;
  if (freq === 'every_other_day') {
    const daysSinceStart = differenceInDays(today, start);
    if (daysSinceStart % 2 === 0) return today;
    return addDays(today, 1);
  }
  if (freq === 'weekly') {
    const daysSinceStart = differenceInDays(today, start);
    const rem = daysSinceStart % 7;
    if (rem === 0) return today;
    return addDays(today, 7 - rem);
  }
  if (freq === 'custom' && cycle.custom_every_days) {
    const daysSinceStart = differenceInDays(today, start);
    const rem = daysSinceStart % cycle.custom_every_days;
    if (rem === 0) return today;
    return addDays(today, cycle.custom_every_days - rem);
  }
  return today;
}

export default function ActiveCycleMiniHub({ cycles = [] }) {
  const active = cycles.filter(c => c.status === 'active');

  if (active.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-900">Active Cycles</h2>
        </div>
        <Link to={createPageUrl('Schedule')} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-violet-50 transition-colors group">
          <span className="text-sm text-slate-500">No active cycles — start one</span>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-violet-500 transition-colors" />
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">Active Cycles</h2>
        <Link to={createPageUrl('Schedule')} className="text-xs text-violet-600 hover:text-violet-700 font-medium flex items-center gap-0.5">
          Manage <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="px-5 pb-5 space-y-2">
        {active.slice(0, 3).map((cycle) => {
          const nextDose = getNextDoseDate(cycle);
          const isToday = differenceInDays(nextDose, new Date()) === 0;
          const daysLeft = cycle.end_date ? differenceInDays(parseISO(cycle.end_date), new Date()) : null;
          const totalDays = cycle.end_date ? differenceInDays(parseISO(cycle.end_date), parseISO(cycle.start_date)) : null;
          const elapsed = differenceInDays(new Date(), parseISO(cycle.start_date));
          const progress = totalDays ? Math.min(100, Math.round((elapsed / totalDays) * 100)) : null;

          return (
            <div key={cycle.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0">
                  <Pill className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900 text-sm truncate">{cycle.cycle_name || cycle.peptide_name}</p>
                  <p className="text-xs text-slate-500">{cycle.dosage} {cycle.unit} · {cycle.frequency?.replace('_', ' ')}</p>

                  {/* Next dose */}
                  <div className={cn(
                    'flex items-center gap-1 mt-1.5 text-xs font-medium',
                    isToday ? 'text-violet-600' : 'text-slate-400'
                  )}>
                    <Clock className="w-3 h-3" />
                    {isToday ? 'Next dose: Today' : `Next dose: ${format(nextDose, 'EEE, MMM d')}`}
                    {cycle.time && isToday && ` at ${cycle.time}`}
                  </div>

                  {/* Progress bar */}
                  {progress !== null && (
                    <div className="mt-2">
                      <div className="flex justify-between text-xs text-slate-400 mb-1">
                        <span>Week {Math.ceil(elapsed / 7)} of {cycle.cycle_length_weeks}</span>
                        {daysLeft !== null && <span>{daysLeft}d left</span>}
                      </div>
                      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-violet-500 to-purple-400 rounded-full transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}