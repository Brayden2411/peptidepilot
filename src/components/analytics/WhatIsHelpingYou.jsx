import React from 'react';
import { differenceInDays, parseISO, subDays } from 'date-fns';
import { Pill, Moon, Droplets, TrendingUp } from 'lucide-react';

export default function WhatIsHelpingYou({ peptideLogs, wellnessLogs }) {
  const now = new Date();
  const last7 = subDays(now, 7);

  const contributors = React.useMemo(() => {
    const items = [];

    // Top peptide by consistency this week
    const recentPeptides = peptideLogs.filter(l => l.status === 'logged' && new Date(l.date) >= last7);
    const peptideCount = {};
    recentPeptides.forEach(l => { peptideCount[l.peptide_name] = (peptideCount[l.peptide_name] || 0) + 1; });
    const topPeptide = Object.entries(peptideCount).sort((a, b) => b[1] - a[1])[0];
    if (topPeptide) {
      items.push({ icon: Pill, label: topPeptide[0], sub: `${topPeptide[1]} doses this week`, color: 'text-teal-400' });
    }

    // Sleep
    const recentWellness = wellnessLogs.filter(l => new Date(l.date) >= last7);
    const avgSleep = recentWellness.length
      ? recentWellness.reduce((a, b) => a + (b.sleep_quality || 0), 0) / recentWellness.length
      : 0;
    if (avgSleep >= 6.5) {
      items.push({ icon: Moon, label: 'Sleep Quality', sub: `Avg ${avgSleep.toFixed(1)}/10 this week`, color: 'text-emerald-300' });
    }

    // Hydration
    const avgHydration = recentWellness.length
      ? recentWellness.reduce((a, b) => a + (b.hydration || 0), 0) / recentWellness.length
      : 0;
    if (avgHydration >= 6) {
      items.push({ icon: Droplets, label: 'Hydration', sub: `Avg ${avgHydration.toFixed(1)}/10 this week`, color: 'text-emerald-300' });
    }

    // Peptide streak
    const allDates = [...new Set(recentPeptides.map(l => l.date))].sort((a, b) => new Date(b) - new Date(a));
    let streak = 0;
    for (let i = 0; i < allDates.length; i++) {
      const daysDiff = differenceInDays(now, new Date(allDates[i]));
      if (daysDiff === i) streak++;
      else break;
    }
    if (streak >= 3) {
      items.push({ icon: TrendingUp, label: 'Consistency Streak', sub: `${streak}-day streak going`, color: 'text-emerald-300' });
    }

    return items.slice(0, 3);
  }, [peptideLogs, wellnessLogs]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">What's Helping You Most</h2>
      <p className="text-sm text-slate-400 mb-5">Top contributors to feeling better this week</p>

      {contributors.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-4">Keep logging to see what's making the difference.</p>
      ) : (
        <div className="space-y-3">
          {contributors.map((item, i) => (
            <div key={i} className="flex items-center gap-3 bg-slate-800 rounded-xl px-4 py-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                <item.icon className={`w-4 h-4 ${item.color}`} />
              </div>
              <div>
                <p className={`text-sm font-medium ${item.color}`}>{item.label}</p>
                <p className="text-xs text-slate-500">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}