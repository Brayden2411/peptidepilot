import React from 'react';
import { format, subDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { Lock, Crown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function ConsistencyHeatmap({ peptideLogs, isPremium }) {
  const today = new Date();
  const days = Array.from({ length: 56 }, (_, i) => subDays(today, 55 - i)); // 8 weeks

  const countByDate = {};
  peptideLogs.forEach(log => {
    const d = log.date?.slice(0, 10);
    if (d) countByDate[d] = (countByDate[d] || 0) + 1;
  });

  const maxCount = Math.max(1, ...Object.values(countByDate));

  function intensityClass(count) {
    if (!count) return 'bg-slate-800';
    const ratio = count / maxCount;
    if (ratio > 0.75) return 'bg-teal-400';
    if (ratio > 0.5)  return 'bg-teal-500/70';
    if (ratio > 0.25) return 'bg-teal-600/50';
    return 'bg-teal-700/40';
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
      <p className="text-sm font-semibold text-white mb-3">Consistency Heatmap</p>
      <p className="text-xs text-slate-500 mb-4">Last 8 weeks of dose logging</p>

      <div className={cn('grid grid-rows-7 grid-flow-col gap-1', !isPremium && 'blur-sm select-none pointer-events-none')}>
        {days.map((d, i) => (
          <div
            key={i}
            className={cn('w-4 h-4 rounded-sm', intensityClass(countByDate[format(d, 'yyyy-MM-dd')]))}
            title={`${format(d, 'MMM d')}: ${countByDate[format(d, 'yyyy-MM-dd')] || 0} doses`}
          />
        ))}
      </div>

      <div className={cn('flex items-center gap-2 mt-3', !isPremium && 'blur-sm')}>
        <span className="text-xs text-slate-500">Less</span>
        {['bg-slate-800','bg-teal-700/40','bg-teal-600/50','bg-teal-500/70','bg-teal-400'].map((c, i) => (
          <div key={i} className={cn('w-3 h-3 rounded-sm', c)} />
        ))}
        <span className="text-xs text-slate-500">More</span>
      </div>

      {!isPremium && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/80 backdrop-blur-sm text-center px-4">
          <Lock className="w-5 h-5 text-amber-400" />
          <p className="text-sm font-semibold text-white">Premium Feature</p>
          <Link to={createPageUrl('Premium')}>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1.5 rounded-full">
              <Crown className="w-3 h-3" /> Upgrade to Premium
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}