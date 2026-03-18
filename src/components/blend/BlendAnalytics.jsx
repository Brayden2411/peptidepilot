/**
 * BlendAnalytics — shows blend usage frequency, streaks, missed doses,
 * and individual peptide breakdown. Drop this into the Analytics page.
 */
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { format, subDays, parseISO, differenceInDays } from 'date-fns';
import { Layers, TrendingUp, AlertCircle, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

const TAG_COLORS = {
  Recovery: 'bg-emerald-500/20 text-emerald-400',
  Sleep: 'bg-indigo-500/20 text-indigo-400',
  Performance: 'bg-orange-500/20 text-orange-400',
  Longevity: 'bg-pink-500/20 text-pink-400',
  'Fat Loss': 'bg-amber-500/20 text-amber-400',
  'Muscle Gain': 'bg-red-500/20 text-red-400',
};

function calcStreak(logs) {
  if (!logs.length) return 0;
  const sortedDates = [...new Set(logs.map(l => l.date))].sort().reverse();
  let streak = 0;
  let cursor = format(new Date(), 'yyyy-MM-dd');
  for (const d of sortedDates) {
    const diff = differenceInDays(parseISO(cursor), parseISO(d));
    if (diff <= 1) { streak++; cursor = d; }
    else break;
  }
  return streak;
}

export default function BlendAnalytics() {
  const { data: blendLogs = [], isLoading } = useQuery({
    queryKey: ['blendLogs'],
    queryFn: () => base44.entities.BlendLog.list('-date', 500),
    staleTime: 30_000,
  });

  const { data: blends = [] } = useQuery({
    queryKey: ['blendLibrary'],
    queryFn: () => base44.entities.Blend.list('name', 200),
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
        <p className="text-slate-500 text-sm text-center">Loading blend analytics...</p>
      </div>
    );
  }

  if (blendLogs.length === 0) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 text-center">
        <Layers className="w-8 h-8 text-slate-700 mx-auto mb-2" />
        <p className="text-slate-400 text-sm">No blend logs yet. Log a blend to see analytics.</p>
      </div>
    );
  }

  // Group by blend_name
  const byBlend = {};
  for (const log of blendLogs) {
    const key = log.blend_name || 'Unknown';
    if (!byBlend[key]) byBlend[key] = [];
    byBlend[key].push(log);
  }

  // Aggregate peptide usage across all blend logs
  const peptideCount = {};
  for (const log of blendLogs) {
    for (const p of (log.peptides || [])) {
      peptideCount[p] = (peptideCount[p] || 0) + 1;
    }
  }
  const topPeptides = Object.entries(peptideCount).sort((a, b) => b[1] - a[1]).slice(0, 6);

  const last30 = subDays(new Date(), 30);
  const recentLogs = blendLogs.filter(l => parseISO(l.date) >= last30);
  const missedCount = blendLogs.filter(l => l.status === 'missed').length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Layers className="w-4 h-4 text-teal-400" />
        <h2 className="text-slate-200 font-semibold">Blend Analytics</h2>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-teal-400">{blendLogs.length}</p>
          <p className="text-xs text-slate-500 mt-1">Total Logged</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-violet-400">{recentLogs.length}</p>
          <p className="text-xs text-slate-500 mt-1">Last 30 Days</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-red-400">{missedCount}</p>
          <p className="text-xs text-slate-500 mt-1">Missed Doses</p>
        </div>
      </div>

      {/* Per-blend breakdown */}
      <div className="space-y-3">
        {Object.entries(byBlend).sort((a, b) => b[1].length - a[1].length).map(([blendName, logs]) => {
          const blend = blends.find(b => b.name === blendName);
          const streak = calcStreak(logs);
          const missed = logs.filter(l => l.status === 'missed').length;
          const tag = blend?.tags?.[0];
          return (
            <div key={blendName} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-teal-500/10 flex items-center justify-center">
                    <Layers className="w-3.5 h-3.5 text-teal-400" />
                  </div>
                  <span className="font-semibold text-slate-200 text-sm">{blendName}</span>
                  {tag && (
                    <span className={cn('text-xs px-2 py-0.5 rounded-full', TAG_COLORS[tag] || 'bg-slate-700 text-slate-400')}>
                      {tag}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-xs text-amber-400">
                  <Flame className="w-3 h-3" />
                  <span>{streak}d streak</span>
                </div>
              </div>

              {(blend?.peptides || logs[0]?.peptides) && (
                <p className="text-xs text-slate-500 mb-3 pl-9">
                  {(blend?.peptides || logs[0]?.peptides).join(' • ')}
                </p>
              )}

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-800 rounded-lg p-2">
                  <p className="text-base font-bold text-teal-400">{logs.length}</p>
                  <p className="text-xs text-slate-500">Logged</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-2">
                  <p className="text-base font-bold text-amber-400">{streak}</p>
                  <p className="text-xs text-slate-500">Streak</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-2">
                  <p className="text-base font-bold text-red-400">{missed}</p>
                  <p className="text-xs text-slate-500">Missed</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Peptide breakdown */}
      {topPeptides.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-violet-400" />
            <p className="text-slate-300 font-semibold text-sm">Top Peptides via Blends</p>
          </div>
          <div className="space-y-2">
            {topPeptides.map(([name, count], idx) => {
              const maxCount = topPeptides[0]?.[1] || 1;
              const pct = Math.round((count / maxCount) * 100);
              return (
                <div key={name}>
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>{name}</span>
                    <span>{count} doses</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-500 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}