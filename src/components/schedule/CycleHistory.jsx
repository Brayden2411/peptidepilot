import React from 'react';
import { format, parseISO, differenceInDays } from 'date-fns';
import { CheckCircle2, Circle, PauseCircle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

const STATUS_CONFIG = {
  active: { label: 'Active', icon: Circle, color: 'text-teal-400', bg: 'bg-teal-500/10' },
  completed: { label: 'Completed', icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  paused: { label: 'Paused', icon: PauseCircle, color: 'text-amber-400', bg: 'bg-amber-500/10' },
};

export default function CycleHistory({ cycles, peptideLogs }) {
  const pastCycles = cycles.filter(c => c.status !== 'active').sort(
    (a, b) => new Date(b.start_date) - new Date(a.start_date)
  );

  if (pastCycles.length === 0) return null;

  return (
    <div className="mt-8">
      <h2 className="text-white font-semibold mb-3 flex items-center gap-2">
        <Clock className="w-4 h-4 text-slate-400" />
        Past Cycles
      </h2>
      <div className="space-y-3">
        {pastCycles.map(cycle => {
          const cfg = STATUS_CONFIG[cycle.status] || STATUS_CONFIG.completed;
          const Icon = cfg.icon;

          const start = parseISO(cycle.start_date);
          const end = cycle.end_date ? parseISO(cycle.end_date) : null;
          const durationDays = end ? differenceInDays(end, start) + 1 : null;

          // Count logs for this cycle
          const dosesLogged = peptideLogs.filter(l => {
            if (l.peptide_name !== cycle.peptide_name) return false;
            if (!l.date) return false;
            const d = parseISO(l.date);
            return d >= start && (!end || d <= end);
          }).length;

          // Calculate completion %
          const totalExpected = cycle.total_doses_logged || dosesLogged;

          return (
            <div key={cycle.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-white font-medium text-sm">{cycle.peptide_name}</h3>
                    <span className={cn('inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium', cfg.bg, cfg.color)}>
                      <Icon className="w-3 h-3" />
                      {cfg.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {format(start, 'MMM d, yyyy')}
                    {end ? ` → ${format(end, 'MMM d, yyyy')}` : ''}
                    {durationDays ? ` · ${cycle.cycle_length_weeks}w` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-white font-semibold text-sm">{dosesLogged}</p>
                  <p className="text-xs text-slate-500">doses logged</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}