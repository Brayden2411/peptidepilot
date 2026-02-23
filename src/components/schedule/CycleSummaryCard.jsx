import React from 'react';
import { format, differenceInDays, parseISO } from 'date-fns';
import { Calendar, Zap, TrendingUp, Plus, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function CycleSummaryCard({ cycles, peptideLogs, onStartCycle }) {
  const today = new Date();
  const activeCycle = cycles.find(c => c.status === 'active');

  if (!activeCycle) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center mb-6">
        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mx-auto mb-3">
          <Calendar className="w-6 h-6 text-slate-500" />
        </div>
        <h3 className="text-white font-semibold mb-1">No Active Cycle</h3>
        <p className="text-slate-400 text-sm mb-4">Build your first peptide cycle to start tracking progress.</p>
        <Button
          onClick={onStartCycle}
          className="bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 rounded-xl"
        >
          <Plus className="w-4 h-4 mr-2" />
          Start Your First Cycle
        </Button>
      </div>
    );
  }

  const startDate = parseISO(activeCycle.start_date);
  const endDate = parseISO(activeCycle.end_date);
  const totalDays = differenceInDays(endDate, startDate) + 1;
  const daysElapsed = Math.min(totalDays, Math.max(0, differenceInDays(today, startDate) + 1));
  const pct = Math.round((daysElapsed / totalDays) * 100);

  // Next dose calculation
  const freqLabel = {
    daily: 'Daily',
    weekly: 'Weekly',
    every_other_day: 'Every Other Day',
    custom: `Every ${activeCycle.custom_every_days || 2} Days`
  }[activeCycle.frequency] || activeCycle.frequency;

  const color = pct >= 80 ? 'bg-teal-500' : pct >= 50 ? 'bg-amber-500' : 'bg-violet-500';

  return (
    <div className="bg-slate-900 border border-teal-500/30 rounded-2xl p-5 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center">
          <TrendingUp className="w-4 h-4 text-teal-400" />
        </div>
        <h3 className="text-white font-semibold">Current Cycle</h3>
        <span className="ml-auto text-xs bg-teal-500/20 text-teal-400 px-2 py-0.5 rounded-full font-medium">Active</span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs text-slate-500 mb-0.5">Peptide</p>
          <p className="text-white font-medium text-sm">{activeCycle.peptide_name}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 mb-0.5">Duration</p>
          <p className="text-white font-medium text-sm">{activeCycle.cycle_length_weeks} weeks</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 mb-0.5">Frequency</p>
          <p className="text-white font-medium text-sm">{freqLabel}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 mb-0.5">Dose</p>
          <p className="text-white font-medium text-sm">{activeCycle.dosage} {activeCycle.unit}</p>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-400">{format(startDate, 'MMM d')} → {format(endDate, 'MMM d, yyyy')}</span>
          <span className="text-white font-semibold">{pct}% Complete</span>
        </div>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <div className={cn('h-full rounded-full transition-all duration-700', color)} style={{ width: `${pct}%` }} />
        </div>
      </div>

      {activeCycle.time && (
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Zap className="w-3.5 h-3.5 text-teal-400" />
          Next dose at {activeCycle.time}
        </div>
      )}
    </div>
  );
}