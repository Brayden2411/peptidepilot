import React, { useState } from 'react';
import {
  Crown, BookOpen, TrendingDown, TrendingUp, Minus,
  Target, Lock, ThumbsUp, ThumbsDown, Sparkles,
  ArrowRight, ChevronDown, ChevronUp, Zap
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useDailyInsight } from './useDailyInsight';
import { usePeptideCorrelation } from './usePeptideCorrelation';

const CATEGORY_CONFIG = {
  sleep:       { label: 'Sleep',       icon: '🌙', bg: 'bg-indigo-50',  border: 'border-indigo-100',  text: 'text-indigo-700',  gradient: 'from-indigo-500 to-blue-600' },
  recovery:    { label: 'Recovery',    icon: '💪', bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-700', gradient: 'from-emerald-500 to-teal-600' },
  mood:        { label: 'Mood',        icon: '😊', bg: 'bg-rose-50',    border: 'border-rose-100',    text: 'text-rose-700',    gradient: 'from-rose-500 to-pink-600' },
  energy:      { label: 'Energy',      icon: '⚡', bg: 'bg-amber-50',   border: 'border-amber-100',   text: 'text-amber-700',   gradient: 'from-amber-500 to-orange-500' },
  performance: { label: 'Performance', icon: '🎯', bg: 'bg-violet-50',  border: 'border-violet-100',  text: 'text-violet-700',  gradient: 'from-violet-500 to-purple-600' },
};

const MOMENTUM_CONFIG = {
  positive: { label: 'Positive Momentum', color: 'text-emerald-600', bg: 'bg-emerald-50', Icon: TrendingUp },
  negative: { label: 'Negative Momentum', color: 'text-rose-600',    bg: 'bg-rose-50',    Icon: TrendingDown },
  neutral:  { label: 'Neutral Momentum',  color: 'text-slate-500',   bg: 'bg-slate-50',   Icon: Minus },
};

const FORECAST_CONFIG = {
  improving: { label: 'Trending Up', color: 'text-emerald-600', Icon: TrendingUp },
  stable:    { label: 'Stable',      color: 'text-slate-500',   Icon: Minus },
  at_risk:   { label: 'At Risk',     color: 'text-rose-500',    Icon: TrendingDown },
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
  const [expanded, setExpanded] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const cfg = CATEGORY_CONFIG[category];

  const {
    raw, consistency, streak, wkChange, momentum, forecast, forecastText,
    helping, hurting, relGoals, dailyInsightText, nextStep, libraryCategory,
  } = useDailyInsight({ category, wellnessLogs, peptideLogs, cycles, goals });

  const { insight: peptideInsight, hasData: hasPeptideInsight } = usePeptideCorrelation({
    category, wellnessLogs, peptideLogs,
  });

  const mc = MOMENTUM_CONFIG[momentum];
  const fc = FORECAST_CONFIG[forecast] || FORECAST_CONFIG.stable;
  const scoreColor = score >= 70 ? 'text-emerald-600' : score >= 45 ? 'text-amber-600' : 'text-rose-600';
  const libraryUrl = `${createPageUrl('PeptideLibrary')}?category=${libraryCategory}`;

  return (
    <>
      <div className={cn('bg-white rounded-2xl border overflow-hidden', cfg.border)}>

        {/* ── Header ── */}
        <div className={cn('px-4 pt-4 pb-3 flex items-start gap-3', cfg.bg)}>
          <span className="text-2xl mt-0.5">{cfg.icon}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-slate-900">{cfg.label}</h3>
              {isWeakest && (
                <span className="text-xs bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full font-medium">Biggest Opportunity</span>
              )}
            </div>
            <div className={cn('inline-flex items-center gap-1 mt-1 text-xs font-medium px-2 py-0.5 rounded-full', mc.bg, mc.color)}>
              <mc.Icon className="w-3 h-3" />
              {mc.label}
            </div>
          </div>
          <div className="shrink-0 text-right flex flex-col items-end gap-0.5">
            <span className={cn('text-2xl font-bold', scoreColor)}>{score}</span>
            <span className="text-xs text-slate-400">/ 100</span>
            {wkChange != null && (
              <span className={cn('text-xs flex items-center gap-0.5 font-medium',
                wkChange > 0 ? 'text-emerald-600' : wkChange < 0 ? 'text-rose-500' : 'text-slate-400')}>
                {wkChange > 0 ? <TrendingUp className="w-3 h-3" /> : wkChange < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                {wkChange > 0 ? '+' : ''}{wkChange} vs last week
              </span>
            )}
          </div>
        </div>

        {/* ── Score bar ── */}
        <div className="px-4 py-2">
          <Progress value={score} className="h-1.5" />
        </div>

        {/* ── Daily Insight sentence ── */}
        {dailyInsightText && (
          <div className="mx-4 mb-3 bg-slate-50 rounded-xl px-3 py-2">
            <p className="text-xs text-slate-600 leading-snug">{dailyInsightText}</p>
          </div>
        )}

        {/* ── Quick stats ── */}
        <div className="px-4 pb-3 grid grid-cols-3 gap-2">
          <div className="text-center bg-slate-50 rounded-lg py-2">
            <p className="text-xs text-slate-400">Consistency</p>
            <p className="text-sm font-semibold text-slate-700">{consistency}/7</p>
          </div>
          <div className="text-center bg-slate-50 rounded-lg py-2">
            <p className="text-xs text-slate-400">Streak</p>
            <p className="text-sm font-semibold text-slate-700">{streak}d</p>
          </div>
          <div className={cn('text-center rounded-lg py-2',
            forecast === 'improving' ? 'bg-emerald-50' : forecast === 'at_risk' ? 'bg-rose-50' : 'bg-slate-50')}>
            <p className="text-xs text-slate-400">Forecast</p>
            <p className={cn('text-xs font-semibold flex items-center justify-center gap-0.5', fc.color)}>
              <fc.Icon className="w-3 h-3" />{fc.label}
            </p>
          </div>
        </div>

        {/* ── What's Helping / Hurting ── */}
        {(helping.length > 0 || hurting.length > 0) && (
          <div className="mx-4 mb-3 space-y-2">
            {helping.length > 0 && (
              <div className="flex items-start gap-2 bg-emerald-50 rounded-xl px-3 py-2">
                <ThumbsUp className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-emerald-700 mb-0.5">What's helping</p>
                  {helping.map((h, i) => <p key={i} className="text-xs text-emerald-700">{h}</p>)}
                </div>
              </div>
            )}
            {hurting.length > 0 && (
              <div className="flex items-start gap-2 bg-rose-50 rounded-xl px-3 py-2">
                <ThumbsDown className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-rose-600 mb-0.5">What's hurting</p>
                  {hurting.map((h, i) => <p key={i} className="text-xs text-rose-600">{h}</p>)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Peptide Impact — Premium gated ── */}
        <div className="mx-4 mb-3">
          <div className="relative rounded-xl border border-violet-100 overflow-hidden">
            {!isPremium && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white/85 backdrop-blur-sm rounded-xl px-4 text-center">
                <Lock className="w-4 h-4 text-slate-400" />
                <p className="text-xs font-semibold text-slate-800">Unlock personalized {cfg.label} insights</p>
                <p className="text-xs text-slate-500 leading-snug max-w-[200px]">Get peptide correlations, suggestions, and advanced analytics.</p>
                <button
                  onClick={() => setUpgradeOpen(true)}
                  className="text-xs bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-1.5 rounded-full font-medium flex items-center gap-1"
                >
                  <Crown className="w-3 h-3" /> Upgrade to Premium
                </button>
              </div>
            )}
            <div className={cn('bg-violet-50 px-3 py-3 space-y-2', !isPremium && 'blur-[2px] select-none pointer-events-none')}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                  <p className="text-xs font-semibold text-violet-700">Peptide Impact</p>
                </div>
                {peptideInsight && (
                  <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full',
                    peptideInsight.confidence === 'Strong'   ? 'bg-emerald-100 text-emerald-700' :
                    peptideInsight.confidence === 'Moderate' ? 'bg-amber-100 text-amber-700'     : 'bg-slate-100 text-slate-500'
                  )}>
                    {peptideInsight.confidenceLabel}
                  </span>
                )}
              </div>

              {peptideInsight ? (
                <>
                  <p className="text-xs text-slate-700 font-medium leading-snug">{peptideInsight.mainInsight}</p>
                  <div className="bg-white/60 rounded-lg px-2.5 py-1.5">
                    <p className="text-xs text-slate-500 font-medium mb-0.5">Why you're seeing this</p>
                    <p className="text-xs text-slate-600 leading-snug">{peptideInsight.whyText}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs text-slate-400">{peptideInsight.basedOnLabel}</span>
                    <span className="text-xs text-slate-400">{peptideInsight.updatedLabel}</span>
                  </div>
                  <Link
                    to={`${createPageUrl('PeptideLibrary')}?category=${peptideInsight.libraryUrl}`}
                    className="flex items-center gap-1.5 text-xs font-medium text-violet-600 hover:text-violet-800 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Explore peptides commonly used in {cfg.label.toLowerCase()} routines
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </>
              ) : (
                <p className="text-xs text-slate-500">Log more peptides & wellness data to see personalized insights.</p>
              )}
              <p className="text-xs text-slate-400 border-t border-violet-100 pt-1.5">Observational patterns — not medical advice.</p>
            </div>
          </div>
        </div>

        {/* ── Peptide Suggestion Card — Premium ── */}
        <div className={cn('mx-4 mb-3 rounded-xl border overflow-hidden', cfg.border)}>
          {!isPremium ? (
            <div className={cn('p-3 relative', cfg.bg)}>
              <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-1.5 rounded-xl px-4 text-center">
                <Lock className="w-4 h-4 text-slate-400" />
                <p className="text-xs font-medium text-slate-700">Premium: Peptide suggestions</p>
                <button onClick={() => setUpgradeOpen(true)} className="text-xs bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1 rounded-full font-medium flex items-center gap-1">
                  <Crown className="w-3 h-3" /> Upgrade
                </button>
              </div>
              <div className="blur-[2px] select-none">
                <p className={cn('text-xs font-semibold mb-1', cfg.text)}>Explore peptides commonly used in {cfg.label.toLowerCase()} routines</p>
                <div className={cn('w-full rounded-xl text-xs h-8 gap-1.5 flex items-center justify-center font-medium text-white bg-gradient-to-r', cfg.gradient)}>
                  <ArrowRight className="w-3 h-3" /> Open Peptide Library
                </div>
              </div>
            </div>
          ) : (
            <Link to={libraryUrl} className={cn('block p-3', cfg.bg)}>
              <p className={cn('text-xs font-semibold mb-1', cfg.text)}>Explore peptides commonly used in {cfg.label.toLowerCase()} routines</p>
              <p className="text-xs text-slate-500 mb-2">Educational only — not medical advice.</p>
              <div className={cn('w-full rounded-xl text-xs h-8 gap-1.5 flex items-center justify-center font-medium text-white bg-gradient-to-r', cfg.gradient)}>
                <ArrowRight className="w-3 h-3" /> Open Peptide Library
              </div>
            </Link>
          )}
        </div>

        {/* ── Next Step — Premium only ── */}
        {isPremium && (
          <div className="mx-4 mb-3 bg-gradient-to-r from-violet-50 to-purple-50 rounded-xl px-3 py-2.5 flex items-start gap-2">
            <Zap className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-violet-700 mb-0.5">Next Step</p>
              <p className="text-xs text-slate-600 leading-snug">{nextStep}</p>
            </div>
          </div>
        )}

        {/* ── Expand / collapse ── */}
        <div className="px-4 pb-3 flex justify-end">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 py-1 px-2 rounded-lg hover:bg-slate-50 transition-colors"
          >
            {expanded ? <><ChevronUp className="w-3.5 h-3.5" /> Less</> : <><ChevronDown className="w-3.5 h-3.5" /> Details</>}
          </button>
        </div>

        {/* ── Expanded detail ── */}
        {expanded && (
          <div className="border-t border-slate-100 px-4 py-4 space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Forecast</p>
              <div className={cn('flex items-start gap-2 rounded-xl px-3 py-2',
                forecast === 'improving' ? 'bg-emerald-50' : forecast === 'at_risk' ? 'bg-rose-50' : 'bg-slate-50')}>
                <fc.Icon className={cn('w-4 h-4 shrink-0 mt-0.5', fc.color)} />
                <p className={cn('text-xs leading-relaxed', fc.color)}>{forecastText}</p>
              </div>
            </div>

            {relGoals.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Related Goals</p>
                <div className="space-y-2">
                  {relGoals.map(g => {
                    const pct = g.target_value > 0 ? Math.min(Math.round(((g.current_value || 0) / g.target_value) * 100), 100) : 0;
                    return (
                      <div key={g.id} className="rounded-xl border border-slate-100 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-700 truncate">{g.title || g.goal_type}</span>
                          <span className="text-xs text-slate-500">{pct}%</span>
                        </div>
                        <Progress value={pct} className="h-1.5" />
                        <Link to={createPageUrl('Goals')}>
                          <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg gap-1 mt-1">
                            <Target className="w-3 h-3" /> View Goal
                          </Button>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Premium upgrade dialog */}
      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent className="sm:max-w-xs text-center">
          <DialogHeader>
            <DialogTitle className="text-center">Premium Feature</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <Crown className="w-7 h-7 text-white" />
            </div>
            <p className="text-sm text-slate-600">Personalized peptide insights, correlations, and Next Step recommendations are Premium features.</p>
            <Link to={createPageUrl('Premium')} className="w-full">
              <Button className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 gap-2">
                <Crown className="w-4 h-4" /> Upgrade to Premium
              </Button>
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}