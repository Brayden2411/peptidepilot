import React, { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ChevronDown, ChevronUp } from 'lucide-react';

const METRICS = [
  { key: 'sleep_quality', label: 'Sleep' },
  { key: 'energy_level', label: 'Energy' },
  { key: 'mood', label: 'Mood' },
  { key: 'stress', label: 'Stress', invert: true },
  { key: 'recovery', label: 'Recovery' },
  { key: 'hydration', label: 'Hydration' },
  { key: 'metabolism', label: 'Metabolism' },
];

function getMoodDot(log) {
  const vals = [log.sleep_quality, log.energy_level, log.mood, log.recovery].filter(Boolean);
  if (!vals.length) return 'bg-slate-600';
  const a = vals.reduce((x, y) => x + y, 0) / vals.length;
  if (a >= 7) return 'bg-emerald-300';
  if (a >= 5) return 'bg-yellow-400';
  return 'bg-red-400';
}

function getSummary(log) {
  if ((log.energy_level || 0) >= 8 && (log.mood || 0) >= 8) return 'Felt great';
  if ((log.sleep_quality || 0) <= 4) return 'Low sleep night';
  if ((log.stress || 0) >= 8) return 'High stress day';
  if ((log.energy_level || 0) <= 4) return 'Low energy day';
  if ((log.recovery || 0) >= 8) return 'Strong recovery';
  if ((log.mood || 0) >= 7) return 'Good day overall';
  return 'Regular day';
}

function ScorePip({ value, invert }) {
  if (value == null) return <span className="text-slate-600 text-xs">—</span>;
  const eff = invert ? 11 - value : value;
  const color = eff >= 7 ? 'text-emerald-300' : eff >= 5 ? 'text-yellow-400' : 'text-red-400';
  return <span className={`text-sm font-bold ${color}`}>{value}</span>;
}

export default function MonthWellnessHistory({ wellnessLogs }) {
  const [expanded, setExpanded] = useState(false);
  const sorted = [...wellnessLogs].sort((a, b) => new Date(b.date) - new Date(a.date));
  const visible = expanded ? sorted : sorted.slice(0, 10);

  if (sorted.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-200 mb-1">Wellness Log History</h2>
        <p className="text-sm text-slate-500 text-center py-4">No wellness logs this month.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Wellness Log History</h2>
      <p className="text-sm text-slate-400 mb-5">Daily check-in journal</p>

      <div className="space-y-3">
        {visible.map(log => (
          <div key={log.id || log.date} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${getMoodDot(log)}`} />
                <p className="text-sm font-semibold text-slate-200">{format(parseISO(log.date), 'EEE, MMM d')}</p>
              </div>
              <p className="text-xs text-slate-500 italic">{getSummary(log)}</p>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {METRICS.map(m => (
                <div key={m.key} className="flex flex-col items-center">
                  <ScorePip value={log[m.key]} invert={m.invert} />
                  <p className="text-[10px] text-slate-500 mt-0.5">{m.label}</p>
                </div>
              ))}
            </div>
            {log.notes && <p className="text-xs text-slate-500 mt-3 italic border-t border-slate-700 pt-2">"{log.notes}"</p>}
          </div>
        ))}
      </div>

      {sorted.length > 10 && (
        <button onClick={() => setExpanded(e => !e)} className="mt-4 w-full flex items-center justify-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors py-2">
          {expanded ? <><ChevronUp className="w-3.5 h-3.5" />Show less</> : <><ChevronDown className="w-3.5 h-3.5" />Show {sorted.length - 10} more</>}
        </button>
      )}
    </div>
  );
}