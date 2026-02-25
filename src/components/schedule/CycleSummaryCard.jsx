import React, { useState } from 'react';
import { format, differenceInDays, parseISO } from 'date-fns';
import { Calendar, Zap, TrendingUp, Plus, Pause, Play, Square, RotateCcw, Edit2, AlertTriangle, Crown, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function CycleSummaryCard({
  cycles, peptideLogs, onStartCycle,
  onEditCycle, onEndCycle, onPauseCycle, onResumeCycle, onRestartCycle, onDeleteCycle
}) {
  const today = new Date();
  const activeCycle = cycles.find(c => c.status === 'active');
  const pausedCycle = cycles.find(c => c.status === 'paused');
  const recentEndedCycle = cycles.find(c => c.status === 'ended' || c.status === 'completed');

  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const cycle = activeCycle || pausedCycle;

  // ─── No active/paused cycle ───────────────────────────────────────────────
  const hasPastCycles = cycles.some(c => c.status === 'ended' || c.status === 'completed');
  const startButtonLabel = hasPastCycles ? 'Start a Cycle' : 'Start Your First Cycle';

  if (!cycle) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center mb-6">
        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mx-auto mb-3">
          <Calendar className="w-6 h-6 text-slate-500" />
        </div>
        <h3 className="text-white font-semibold mb-1">No Active Cycle</h3>
        <p className="text-slate-400 text-sm mb-4">Build your first peptide cycle to start tracking progress.</p>
        <div className="flex flex-col gap-2 items-center">
          <Button onClick={onStartCycle}
            className="bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 rounded-xl">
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

  const isPaused = cycle.status === 'paused';
  const startDate = parseISO(cycle.start_date);
  const endDate = parseISO(cycle.end_date);

  // Real-time dose-based progress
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
      "border rounded-2xl p-5 mb-6",
      isPaused ? "bg-slate-900 border-amber-500/30" : "bg-slate-900 border-teal-500/30"
    )}>
      <div className="flex items-center gap-2 mb-4">
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center",
          isPaused ? "bg-amber-500/20" : "bg-teal-500/20")}>
          {isPaused
            ? <Pause className="w-4 h-4 text-amber-400" />
            : <TrendingUp className="w-4 h-4 text-teal-400" />}
        </div>
        <h3 className="text-white font-semibold">Current Cycle</h3>
        <span className={cn("ml-auto text-xs px-2 py-0.5 rounded-full font-medium",
          isPaused ? "bg-amber-500/20 text-amber-400" : "bg-teal-500/20 text-teal-400")}>
          {isPaused ? 'Paused' : 'Active'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs text-slate-500 mb-0.5">Peptide</p>
          <p className="text-white font-medium text-sm">{cycle.peptide_name}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 mb-0.5">Duration</p>
          <p className="text-white font-medium text-sm">{cycle.cycle_length_weeks} weeks</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 mb-0.5">Frequency</p>
          <p className="text-white font-medium text-sm">{freqLabel}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 mb-0.5">Dose</p>
          <p className="text-white font-medium text-sm">{cycle.dosage} {cycle.unit}</p>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-400">{format(startDate, 'MMM d')} → {format(endDate, 'MMM d, yyyy')}</span>
          <span className="text-white font-semibold">{loggedDoses}/{totalScheduledDoses} doses · {pct}%</span>
        </div>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <div className={cn('h-full rounded-full transition-all duration-700', color)} style={{ width: `${pct}%` }} />
        </div>
      </div>

      {cycle.time && (
        <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-4">
          <Zap className="w-3.5 h-3.5 text-teal-400" />
          Next dose at {cycle.time}
        </div>
      )}

      {/* Action buttons */}
      {!confirmEnd && !confirmDelete ? (
        <div className="flex flex-wrap gap-2">
          {onStartCycle && (
            <Button variant="outline" size="sm" onClick={onStartCycle}
              className="rounded-xl border-teal-700/50 text-teal-400 hover:bg-teal-500/10 text-xs h-8">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Another Cycle
            </Button>
          )}
          {!isPaused && (
            <Button variant="outline" size="sm" onClick={() => onEditCycle?.(cycle)}
              className="rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800 text-xs h-8">
              <Edit2 className="w-3.5 h-3.5 mr-1.5" /> Edit Cycle
            </Button>
          )}
          {!isPaused ? (
            <Button variant="outline" size="sm" onClick={() => onPauseCycle?.(cycle)}
              className="rounded-xl border-amber-700/50 text-amber-400 hover:bg-amber-500/10 text-xs h-8">
              <Pause className="w-3.5 h-3.5 mr-1.5" /> Pause
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => onResumeCycle?.(cycle)}
              className="rounded-xl border-teal-700/50 text-teal-400 hover:bg-teal-500/10 text-xs h-8">
              <Play className="w-3.5 h-3.5 mr-1.5" /> Resume
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setConfirmEnd(true)}
            className="rounded-xl border-red-800/50 text-red-400 hover:bg-red-500/10 text-xs h-8">
            <Square className="w-3.5 h-3.5 mr-1.5" /> End Cycle
          </Button>
          <Button variant="outline" size="sm" onClick={() => setConfirmDelete(true)}
            className="rounded-xl border-red-900/50 text-red-500 hover:bg-red-500/10 text-xs h-8">
            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      ) : confirmEnd ? (
        <div className="bg-red-950/30 border border-red-800/40 rounded-xl p-3">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <p className="text-sm text-red-300 font-medium">End cycle early?</p>
          </div>
          <p className="text-xs text-slate-400 mb-3">All future scheduled doses will be canceled. Past doses will remain intact.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setConfirmEnd(false)}
              className="flex-1 rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800 text-xs h-8">
              Cancel
            </Button>
            <Button size="sm" onClick={() => { onEndCycle?.(cycle); setConfirmEnd(false); }}
              className="flex-1 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs h-8">
              Yes, End Cycle
            </Button>
          </div>
        </div>
      ) : (
        <div className="bg-red-950/50 border border-red-700/50 rounded-xl p-3">
          <div className="flex items-center gap-2 mb-2">
            <Trash2 className="w-4 h-4 text-red-400 shrink-0" />
            <p className="text-sm text-red-300 font-medium">Delete this cycle?</p>
          </div>
          <p className="text-xs text-slate-400 mb-3">This will permanently delete the cycle and ALL associated doses (including logged history) from the calendar. This cannot be undone.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setConfirmDelete(false)}
              className="flex-1 rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800 text-xs h-8">
              Cancel
            </Button>
            <Button size="sm" onClick={() => { onDeleteCycle?.(cycle); setConfirmDelete(false); }}
              className="flex-1 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs h-8">
              Yes, Delete Everything
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}