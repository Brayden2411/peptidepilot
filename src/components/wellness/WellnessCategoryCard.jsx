import React from 'react';
import { TrendingUp, TrendingDown, Minus, Crown, Lock, Zap } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import { useDailyInsight } from './useDailyInsight';

const LIBRARY_CAT = {
  sleep: 'sleep', recovery: 'recovery', mood: 'cognition', energy: 'metabolism', performance: 'performance',
};

const CATEGORY_CONFIG = {
  sleep:       { label: 'Sleep',       icon: '🌙', gradient: 'from-indigo-500 to-blue-600',   border: 'border-indigo-100',  bg: 'bg-indigo-50',  text: 'text-indigo-700' },
  recovery:    { label: 'Recovery',    icon: '💪', gradient: 'from-emerald-500 to-teal-600',  border: 'border-emerald-100', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  mood:        { label: 'Mood',        icon: '😊', gradient: 'from-rose-500 to-pink-600',     border: 'border-rose-100',    bg: 'bg-rose-50',    text: 'text-rose-700' },
  energy:      { label: 'Energy',      icon: '⚡', gradient: 'from-amber-500 to-orange-500',  border: 'border-amber-100',   bg: 'bg-amber-50',   text: 'text-amber-700' },
  performance: { label: 'Performance', icon: '🎯', gradient: 'from-violet-500 to-purple-600', border: 'border-violet-100',  bg: 'bg-violet-50',  text: 'text-violet-700' },
};

export default function WellnessCategoryCard({
  category,
  score,
  wellnessLogs = [],
  goals = [],
  cycles = [],
  peptideLogs = [],
  isPremium,
  isWeakest = false,
}) {
  const cfg = CATEGORY_CONFIG[category];

  const { wkChange, dailyInsightText, nextStep, raw, consistency, streak } = useDailyInsight({
    category, wellnessLogs, peptideLogs, cycles, goals,
  });

  const KEY_DRIVER_TEMPLATES = {
    sleep: {
      high:  'Earlier wind-down times supported better sleep quality today.',
      low:   'Irregular sleep timing may be affecting your sleep score.',
      streak:'Consecutive nights of good rest are reinforcing your sleep rhythm.',
      default: 'Your sleep score reflects recent nighttime patterns.',
    },
    recovery: {
      high:  'Your recovery score benefited from steady daily habits.',
      low:   'Reduced logging frequency may be impacting recovery tracking.',
      streak:'Consistent rest and routine are driving your recovery momentum.',
      default: 'Recovery reflects your recent activity and rest balance.',
    },
    mood: {
      high:  'Positive daily patterns and routine are stabilizing your mood today.',
      low:   'Gaps in daily logging may be masking mood trends.',
      streak:'A consistent routine is contributing to mood stability.',
      default: 'Your mood score reflects recent behavioral patterns.',
    },
    energy: {
      high:  'Stable daytime habits contributed to balanced energy levels.',
      low:   'Inconsistent logging makes it harder to track energy drivers.',
      streak:'Your energy is benefiting from a consistent daily rhythm.',
      default: 'Energy reflects your recent activity and rest patterns.',
    },
    performance: {
      high:  'Focused and consistent habits are supporting strong performance today.',
      low:   'Lower-rated days recently are pulling down your performance score.',
      streak:'Sustained effort over multiple days is lifting your performance score.',
      default: 'Performance reflects your focus and routine consistency.',
    },
  };

  function getKeyDriver() {
    const t = KEY_DRIVER_TEMPLATES[category];
    if (!t) return null;
    if (streak >= 3) return t.streak;
    if (raw != null && raw >= 7) return t.high;
    if (raw != null && raw < 5) return t.low;
    return t.default;
  }

  const keyDriver = getKeyDriver();

  const scoreColor = score >= 70 ? 'text-emerald-600' : score >= 45 ? 'text-amber-600' : 'text-rose-600';

  const TrendIcon = wkChange > 0.5 ? TrendingUp : wkChange < -0.5 ? TrendingDown : Minus;
  const trendColor = wkChange > 0.5 ? 'text-emerald-500' : wkChange < -0.5 ? 'text-rose-500' : 'text-slate-400';

  return (
    <div className={cn('bg-white rounded-2xl border overflow-hidden', cfg.border)}>

      {/* Header row */}
      <div className={cn('px-4 pt-4 pb-3 flex items-center gap-3', cfg.bg)}>
        <span className="text-2xl">{cfg.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-slate-900">{cfg.label}</h3>
            {isWeakest && (
              <span className="text-xs bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full font-medium">Needs Attention</span>
            )}
          </div>
        </div>
        {/* Score + trend */}
        <div className="flex items-center gap-2 shrink-0">
          <TrendIcon className={cn('w-4 h-4', trendColor)} />
          <span className={cn('text-2xl font-bold', scoreColor)}>{score}</span>
          <span className="text-xs text-slate-400">/100</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="px-4 py-2">
        <Progress value={score} className="h-1.5" />
      </div>

      {/* One-sentence insight */}
      {dailyInsightText && (
        <div className="mx-4 mb-3 bg-slate-50 rounded-xl px-3 py-2">
          <p className="text-xs text-slate-600 leading-snug">{dailyInsightText}</p>
        </div>
      )}

      {/* Today's Key Driver */}
      {keyDriver && (
        <div className="mx-4 mb-3 flex items-start gap-2 bg-slate-50 rounded-xl px-3 py-2.5">
          <Zap className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-0.5">Today's Key Driver</p>
            <p className="text-xs text-slate-600 leading-snug">{keyDriver}</p>
          </div>
        </div>
      )}

      {/* Premium suggestion section */}
      <div className="mx-4 mb-4 relative rounded-xl border border-slate-100 overflow-hidden">
        {/* Always-rendered content (blurred for non-premium) */}
        <div className={cn('px-4 py-3 space-y-2', !isPremium && 'blur-sm select-none pointer-events-none')}>
          <p className="text-xs font-semibold text-slate-800">Personalized Next Steps & Peptide Insights</p>
          <p className="text-xs text-slate-500 leading-snug">Access premium insights that reveal patterns, next steps, and peptide categories aligned with your goals.</p>
          <Link
            to={`${createPageUrl('PeptideLibrary')}?category=${LIBRARY_CAT[category]}`}
            className={cn('inline-flex items-center gap-1.5 text-xs font-medium text-white rounded-lg px-3 py-1.5 bg-gradient-to-r', cfg.gradient)}
          >
            Explore Personalized Recommendations
          </Link>
        </div>

        {/* Lock overlay for non-premium */}
        {!isPremium && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 backdrop-blur-sm px-4 text-center">
            <Lock className="w-4 h-4 text-slate-400" />
            <p className="text-xs font-semibold text-slate-800">Unlock personalized next steps & peptide insights</p>
            <p className="text-xs text-slate-500 leading-snug max-w-[220px]">Upgrade to access tailored guidance and peptide categories aligned with your goals.</p>
            <Link to={createPageUrl('Premium')}>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1.5 rounded-full">
                <Crown className="w-3 h-3" /> Upgrade to Premium
              </span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}