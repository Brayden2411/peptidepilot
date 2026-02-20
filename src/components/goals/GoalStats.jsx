import React from 'react';
import { Target, TrendingUp, Award, Flame } from 'lucide-react';

export default function GoalStats({ goals, peptideLogs }) {
  const activeGoals = goals.filter(g => g.status === 'active');
  const achievedGoals = goals.filter(g => g.status === 'achieved');

  const totalProgress = activeGoals.reduce((sum, g) => {
    const prog = g.target_value > 0 ? Math.min(100, ((g.current_value || 0) / g.target_value) * 100) : 0;
    return sum + prog;
  }, 0);
  const avgProgress = activeGoals.length ? Math.round(totalProgress / activeGoals.length) : 0;

  const loggingDays = new Set(peptideLogs.slice(0, 30).map(l => l.date)).size;

  const stats = [
    { icon: Target, label: 'Active Goals', value: activeGoals.length, color: 'text-violet-500', bg: 'bg-violet-50' },
    { icon: TrendingUp, label: 'Avg Progress', value: `${avgProgress}%`, color: 'text-blue-500', bg: 'bg-blue-50' },
    { icon: Award, label: 'Achieved', value: achievedGoals.length, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { icon: Flame, label: 'Log Days (30d)', value: loggingDays, color: 'text-orange-500', bg: 'bg-orange-50' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      {stats.map(s => (
        <div key={s.label} className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center shrink-0`}>
            <s.icon className={`w-4 h-4 ${s.color}`} />
          </div>
          <div>
            <p className="text-lg font-bold text-slate-900 leading-none">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}