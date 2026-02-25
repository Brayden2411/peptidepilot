import React from 'react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function CycleProgressBar({ cycles = [], peptideLogs = [] }) {
  const activeCycles = cycles.filter(c => c.status === 'active' || c.status === 'paused');

  if (activeCycles.length === 0) return null;

  // Aggregate across all active cycles
  const totalScheduled = activeCycles.reduce((sum, cycle) => {
    const logs = peptideLogs.filter(l => l.cycle_id === cycle.id && l.status !== 'canceled');
    return sum + logs.length;
  }, 0);

  const totalLogged = activeCycles.reduce((sum, cycle) => {
    const logs = peptideLogs.filter(l => l.cycle_id === cycle.id && l.status === 'logged');
    return sum + logs.length;
  }, 0);

  const pct = totalScheduled === 0 ? 0 : Math.min(100, Math.round((totalLogged / totalScheduled) * 100));
  const color = pct >= 80 ? 'bg-teal-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500';
  const label = pct >= 80 ? 'Great consistency!' : pct >= 50 ? 'Keep it up' : 'Falling behind';

  return (
    <div className="mb-5">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-slate-400">
          Overall Progress · {activeCycles.length} cycle{activeCycles.length > 1 ? 's' : ''}
        </span>
        <span className="text-xs font-bold text-white">{pct}% <span className="text-slate-500 font-normal">· {label}</span></span>
      </div>
      <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full transition-all duration-700', color)} style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-[10px] text-slate-600">{totalLogged} doses logged</span>
        <span className="text-[10px] text-slate-600">{totalScheduled} total scheduled</span>
      </div>

      {/* Per-cycle breakdown if multiple */}
      {activeCycles.length > 1 && (
        <div className="mt-2 space-y-1.5">
          {activeCycles.map(cycle => {
            const logs = peptideLogs.filter(l => l.cycle_id === cycle.id && l.status !== 'canceled');
            const logged = peptideLogs.filter(l => l.cycle_id === cycle.id && l.status === 'logged').length;
            const total = logs.length;
            const p = total === 0 ? 0 : Math.round((logged / total) * 100);
            const c = p >= 80 ? 'bg-teal-500' : p >= 50 ? 'bg-amber-500' : 'bg-rose-500';
            return (
              <div key={cycle.id}>
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[10px] text-slate-400">{cycle.peptide_name}</span>
                  <span className="text-[10px] text-white">{logged}/{total} · {p}%</span>
                </div>
                <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div className={cn('h-full rounded-full transition-all', c)} style={{ width: `${p}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}