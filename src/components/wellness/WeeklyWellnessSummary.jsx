import React from 'react';
import { Crown, TrendingUp, Target, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { subDays, format } from 'date-fns';

const FIELDS = [
  { key: 'sleep_quality', label: 'Sleep' },
  { key: 'energy_level', label: 'Energy' },
  { key: 'mood', label: 'Mood' },
  { key: 'recovery', label: 'Recovery' },
  { key: 'focus', label: 'Performance' }
];

export default function WeeklyWellnessSummary({ isPremium, wellnessLogs, goals, peptideLogs, scores }) {
  if (!isPremium) {
    return (
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 rounded-2xl p-6 text-center">
        <Crown className="w-8 h-8 text-amber-500 mx-auto mb-3" />
        <h3 className="font-semibold text-slate-800 mb-1">Weekly Wellness Summary</h3>
        <p className="text-sm text-slate-500 mb-4">Unlock your personalized weekly report with scores, insights, streaks, and cycle progress.</p>
        <Link to={createPageUrl('Premium')}>
          <Button className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 gap-2 text-sm">
            <Crown className="w-4 h-4" /> Unlock Weekly Reports
          </Button>
        </Link>
      </div>
    );
  }

  const last7 = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'));
  const week = wellnessLogs.filter(l => last7.includes(l.date));
  const prev7 = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i + 7), 'yyyy-MM-dd'));
  const prevWeek = wellnessLogs.filter(l => prev7.includes(l.date));

  const weekAvg = (field) => {
    const vals = week.map(l => l[field]).filter(v => v != null);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '—';
  };
  const prevAvg = (field) => {
    const vals = prevWeek.map(l => l[field]).filter(v => v != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };

  const activeGoals = goals.filter(g => g.status === 'active');
  const achievedGoals = goals.filter(g => g.status === 'achieved');

  // Peptide streak this week
  const peptideDays = new Set(peptideLogs.filter(l => last7.includes(l.date)).map(l => l.date)).size;

  // Overall wellness streak (wellness logs)
  let wellnessStreak = 0;
  for (let i = 0; i < 14; i++) {
    const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
    if (wellnessLogs.some(l => l.date === d)) wellnessStreak++;
    else break;
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-4 flex items-center gap-3">
        <TrendingUp className="w-5 h-5 text-white" />
        <div>
          <h3 className="font-semibold text-white">Weekly Wellness Summary</h3>
          <p className="text-xs text-violet-200">Last 7 days</p>
        </div>
      </div>
      <div className="p-5 space-y-5">
        {/* Metric scores */}
        <div className="grid grid-cols-5 gap-2">
          {FIELDS.map(({ key, label }) => {
            const cur = parseFloat(weekAvg(key));
            const prev = prevAvg(key);
            const delta = cur && prev ? (cur - prev).toFixed(1) : null;
            return (
              <div key={key} className="text-center">
                <p className="text-xs text-slate-500 mb-1">{label}</p>
                <p className={cn('text-base font-bold', cur >= 7 ? 'text-emerald-600' : cur >= 4 ? 'text-amber-600' : 'text-rose-600')}>
                  {weekAvg(key)}
                </p>
                {delta && (
                  <p className={cn('text-xs', parseFloat(delta) >= 0 ? 'text-emerald-500' : 'text-rose-400')}>
                    {parseFloat(delta) >= 0 ? '+' : ''}{delta}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-violet-600">{week.length}</p>
            <p className="text-xs text-slate-500 mt-0.5">Wellness Logs</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <Flame className="w-5 h-5 text-orange-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-orange-600">{wellnessStreak}</p>
            <p className="text-xs text-slate-500 mt-0.5">Day Streak</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <Target className="w-5 h-5 text-violet-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-violet-600">{activeGoals.length}</p>
            <p className="text-xs text-slate-500 mt-0.5">Active Goals</p>
          </div>
        </div>

        {/* Peptide consistency */}
        {peptideDays > 0 && (
          <div className="bg-emerald-50 rounded-xl px-4 py-3 flex items-center gap-3">
            <span className="text-lg">💊</span>
            <div>
              <p className="text-sm font-medium text-emerald-800">Peptide Consistency</p>
              <p className="text-xs text-emerald-600">{peptideDays}/7 days logged this week</p>
            </div>
          </div>
        )}

        {/* Goals snapshot */}
        {activeGoals.length > 0 && (
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Goal Progress</p>
            <div className="space-y-2">
              {activeGoals.slice(0, 3).map(g => {
                const pct = g.target_value > 0 ? Math.min(Math.round(((g.current_value || 0) / g.target_value) * 100), 100) : 0;
                return (
                  <div key={g.id} className="flex items-center gap-3">
                    <span className="text-xs text-slate-600 flex-1 truncate">{g.title || g.goal_type}</span>
                    <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-slate-500 w-8 text-right">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Insight */}
        {scores && (
          <div className="bg-violet-50 rounded-xl px-4 py-3">
            <p className="text-xs font-medium text-violet-700 mb-1">Weekly Insight</p>
            <p className="text-xs text-violet-600">
              {Object.values(scores).reduce((a, b) => a + b, 0) / Object.keys(scores).length >= 60
                ? "Strong week overall! Your scores are above average — stay consistent."
                : "Your scores have room to grow. Consistency in logging and routines drives results."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}