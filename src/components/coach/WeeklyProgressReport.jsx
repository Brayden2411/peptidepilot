import React from 'react';
import { TrendingUp, TrendingDown, Minus, Flame, Target, Activity } from 'lucide-react';
import { format, subDays } from 'date-fns';
import { cn } from '@/lib/utils';

const FIELDS = [
  { key: 'sleep_quality', label: 'Sleep',       icon: '🌙', category: 'sleep' },
  { key: 'recovery',      label: 'Recovery',    icon: '💪', category: 'recovery' },
  { key: 'energy_level',  label: 'Energy',      icon: '⚡', category: 'energy' },
  { key: 'mood',          label: 'Mood',        icon: '😊', category: 'mood' },
  { key: 'focus',         label: 'Performance', icon: '🎯', category: 'performance' },
];

function avg(arr) {
  const v = arr.filter(x => x != null && !isNaN(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

function getStreak(wellnessLogs) {
  let streak = 0;
  for (let i = 0; i < 30; i++) {
    const key = format(subDays(new Date(), i), 'yyyy-MM-dd');
    if (wellnessLogs.some(l => l.date === key)) streak++;
    else break;
  }
  return streak;
}

function getConsistency7(wellnessLogs) {
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const key = format(subDays(new Date(), i), 'yyyy-MM-dd');
    if (wellnessLogs.some(l => l.date === key)) count++;
  }
  return count;
}

export default function WeeklyProgressReport({ wellnessLogs, peptideLogs, goals, scores }) {
  const last7 = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'));
  const prev7 = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i + 7), 'yyyy-MM-dd'));
  const week = wellnessLogs.filter(l => last7.includes(l.date));
  const prevWeek = wellnessLogs.filter(l => prev7.includes(l.date));

  const streak = getStreak(wellnessLogs);
  const consistency = getConsistency7(wellnessLogs);
  const peptideDays = new Set(peptideLogs.filter(l => last7.includes(l.date)).map(l => l.date)).size;
  const activeGoals = goals.filter(g => g.status === 'active');

  const metrics = FIELDS.map(f => {
    const cur = avg(week.map(l => l[f.key]).filter(v => v != null));
    const prev = avg(prevWeek.map(l => l[f.key]).filter(v => v != null));
    const delta = cur != null && prev != null ? +(cur - prev).toFixed(1) : null;
    return { ...f, cur, prev, delta };
  });

  const improved = metrics.filter(m => m.delta != null && m.delta > 0.3);
  const declined = metrics.filter(m => m.delta != null && m.delta < -0.3);

  const avgScore = scores ? (Object.values(scores).reduce((a, b) => a + b, 0) / Object.values(scores).length) : null;
  const weeklyInsight = avgScore != null
    ? avgScore >= 65
      ? 'Strong week overall — your scores are above average. Keep the momentum going.'
      : avgScore >= 45
      ? 'Moderate week. Small consistency improvements will meaningfully move your scores.'
      : 'Your scores have room to grow. Daily check-ins and routine consistency drive results.'
    : 'Log more data this week for a full weekly analysis.';

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-4 flex items-center gap-3">
        <TrendingUp className="w-5 h-5 text-white" />
        <div>
          <h2 className="font-semibold text-white text-sm">Weekly Progress Report</h2>
          <p className="text-xs text-violet-200">Last 7 days vs. prior week</p>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <Activity className="w-4 h-4 text-violet-500 mx-auto mb-1" />
            <p className="text-xl font-bold text-violet-600">{consistency}/7</p>
            <p className="text-xs text-slate-500">Days Logged</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <Flame className="w-4 h-4 text-orange-500 mx-auto mb-1" />
            <p className="text-xl font-bold text-orange-600">{streak}</p>
            <p className="text-xs text-slate-500">Day Streak</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <Target className="w-4 h-4 text-violet-500 mx-auto mb-1" />
            <p className="text-xl font-bold text-violet-600">{activeGoals.length}</p>
            <p className="text-xs text-slate-500">Active Goals</p>
          </div>
        </div>

        {/* Category deltas */}
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Category Changes</p>
          <div className="space-y-1.5">
            {metrics.map(m => (
              <div key={m.key} className="flex items-center gap-3">
                <span className="text-sm w-5 shrink-0">{m.icon}</span>
                <span className="text-xs text-slate-600 flex-1">{m.label}</span>
                <span className={cn('text-sm font-bold', m.cur >= 7 ? 'text-emerald-600' : m.cur >= 4 ? 'text-amber-600' : m.cur != null ? 'text-rose-600' : 'text-slate-300')}>
                  {m.cur != null ? m.cur.toFixed(1) : '—'}
                </span>
                {m.delta != null ? (
                  <span className={cn('flex items-center gap-0.5 text-xs font-medium w-14 justify-end',
                    m.delta > 0 ? 'text-emerald-600' : m.delta < 0 ? 'text-rose-500' : 'text-slate-400')}>
                    {m.delta > 0 ? <TrendingUp className="w-3 h-3" /> : m.delta < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                    {m.delta > 0 ? '+' : ''}{m.delta}
                  </span>
                ) : (
                  <span className="text-xs text-slate-300 w-14 text-right">—</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Improvements & Declines */}
        {improved.length > 0 && (
          <div className="bg-emerald-50 rounded-xl px-3 py-2.5">
            <p className="text-xs font-semibold text-emerald-700 mb-1">Improvements This Week</p>
            {improved.map(m => (
              <p key={m.key} className="text-xs text-emerald-700">• {m.label} improved by +{m.delta} pts</p>
            ))}
          </div>
        )}
        {declined.length > 0 && (
          <div className="bg-rose-50 rounded-xl px-3 py-2.5">
            <p className="text-xs font-semibold text-rose-600 mb-1">Declines to Watch</p>
            {declined.map(m => (
              <p key={m.key} className="text-xs text-rose-600">• {m.label} dipped by {m.delta} pts</p>
            ))}
          </div>
        )}

        {/* Peptide consistency */}
        {peptideDays > 0 && (
          <div className="bg-violet-50 rounded-xl px-3 py-2.5 flex items-center gap-3">
            <span className="text-lg">💊</span>
            <div>
              <p className="text-xs font-semibold text-violet-700">Peptide Consistency</p>
              <p className="text-xs text-violet-600">{peptideDays}/7 days logged this week</p>
            </div>
          </div>
        )}

        {/* Weekly insight */}
        <div className="bg-gradient-to-r from-violet-50 to-purple-50 rounded-xl px-4 py-3">
          <p className="text-xs font-semibold text-violet-700 mb-1">Weekly Insight</p>
          <p className="text-xs text-slate-600 leading-snug">{weeklyInsight}</p>
        </div>
      </div>
    </div>
  );
}