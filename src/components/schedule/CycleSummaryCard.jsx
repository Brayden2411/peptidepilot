import React, { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Calendar, Zap, TrendingUp, Plus, Pause, Play, Square, RotateCcw, Edit2, AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function SingleCycleCard({ cycle, peptideLogs, onEditCycle, onEndCycle, onPauseCycle, onResumeCycle, onDeleteCycle }) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isPaused = cycle.status === 'paused';
  const startDate = parseISO(cycle.start_date);
  const endDate = parseISO(cycle.end_date);

  const cycleLogs = (peptideLogs || []).filter(l => l.cycle_id === cycle.id);
  const totalScheduledDoses = cycleLogs.filter(l => l.status !== 'canceled').length;
  const loggedDoses = cycleLogs.filter(l => l.status === 'logged').length;
  const pct = totalScheduledDoses > 0 ? Math.round((loggedDoses / totalScheduledDoses) * 100) : 0;

  const freqLabel = {
    daily: 'Daily',
    weekly: 'Weekly',
    every_other_day: 'Every Other Day',
    custom: `Every ${cycle.custom_every_days || 2} Days`
  }[cycle.frequency] || cycle.frequency;

  const color = pct >= 80 ? 'bg-teal-500' : pct >= 50 ? 'bg-amber-500' : 'bg-violet-500';

  return (
    <div className={cn(
      "border rounded-2xl p-4 mb-3",
      isPaused ? "bg-slate-900 border-amber-500/30" : "bg-slate-900 border-teal-500/30"
    )}>
      <div className="flex items-center gap-2 mb-3">
        <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center",
          isPaused ? "bg-amber-500/20" : "bg-teal-500/20")}>
          {isPaused
            ? <Pause className="w-3.5 h-3.5 text-amber-400" />
            : <TrendingUp className="w-3.5 h-3.5 text-teal-400" />}
        </div>
        <span className="text-white font-semibold text-sm">{cycle.peptide_name}</span>
        <span className={cn("ml-auto text-xs px-2 py-0.5 rounded-full font-medium",
          isPaused ? "bg-amber-500/20 text-amber-400" : "bg-teal-500/20 text-teal-400")}>
          {isPaused ? 'Paused' : 'Active'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3 text-xs">
        <div>
          <p className="text-slate-500 mb-0.5">Duration</p>
          <p className="text-white font-medium">{cycle.cycle_length_weeks}w</p>
        </div>
        <div>
          <p className="text-slate-500 mb-0.5">Frequency</p>
          <p className="text-white font-medium">{freqLabel}</p>
        </div>
        <div>
          <p className="text-slate-500 mb-0.5">Dose</p>
          <p className="text-white font-medium">{cycle.dosage} {cycle.unit}</p>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-slate-400">{format(startDate, 'MMM d')} → {format(endDate, 'MMM d')}</span>
          <span className="text-white font-semibold">{loggedDoses}/{totalScheduledDoses} · {pct}%</span>
        </div>
        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div className={cn('h-full rounded-full transition-all duration-700', color)} style={{ width: `${pct}%` }} />
        </div>
      </div>

      {!confirmEnd && !confirmDelete ? (
        <div className="flex flex-wrap gap-1.5">
          {!isPaused && (
            <Button variant="outline" size="sm" onClick={() => onEditCycle?.(cycle)}
              className="rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800 text-xs h-7 px-2.5">
              <Edit2 className="w-3 h-3 mr-1" /> Edit
            </Button>
          )}
          {!isPaused ? (
            <Button variant="outline" size="sm" onClick={() => onPauseCycle?.(cycle)}
              className="rounded-xl border-amber-700/50 text-amber-400 hover:bg-amber-500/10 text-xs h-7 px-2.5">
              <Pause className="w-3 h-3 mr-1" /> Pause
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => onResumeCycle?.(cycle)}
              className="rounded-xl border-teal-700/50 text-teal-400 hover:bg-teal-500/10 text-xs h-7 px-2.5">
              <Play className="w-3 h-3 mr-1" /> Resume
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setConfirmEnd(true)}
            className="rounded-xl border-red-800/50 text-red-400 hover:bg-red-500/10 text-xs h-7 px-2.5">
            <Square className="w-3 h-3 mr-1" /> End
          </Button>
          <Button variant="outline" size="sm" onClick={() => setConfirmDelete(true)}
            className="rounded-xl border-red-900/50 text-red-500 hover:bg-red-500/10 text-xs h-7 px-2.5">
            <Trash2 className="w-3 h-3 mr-1" /> Delete
          </Button>
        </div>
      ) : confirmEnd ? (
        <div className="bg-red-950/30 border border-red-800/40 rounded-xl p-3">
          <p className="text-xs text-red-300 font-medium mb-1">End cycle early?</p>
          <p className="text-xs text-slate-400 mb-2">Future scheduled doses will be canceled.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setConfirmEnd(false)}
              className="flex-1 rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800 text-xs h-7">Cancel</Button>
            <Button size="sm" onClick={() => { onEndCycle?.(cycle); setConfirmEnd(false); }}
              className="flex-1 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs h-7">Yes, End</Button>
          </div>
        </div>
      ) : (
        <div className="bg-red-950/50 border border-red-700/50 rounded-xl p-3">
          <p className="text-xs text-red-300 font-medium mb-1">Delete this cycle?</p>
          <p className="text-xs text-slate-400 mb-2">Permanently removes cycle and ALL associated dose logs.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setConfirmDelete(false)}
              className="flex-1 rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800 text-xs h-7">Cancel</Button>
            <Button size="sm" onClick={() => { onDeleteCycle?.(cycle); setConfirmDelete(false); }}
              className="flex-1 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs h-7">Yes, Delete</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CycleSummaryCard({
  cycles, peptideLogs, onStartCycle,
  onEditCycle, onEndCycle, onPauseCycle, onResumeCycle, onRestartCycle, onDeleteCycle
}) {
  const activeCycles = cycles.filter(c => c.status === 'active' || c.status === 'paused');
  const recentEndedCycle = cycles.find(c => c.status === 'ended' || c.status === 'completed');
  const hasPastCycles = cycles.some(c => c.status === 'ended' || c.status === 'completed');
  const startButtonLabel = activeCycles.length > 0 ? 'Add Another Cycle' : hasPastCycles ? 'Start a Cycle' : 'Start Your First Cycle';

  if (activeCycles.length === 0) {
    return (
      <div className="bg-slate-900 border border-teal-700/40 rounded-2xl p-6 text-center mb-6 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
        <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center mx-auto mb-3">
          <Calendar className="w-6 h-6 text-teal-400" />
        </div>
        <h3 className="text-slate-200 font-semibold mb-1">No Active Cycle</h3>
        <p className="text-slate-400 text-sm mb-4">Build your first peptide cycle to start tracking progress.</p>
        <div className="flex flex-col gap-2 items-center">
          <Button onClick={onStartCycle}
            className="bg-teal-500 hover:bg-teal-600 text-slate-950 rounded-xl shadow-[0_0_12px_rgba(45,212,191,0.35)]">
            <Plus className="w-4 h-4 mr-2" /> {startButtonLabel}
          </Button>
          {recentEndedCycle && onRestartCycle && (
            <Button variant="outline" onClick={() => onRestartCycle(recentEndedCycle)}
              className="rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800 mt-1">
              <RotateCcw className="w-4 h-4 mr-2" /> Restart "{recentEndedCycle.peptide_name}" Cycle
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-slate-200 font-semibold">Active Cycles ({activeCycles.length})</h3>
        <Button size="sm" onClick={onStartCycle}
          className="rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 text-xs h-8 shadow-[0_0_8px_rgba(45,212,191,0.35)]">
          <Plus className="w-3.5 h-3.5 mr-1.5" /> {startButtonLabel}
        </Button>
      </div>
      {activeCycles.map(cycle => (
        <SingleCycleCard
          key={cycle.id}
          cycle={cycle}
          peptideLogs={peptideLogs}
          onEditCycle={onEditCycle}
          onEndCycle={onEndCycle}
          onPauseCycle={onPauseCycle}
          onResumeCycle={onResumeCycle}
          onDeleteCycle={onDeleteCycle}
        />
      ))}
    </div>
  );
}