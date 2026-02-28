import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Lock, TrendingUp, Moon, Heart, Zap, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

function ScorePill({ label, value, icon: Icon, color }) {
  return (
    <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-2.5 border border-white/50">
      <Icon className={cn('w-4 h-4 shrink-0', color)} />
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

export default function WeeklyOptimizationCard({ isPremium, weeklyScore, adherence, avgSleep, avgRecovery, avgEnergy, consistency }) {
  if (!isPremium) {
    return (
      <div className="relative overflow-hidden bg-gradient-to-br from-violet-600 to-indigo-700 rounded-2xl p-5 text-white">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4" />
            <h3 className="font-semibold text-sm">Weekly Optimization Score</h3>
            <Lock className="w-3.5 h-3.5 ml-auto text-white/60" />
          </div>
          <div className="bg-white/10 rounded-xl p-4 mb-4 backdrop-blur-sm border border-white/20">
            <div className="text-4xl font-bold blur-sm select-none text-center">??%</div>
            <div className="flex gap-2 mt-3 opacity-50">
              <div className="flex-1 h-8 bg-white/20 rounded-lg blur-sm" />
              <div className="flex-1 h-8 bg-white/20 rounded-lg blur-sm" />
              <div className="flex-1 h-8 bg-white/20 rounded-lg blur-sm" />
            </div>
          </div>
          <Link
            to={createPageUrl('Premium')}
            className="flex items-center justify-center gap-2 bg-white text-violet-700 font-semibold text-sm py-2.5 rounded-xl hover:bg-white/95 transition-colors"
          >
            Unlock Weekly Score
          </Link>
        </div>
      </div>
    );
  }

  const scoreColor = weeklyScore >= 75 ? 'text-emerald-400' : weeklyScore >= 50 ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-5 text-white">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-4 h-4 text-violet-400" />
        <h3 className="font-semibold text-sm">Weekly Optimization Score</h3>
        <span className="ml-auto text-xs bg-violet-500/30 text-violet-300 px-2 py-0.5 rounded-full">7-day</span>
      </div>

      <div className="text-center mb-4">
        <p className={cn('text-5xl font-bold', scoreColor)}>{weeklyScore}%</p>
        <p className="text-sm text-slate-400 mt-1">
          {weeklyScore >= 75 ? 'Excellent adherence' : weeklyScore >= 50 ? 'Good — room to grow' : 'Needs consistency'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <ScorePill label="Adherence" value={`${adherence}%`} icon={CheckCircle2} color="text-violet-400" />
        <ScorePill label="Sleep Avg" value={`${avgSleep}/10`} icon={Moon} color="text-indigo-400" />
        <ScorePill label="Recovery" value={`${avgRecovery}/10`} icon={Heart} color="text-rose-400" />
        <ScorePill label="Consistency" value={`${consistency}%`} icon={Zap} color="text-amber-400" />
      </div>
    </div>
  );
}