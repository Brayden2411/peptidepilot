import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Sparkles, Lock, ChevronRight, TrendingUp } from 'lucide-react';

export default function PremiumInsightTeaser({ isPremium }) {
  if (isPremium) return null;

  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 rounded-2xl p-5 text-white shadow-lg">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full blur-xl translate-y-1/2 -translate-x-1/2" />

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <span className="text-xs font-semibold bg-white/20 px-2 py-0.5 rounded-full">PREMIUM</span>
        </div>

        <h3 className="font-semibold text-base mb-1">Weekly Optimization Insights</h3>
        <p className="text-sm text-white/70 mb-4">
          AI analyzes your cycles, wellness trends, and goal progress to surface personalized weekly recommendations.
        </p>

        {/* Blurred teaser */}
        <div className="bg-white/10 rounded-xl p-3 mb-4 backdrop-blur-sm border border-white/20">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-xs font-medium text-white/80">This week's insight</span>
            <Lock className="w-3 h-3 text-white/40 ml-auto" />
          </div>
          <div className="space-y-1.5">
            <div className="h-2.5 bg-white/20 rounded-full blur-sm w-full" />
            <div className="h-2.5 bg-white/20 rounded-full blur-sm w-4/5" />
            <div className="h-2.5 bg-white/20 rounded-full blur-sm w-2/3" />
          </div>
        </div>

        <Link
          to={createPageUrl('Premium')}
          className="flex items-center justify-center gap-2 bg-white text-violet-700 font-semibold text-sm py-2.5 px-4 rounded-xl hover:bg-white/95 transition-colors"
        >
          Unlock Premium <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}