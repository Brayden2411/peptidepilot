import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

function avg(logs, key) {
  const vals = logs.map(l => l[key]).filter(v => v != null && v > 0);
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function getTrend(wellnessLogs) {
  const first = wellnessLogs.slice(0, Math.floor(wellnessLogs.length / 2));
  const second = wellnessLogs.slice(Math.floor(wellnessLogs.length / 2));
  const a = avg(first, 'overall_wellness');
  const b = avg(second, 'overall_wellness');
  if (!a || !b) return 'stable';
  const diff = b - a;
  if (diff > 0.4) return 'up';
  if (diff < -0.4) return 'down';
  return 'stable';
}

function getBiggestStruggle(wellnessLogs) {
  if (!wellnessLogs.length) return null;
  const metrics = [
    { key: 'sleep_quality', label: 'sleep' },
    { key: 'energy_level', label: 'energy' },
    { key: 'mood', label: 'mood' },
    { key: 'hydration', label: 'hydration' },
    { key: 'recovery', label: 'recovery' },
  ];
  const stressAvg = avg(wellnessLogs, 'stress');
  if (stressAvg && stressAvg > 7) return 'stress';

  let worst = null, worstAvg = 10;
  metrics.forEach(m => {
    const a = avg(wellnessLogs, m.key);
    if (a && a < worstAvg) { worstAvg = a; worst = m.label; }
  });
  return worst;
}

export default function MonthSummaryCard({ peptideLogs, wellnessLogs }) {
  const loggedPeptides = peptideLogs.filter(l => l.status === 'logged');
  const topPeptide = (() => {
    const map = {};
    loggedPeptides.forEach(l => { map[l.peptide_name] = (map[l.peptide_name] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1])[0];
  })();

  const mostConsistent = (() => {
    const dayMap = {};
    loggedPeptides.forEach(l => {
      if (!dayMap[l.peptide_name]) dayMap[l.peptide_name] = new Set();
      dayMap[l.peptide_name].add(l.date);
    });
    return Object.entries(dayMap).sort((a, b) => b[1].size - a[1].size)[0];
  })();

  const trend = getTrend([...wellnessLogs].sort((a, b) => new Date(a.date) - new Date(b.date)));
  const struggle = getBiggestStruggle(wellnessLogs);

  const trendLabel = trend === 'up' ? '↑ Improving overall' : trend === 'down' ? '↓ Declining overall' : '→ Stable overall';
  const trendColor = trend === 'up' ? 'text-emerald-300' : trend === 'down' ? 'text-red-400' : 'text-slate-400';

  const bullets = [
    { positive: true, text: `Logged ${loggedPeptides.length} peptide dose${loggedPeptides.length !== 1 ? 's' : ''}` },
    { positive: true, text: `Logged ${wellnessLogs.length} wellness entr${wellnessLogs.length !== 1 ? 'ies' : 'y'}` },
    topPeptide ? { positive: true, text: `Most used peptide: ${topPeptide[0]} (${topPeptide[1]} doses)` } : null,
    mostConsistent ? { positive: true, text: `Most consistent: ${mostConsistent[0]} (${mostConsistent[1].size} unique days)` } : null,
    struggle ? { positive: false, text: `Biggest struggle: ${struggle}` } : null,
  ].filter(Boolean);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-200">This Month You…</h2>
          <p className="text-sm text-slate-400">A friendly overview of your month</p>
        </div>
        <span className={`text-sm font-semibold ${trendColor}`}>{trendLabel}</span>
      </div>
      <div className="space-y-2">
        {bullets.map((b, i) => (
          <div key={i} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl ${b.positive ? 'bg-emerald-500/5 border border-emerald-500/10' : 'bg-slate-800'}`}>
            {b.positive
              ? <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              : <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />}
            <p className={`text-sm font-medium ${b.positive ? 'text-emerald-300' : 'text-slate-400'}`}>{b.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}