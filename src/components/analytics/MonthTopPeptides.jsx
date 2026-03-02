import React from 'react';
import { TrendingUp, AlertCircle } from 'lucide-react';

const RANK_ICONS = ['🥇', '🥈', '🥉'];

export default function MonthTopPeptides({ peptideLogs }) {
  const stats = React.useMemo(() => {
    const logged = peptideLogs.filter(l => l.status === 'logged');
    const countMap = {};
    logged.forEach(l => { countMap[l.peptide_name] = (countMap[l.peptide_name] || 0) + 1; });
    const ranked = Object.entries(countMap).sort((a, b) => b[1] - a[1]);

    const dayMap = {};
    logged.forEach(l => {
      if (!dayMap[l.peptide_name]) dayMap[l.peptide_name] = new Set();
      dayMap[l.peptide_name].add(l.date);
    });
    const mostConsistent = Object.entries(dayMap).sort((a, b) => b[1].size - a[1].size)[0];

    const missedMap = {};
    peptideLogs.filter(l => l.status === 'missed').forEach(l => { missedMap[l.peptide_name] = (missedMap[l.peptide_name] || 0) + 1; });
    const mostSkipped = Object.entries(missedMap).sort((a, b) => b[1] - a[1])[0];

    return { ranked, mostConsistent, mostSkipped };
  }, [peptideLogs]);

  if (stats.ranked.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-200 mb-1">Top Peptide Usage</h2>
        <p className="text-sm text-slate-500 text-center py-4">No logs this month.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Top Peptide Usage</h2>
      <p className="text-sm text-slate-400 mb-5">Ranked by doses this month</p>

      <div className="space-y-2 mb-5">
        {stats.ranked.map(([name, count], i) => (
          <div key={name} className="bg-slate-800 rounded-xl px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-lg w-6 text-center">{RANK_ICONS[i] || <span className="text-slate-500 text-sm font-bold">{i + 1}</span>}</span>
              <span className="text-sm font-semibold text-teal-400">{name}</span>
            </div>
            <span className="text-sm text-slate-300 font-medium">{count} dose{count !== 1 ? 's' : ''}</span>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        {stats.mostConsistent && (
          <div className="flex items-center gap-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl px-4 py-3">
            <TrendingUp className="w-4 h-4 text-emerald-300 shrink-0" />
            <div>
              <p className="text-xs text-slate-500">Most Consistent</p>
              <p className="text-sm text-emerald-300 font-medium">
                {stats.mostConsistent[0]} <span className="text-slate-400 font-normal">· {stats.mostConsistent[1].size} unique days</span>
              </p>
            </div>
          </div>
        )}
        {stats.mostSkipped && (
          <div className="flex items-center gap-3 bg-red-500/5 border border-red-500/10 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <div>
              <p className="text-xs text-slate-500">Most Skipped</p>
              <p className="text-sm text-red-400 font-medium">
                {stats.mostSkipped[0]} <span className="text-slate-400 font-normal">· {stats.mostSkipped[1]} missed</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}