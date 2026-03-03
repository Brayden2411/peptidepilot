import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Sparkles, Lock, ChevronRight, TrendingUp } from 'lucide-react';

export default function PremiumInsightTeaser({ isPremium }) {
  if (isPremium) return null;

  return (
    <div className="bg-slate-900 border border-teal-700/40 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
          <TrendingUp className="w-4 h-4 text-teal-400" />
        </div>
        <span className="text-teal-300 font-semibold text-sm">Weekly Optimization Insights</span>
        <span className="ml-auto bg-teal-500 text-slate-950 px-2 py-1 rounded-md text-xs font-semibold">PRO</span>
      </div>

      <p className="text-sm text-slate-400 mb-4">
        AI analyzes your cycles, wellness trends, and goal progress to surface personalized weekly recommendations.
      </p>

      {/* Blurred teaser */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 mb-4">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-teal-400" />
          <span className="text-xs font-medium text-slate-400">This week's insight</span>
          <Lock className="w-3 h-3 text-slate-600 ml-auto" />
        </div>
        <div className="space-y-1.5">
          <div className="h-2.5 bg-slate-700 rounded-full blur-sm w-full" />
          <div className="h-2.5 bg-slate-700 rounded-full blur-sm w-4/5" />
          <div className="h-2.5 bg-slate-700 rounded-full blur-sm w-2/3" />
        </div>
      </div>

      <Link
        to={createPageUrl('Premium')}
        className="flex items-center justify-center gap-2 bg-teal-500 text-slate-950 font-semibold text-sm py-2.5 px-4 rounded-xl hover:bg-teal-600 transition-colors"
      >
        Unlock Premium <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  );
}