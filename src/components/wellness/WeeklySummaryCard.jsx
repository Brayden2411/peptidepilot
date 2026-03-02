import React from 'react';
import { cn } from '@/lib/utils';
import { Star, ThumbsDown, TrendingUp, TrendingDown, Pill } from 'lucide-react';

function StatCell({ label, value, suffix = '', accent = false }) {
  return (
    <div className="bg-slate-50 rounded-xl px-4 py-3 text-center">
      <p className={cn('text-xl font-bold', accent ? 'text-violet-700' : 'text-slate-900')}>
        {value != null
          ? (typeof value === 'number' && !Number.isInteger(value) ? value.toFixed(1) : value)
          : '—'}
        {value != null ? suffix : ''}
      </p>
      <p className="text-xs text-slate-400 mt-0.5 leading-tight">{label}</p>
    </div>
  );
}

export default function WeeklySummaryCard({ weekly }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">7-Day Summary</h3>

      {/* Key stats row */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
        <StatCell label="Avg Score"    value={weekly.avgScore}    suffix="" accent />
        <StatCell label="Days Logged"  value={weekly.daysLogged}  suffix="/7" />
        <StatCell label="Avg Recovery" value={weekly.avgRecovery} suffix="/10" />
        <StatCell label="Avg Energy"   value={weekly.avgEnergy}   suffix="/10" />
        <StatCell label="Avg Sleep"    value={weekly.avgSleep}    suffix="/10" />
        <StatCell label="Avg Mood"     value={weekly.avgMood}     suffix="/10" />
      </div>

      {/* Best/Worst day + peptide adherence */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2.5 flex items-center gap-2">
          <Star className="w-4 h-4 text-emerald-500 shrink-0" />
          <div>
            <p className="text-xs text-emerald-600 font-semibold">Best Day</p>
            <p className="text-sm font-bold text-slate-800">{weekly.bestDay ?? '—'}</p>
          </div>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-xl px-3 py-2.5 flex items-center gap-2">
          <ThumbsDown className="w-4 h-4 text-red-400 shrink-0" />
          <div>
            <p className="text-xs text-red-500 font-semibold">Worst Day</p>
            <p className="text-sm font-bold text-slate-800">{weekly.worstDay ?? '—'}</p>
          </div>
        </div>
        <div className="bg-violet-50 border border-violet-100 rounded-xl px-3 py-2.5 flex items-center gap-2">
          <Pill className="w-4 h-4 text-violet-500 shrink-0" />
          <div>
            <p className="text-xs text-violet-600 font-semibold">Peptide Days</p>
            <p className="text-sm font-bold text-slate-800">{weekly.peptideDays}/7</p>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {weekly.daysLogged === 0 && (
        <p className="text-sm text-slate-400 text-center py-2">
          Complete daily assessments to see your weekly summary.
        </p>
      )}
    </div>
  );
}