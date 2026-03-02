import React from 'react';
import { differenceInDays, parseISO, subDays } from 'date-fns';
import { Moon, Zap, Heart, Activity, Brain } from 'lucide-react';

function avg(logs, key) {
  const vals = logs.map(l => l[key]).filter(v => v != null && v > 0);
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function TrendArrow({ current, previous }) {
  if (current == null || previous == null) return <span className="text-slate-600 text-xs">—</span>;
  const diff = current - previous;
  if (Math.abs(diff) < 0.3) return <span className="text-slate-400 text-xs font-medium">→ Stable</span>;
  if (diff > 0) return <span className="text-emerald-300 text-xs font-medium">↑ Improving</span>;
  if (diff < -1.5) return <span className="text-yellow-400 text-xs font-medium">⚠ Needs attention</span>;
  return <span className="text-red-400 text-xs font-medium">↓ Declining</span>;
}

const METRICS = [
  { key: 'sleep_quality', label: 'Sleep', icon: Moon },
  { key: 'energy_level', label: 'Energy', icon: Zap },
  { key: 'mood', label: 'Mood', icon: Heart },
  { key: 'recovery', label: 'Recovery', icon: Activity },
  { key: 'stress', label: 'Stress', icon: Brain, invert: true },
];

export default function HowYouveBeenFeeling({ wellnessLogs }) {
  const now = new Date();
  const last7 = wellnessLogs.filter(l => differenceInDays(now, parseISO(l.date)) <= 7);
  const prev7 = wellnessLogs.filter(l => {
    const d = differenceInDays(now, parseISO(l.date));
    return d > 7 && d <= 14;
  });

  const overallAvg = avg(last7, 'overall_wellness');
  const overallLabel = overallAvg == null ? null
    : overallAvg >= 7.5 ? 'feeling great'
    : overallAvg >= 5.5 ? 'doing okay'
    : 'a bit rough';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-200">How You've Been Feeling</h2>
          <p className="text-sm text-slate-400 mt-0.5">Your last 7 days at a glance</p>
        </div>
        {overallAvg != null && (
          <div className="text-right">
            <p className="text-3xl font-bold text-slate-100">{overallAvg.toFixed(1)}<span className="text-slate-500 text-base font-normal">/10</span></p>
            <p className="text-xs text-slate-400 capitalize">{overallLabel}</p>
          </div>
        )}
      </div>

      {last7.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-4">Log your wellness to see how you've been feeling.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {METRICS.map(m => {
            const cur = avg(last7, m.key);
            const prev = avg(prev7, m.key);
            // For stress, invert comparison (lower is better)
            const cmpCur = m.invert && cur != null ? 11 - cur : cur;
            const cmpPrev = m.invert && prev != null ? 11 - prev : prev;
            return (
              <div key={m.key} className="bg-slate-800 rounded-xl p-3 flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <m.icon className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs text-slate-400">{m.label}</span>
                </div>
                <p className="text-xl font-bold text-slate-200">
                  {cur != null ? cur.toFixed(1) : '—'}
                </p>
                <TrendArrow current={cmpCur} previous={cmpPrev} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}