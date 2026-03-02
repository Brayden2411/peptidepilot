import React from 'react';
import { subDays } from 'date-fns';
import { Pill, TrendingUp, AlertCircle, Award } from 'lucide-react';

export default function TopPeptideUsage({ peptideLogs }) {
  const now = new Date();
  const thirtyDaysAgo = subDays(now, 30);
  const prevThirty = subDays(now, 60);

  const stats = React.useMemo(() => {
    const monthly = peptideLogs.filter(l => l.status === 'logged' && new Date(l.date) >= thirtyDaysAgo);
    const prevMonth = peptideLogs.filter(l => l.status === 'logged' && new Date(l.date) >= prevThirty && new Date(l.date) < thirtyDaysAgo);

    // Usage counts this month
    const countMap = {};
    monthly.forEach(l => { countMap[l.peptide_name] = (countMap[l.peptide_name] || 0) + 1; });
    const ranked = Object.entries(countMap).sort((a, b) => b[1] - a[1]);

    // Most improved consistency (prev vs current unique days)
    const curDayMap = {};
    monthly.forEach(l => { if (!curDayMap[l.peptide_name]) curDayMap[l.peptide_name] = new Set(); curDayMap[l.peptide_name].add(l.date); });
    const prevDayMap = {};
    prevMonth.forEach(l => { if (!prevDayMap[l.peptide_name]) prevDayMap[l.peptide_name] = new Set(); prevDayMap[l.peptide_name].add(l.date); });

    let mostImproved = null;
    let bestGain = 0;
    Object.keys(curDayMap).forEach(name => {
      const gain = (curDayMap[name]?.size || 0) - (prevDayMap[name]?.size || 0);
      if (gain > bestGain) { bestGain = gain; mostImproved = name; }
    });

    // Most skipped
    const missedMap = {};
    peptideLogs.filter(l => l.status === 'missed' && new Date(l.date) >= thirtyDaysAgo)
      .forEach(l => { missedMap[l.peptide_name] = (missedMap[l.peptide_name] || 0) + 1; });
    const mostSkipped = Object.entries(missedMap).sort((a, b) => b[1] - a[1])[0];

    return { ranked, mostImproved, bestGain, mostSkipped };
  }, [peptideLogs]);

  if (stats.ranked.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-200 mb-1">Top Peptide Usage</h2>
        <p className="text-sm text-slate-500 text-center py-6">No logs yet this month.</p>
      </div>
    );
  }

  const RANK_ICONS = ['🥇', '🥈', '🥉'];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Top Peptide Usage</h2>
      <p className="text-sm text-slate-400 mb-5">Ranked by doses taken this month</p>

      {/* Ranked list */}
      <div className="space-y-2 mb-5">
        {stats.ranked.map(([name, count], i) => (
          <div key={name} className="bg-slate-800 rounded-xl px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-lg w-6 text-center">{RANK_ICONS[i] ?? <span className="text-slate-500 text-sm font-bold">{i + 1}</span>}</span>
              <span className="text-sm font-semibold text-teal-400">{name}</span>
            </div>
            <span className="text-sm text-slate-300 font-medium">{count} dose{count !== 1 ? 's' : ''}</span>
          </div>
        ))}
      </div>

      {/* Highlights */}
      <div className="space-y-2">
        {stats.mostImproved && (
          <div className="flex items-center gap-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl px-4 py-3">
            <TrendingUp className="w-4 h-4 text-emerald-300 shrink-0" />
            <div>
              <p className="text-xs text-slate-500">Most Improved Consistency</p>
              <p className="text-sm text-emerald-300 font-medium">{stats.mostImproved} <span className="text-slate-400 font-normal">+{stats.bestGain} more days vs last month</span></p>
            </div>
          </div>
        )}
        {stats.mostSkipped && (
          <div className="flex items-center gap-3 bg-red-500/5 border border-red-500/10 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <div>
              <p className="text-xs text-slate-500">Most Skipped</p>
              <p className="text-sm text-red-400 font-medium">{stats.mostSkipped[0]} <span className="text-slate-400 font-normal">{stats.mostSkipped[1]} missed doses this month</span></p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}