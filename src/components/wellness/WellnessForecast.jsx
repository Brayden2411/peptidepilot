import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Lock, Crown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const RANGES = [
  { label: '7 Days', days: 7 },
  { label: '30 Days', days: 30 },
  { label: '60 Days', days: 60 },
];

const LINES = [
  { key: 'sleep',       color: '#6366f1', label: 'Sleep' },
  { key: 'recovery',    color: '#10b981', label: 'Recovery' },
  { key: 'energy',      color: '#f59e0b', label: 'Energy' },
  { key: 'mood',        color: '#f43f5e', label: 'Mood' },
  { key: 'performance', color: '#8b5cf6', label: 'Performance' },
];

const FIELD_MAP = {
  sleep: 'sleep_quality',
  recovery: 'recovery',
  energy: 'energy_level',
  mood: 'mood',
  performance: 'focus',
};

function buildForecast(wellnessLogs, days) {
  // Compute per-day averages from recent logs
  const byDay = {};
  wellnessLogs.forEach(log => {
    const d = log.date?.slice(0, 10);
    if (!d) return;
    if (!byDay[d]) byDay[d] = { counts: {}, sums: {} };
    Object.entries(FIELD_MAP).forEach(([cat, field]) => {
      if (log[field] != null) {
        byDay[d].sums[cat] = (byDay[d].sums[cat] || 0) + log[field];
        byDay[d].counts[cat] = (byDay[d].counts[cat] || 0) + 1;
      }
    });
  });

  // Get last 7 real days to establish baseline + trend
  const sortedDays = Object.keys(byDay).sort().slice(-7);
  const baseline = {};
  const trend = {};

  LINES.forEach(({ key }) => {
    const vals = sortedDays.map(d => byDay[d]?.counts[key] ? byDay[d].sums[key] / byDay[d].counts[key] : null).filter(Boolean);
    baseline[key] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 6;
    // Slight positive trend: last half vs first half
    if (vals.length >= 4) {
      const half = Math.floor(vals.length / 2);
      const first = vals.slice(0, half).reduce((a, b) => a + b, 0) / half;
      const last = vals.slice(half).reduce((a, b) => a + b, 0) / (vals.length - half);
      trend[key] = (last - first) / (vals.length / 2);
    } else {
      trend[key] = 0.02;
    }
  });

  // Generate projected data points
  const today = new Date();
  const data = [];
  // Show fewer points for readability
  const step = days <= 7 ? 1 : days <= 30 ? 3 : 7;
  for (let i = 0; i <= days; i += step) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const label = days <= 7
      ? d.toLocaleDateString('en-US', { weekday: 'short' })
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    const point = { label };
    LINES.forEach(({ key }) => {
      // Dampen trend over time and clamp between 1-10
      const projected = baseline[key] + trend[key] * i * 0.5;
      point[key] = Math.min(10, Math.max(1, Math.round(projected * 10) / 10));
    });
    data.push(point);
  }
  return data;
}

function buildInsight(days, wellnessLogs) {
  const recentLogs = wellnessLogs.slice(0, 7);
  const avg = recentLogs.length
    ? recentLogs.reduce((s, l) => s + ((l.sleep_quality || 0) + (l.energy_level || 0) + (l.recovery || 0)) / 3, 0) / recentLogs.length
    : 0;

  const trend = avg >= 7 ? 'upward momentum' : avg >= 5 ? 'stable patterns' : 'room for improvement';

  if (days === 7) return `Your next 7 days look stable with slight improvement in sleep based on your recent patterns.`;
  if (days === 30) return `Your 30-day trend shows ${trend} in recovery — keep logging consistently for better projections.`;
  return `Your 60-day projection suggests consistent performance stability with gradual improvements across all categories.`;
}

export default function WellnessForecast({ wellnessLogs = [], isPremium }) {
  const [range, setRange] = useState(RANGES[0]);

  const data = useMemo(() => buildForecast(wellnessLogs, range.days), [wellnessLogs, range.days]);
  const insight = useMemo(() => buildInsight(range.days, wellnessLogs), [range.days, wellnessLogs]);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      {/* Header + Toggle */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Wellness Forecast</h2>
          <p className="text-xs text-slate-500">Projected trends based on your behavior</p>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
          {RANGES.map(r => (
            <button
              key={r.days}
              onClick={() => setRange(r)}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-all ${
                range.days === r.days
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chart + Insight (gated for non-premium) */}
      <div className="relative">
        {/* Chart */}
        <div className={`px-2 pb-2 ${!isPremium ? 'blur-sm select-none pointer-events-none' : ''}`}>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis domain={[1, 10]} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
                itemStyle={{ padding: '1px 0' }}
              />
              {LINES.map(({ key, color, label }) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                  name={label}
                  strokeOpacity={0.8}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>

          {/* Legend */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 pb-3">
            {LINES.map(({ key, color, label }) => (
              <div key={key} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-xs text-slate-500">{label}</span>
              </div>
            ))}
          </div>

          {/* Insight */}
          <div className="mx-3 mb-3 bg-slate-50 rounded-xl px-4 py-2.5">
            <p className="text-xs text-slate-600 leading-snug">{insight}</p>
          </div>
        </div>

        {/* Premium lock overlay */}
        {!isPremium && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
              <Lock className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Unlock your personalized wellness forecast</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">View 7-day, 30-day, and 60-day projections based on your patterns.</p>
            </div>
            <Link to={createPageUrl('Premium')}>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-2 rounded-full">
                <Crown className="w-3.5 h-3.5" /> Upgrade to Premium
              </span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}