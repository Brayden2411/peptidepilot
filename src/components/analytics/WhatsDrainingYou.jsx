import React from 'react';
import { subDays } from 'date-fns';
import { Moon, Brain, Pill, Droplets } from 'lucide-react';

export default function WhatsDrainingYou({ peptideLogs, wellnessLogs }) {
  const now = new Date();
  const last7 = subDays(now, 7);

  const drains = React.useMemo(() => {
    const items = [];
    const recentWellness = wellnessLogs.filter(l => new Date(l.date) >= last7);

    const avgSleep = recentWellness.length
      ? recentWellness.reduce((a, b) => a + (b.sleep_quality || 0), 0) / recentWellness.length
      : null;
    if (avgSleep != null && avgSleep < 5.5) {
      items.push({ icon: Moon, label: 'Low sleep quality', sub: `Averaging ${avgSleep.toFixed(1)}/10 — rest matters`, color: 'text-red-400', bg: 'bg-red-500/10' });
    }

    const avgStress = recentWellness.length
      ? recentWellness.reduce((a, b) => a + (b.stress || 0), 0) / recentWellness.length
      : null;
    if (avgStress != null && avgStress > 6.5) {
      items.push({ icon: Brain, label: 'Elevated stress levels', sub: `Avg ${avgStress.toFixed(1)}/10 — take it easy`, color: 'text-red-400', bg: 'bg-red-500/10' });
    }

    const avgHydration = recentWellness.length
      ? recentWellness.reduce((a, b) => a + (b.hydration || 0), 0) / recentWellness.length
      : null;
    if (avgHydration != null && avgHydration < 5) {
      items.push({ icon: Droplets, label: 'Low hydration', sub: `Avg ${avgHydration.toFixed(1)}/10 — try to drink more`, color: 'text-red-400', bg: 'bg-red-500/10' });
    }

    // Missed doses
    const recentScheduled = peptideLogs.filter(l => new Date(l.date) >= last7 && l.status === 'missed');
    if (recentScheduled.length >= 2) {
      items.push({ icon: Pill, label: 'Missed peptide doses', sub: `${recentScheduled.length} missed this week — try to stay consistent`, color: 'text-red-400', bg: 'bg-red-500/10' });
    }

    return items;
  }, [peptideLogs, wellnessLogs]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">What's Been Draining You</h2>
      <p className="text-sm text-slate-400 mb-5">A gentle heads-up — no judgment here</p>

      {drains.length === 0 ? (
        <div className="bg-slate-800 rounded-xl px-4 py-5 text-center">
          <p className="text-sm text-emerald-300 font-medium">Nothing major standing out 🙌</p>
          <p className="text-xs text-slate-500 mt-1">You're doing well across the board this week.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {drains.map((item, i) => (
            <div key={i} className={`flex items-center gap-3 ${item.bg} border border-red-500/10 rounded-xl px-4 py-3`}>
              <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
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