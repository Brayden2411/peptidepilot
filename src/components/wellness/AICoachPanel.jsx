import React, { useState } from 'react';
import { Brain, Crown, Lock, Sparkles, ThumbsUp, ThumbsDown, Zap, BookOpen, ArrowRight, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useDailyInsight } from './useDailyInsight';
import { useAllCategoryCorrelations } from './usePeptideCorrelation';

const CATEGORIES = ['sleep', 'recovery', 'mood', 'energy', 'performance'];
const CATEGORY_CONFIG = {
  sleep:       { label: 'Sleep',       icon: '🌙', lib: 'sleep' },
  recovery:    { label: 'Recovery',    icon: '💪', lib: 'recovery' },
  mood:        { label: 'Mood',        icon: '😊', lib: 'cognition' },
  energy:      { label: 'Energy',      icon: '⚡', lib: 'metabolism' },
  performance: { label: 'Performance', icon: '🎯', lib: 'performance' },
};

function CategoryCoachRow({ category, wellnessLogs, peptideLogs, cycles, goals, scores }) {
  const [open, setOpen] = useState(false);
  const cfg = CATEGORY_CONFIG[category];
  const score = scores?.[category] ?? 0;
  const scoreColor = score >= 70 ? 'text-emerald-600' : score >= 45 ? 'text-amber-600' : 'text-rose-600';

  const {
    dailyInsightText, helping, hurting, nextStep,
  } = useDailyInsight({ category, wellnessLogs, peptideLogs, cycles, goals });

  return (
    <div className="border border-slate-100 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-white hover:bg-slate-50 transition-colors"
      >
        <span className="text-xl">{cfg.icon}</span>
        <span className="font-medium text-slate-800 flex-1 text-left text-sm">{cfg.label}</span>
        <span className={cn('text-base font-bold', scoreColor)}>{score}</span>
        <span className="text-xs text-slate-400">/100</span>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-2 bg-white border-t border-slate-50 space-y-3">
          {/* Daily insight */}
          {dailyInsightText && (
            <p className="text-sm text-slate-600 leading-snug">{dailyInsightText}</p>
          )}

          {/* Helping / Hurting */}
          {helping.length > 0 && (
            <div className="flex items-start gap-2 bg-emerald-50 rounded-lg px-3 py-2">
              <ThumbsUp className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-emerald-700 mb-1">What's helping</p>
                {helping.map((h, i) => <p key={i} className="text-xs text-emerald-700">{h}</p>)}
              </div>
            </div>
          )}
          {hurting.length > 0 && (
            <div className="flex items-start gap-2 bg-rose-50 rounded-lg px-3 py-2">
              <ThumbsDown className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-rose-600 mb-1">What's hurting</p>
                {hurting.map((h, i) => <p key={i} className="text-xs text-rose-600">{h}</p>)}
              </div>
            </div>
          )}

          {/* Next step */}
          {nextStep && (
            <div className="flex items-start gap-2 bg-violet-50 rounded-lg px-3 py-2">
              <Zap className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-violet-700 mb-0.5">Next Step</p>
                <p className="text-xs text-violet-600 leading-snug">{nextStep}</p>
              </div>
            </div>
          )}

          {/* Peptide suggestion */}
          <Link
            to={`${createPageUrl('PeptideLibrary')}?category=${cfg.lib}`}
            className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2 hover:bg-slate-100 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-500" />
            <p className="text-xs text-slate-600 flex-1">Explore peptides commonly used in {cfg.label.toLowerCase()} routines</p>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </Link>
        </div>
      )}
    </div>
  );
}

function PeptideImpactSummary({ wellnessLogs, peptideLogs }) {
  const correlations = useAllCategoryCorrelations({ wellnessLogs, peptideLogs });

  if (!correlations.length) {
    return (
      <p className="text-xs text-slate-500 text-center py-2">
        Log more peptides & wellness data to see personalized correlations.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {correlations.map(item => (
        <div key={item.category} className="bg-violet-50 rounded-xl px-3 py-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-violet-700">{CATEGORY_CONFIG[item.category]?.label}</span>
            <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full',
              item.confidence === 'Strong'   ? 'bg-emerald-100 text-emerald-700' :
              item.confidence === 'Moderate' ? 'bg-amber-100 text-amber-700'     : 'bg-slate-100 text-slate-500'
            )}>
              {item.confidenceLabel}
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-snug">{item.mainInsight}</p>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">{item.basedOnLabel}</span>
            <Link
              to={`${createPageUrl('PeptideLibrary')}?category=${item.libraryUrl}`}
              className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-800"
            >
              <BookOpen className="w-3 h-3" /> Explore <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      ))}
      <p className="text-xs text-slate-400 text-center pt-1">Observational patterns — not medical advice.</p>
    </div>
  );
}

export default function AICoachPanel({ isPremium, wellnessLogs, peptideLogs, goals, cycles, scores }) {
  const [section, setSection] = useState('insights'); // 'insights' | 'correlations'

  if (!isPremium) {
    return (
      <div className="relative bg-white rounded-2xl border border-amber-100 overflow-hidden">
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/90 backdrop-blur-sm px-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
            <Crown className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="font-semibold text-slate-800 mb-1">Unlock personalized insights</p>
            <p className="text-sm text-slate-500">Get peptide correlations, suggestions, and advanced analytics.</p>
          </div>
          <Link to={createPageUrl('Premium')}>
            <Button className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 gap-2 font-medium">
              <Crown className="w-4 h-4" /> Upgrade to Premium
            </Button>
          </Link>
        </div>

        {/* Blurred preview */}
        <div className="blur-[3px] select-none pointer-events-none p-5 space-y-3">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="w-5 h-5 text-violet-500" />
            <h3 className="font-semibold text-slate-900">AI Wellness Coach</h3>
            <span className="ml-auto text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">Premium</span>
          </div>
          {CATEGORIES.slice(0, 3).map(cat => (
            <div key={cat} className="border border-slate-100 rounded-xl px-4 py-3 bg-white">
              <div className="flex items-center gap-2">
                <span>{CATEGORY_CONFIG[cat].icon}</span>
                <span className="text-sm font-medium text-slate-700">{CATEGORY_CONFIG[cat].label}</span>
                <span className="ml-auto text-base font-bold text-emerald-600">78</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-violet-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-4 flex items-center gap-3">
        <Brain className="w-5 h-5 text-white" />
        <div className="flex-1">
          <h3 className="font-semibold text-white">AI Wellness Coach</h3>
          <p className="text-xs text-violet-200">Personalized · Updates after every check-in</p>
        </div>
        <Sparkles className="w-4 h-4 text-violet-200" />
      </div>

      {/* Tab switcher */}
      <div className="flex border-b border-slate-100">
        <button
          onClick={() => setSection('insights')}
          className={cn('flex-1 py-2.5 text-xs font-medium transition-colors',
            section === 'insights' ? 'text-violet-700 border-b-2 border-violet-500 bg-violet-50' : 'text-slate-500 hover:text-slate-700')}
        >
          Daily Insights
        </button>
        <button
          onClick={() => setSection('correlations')}
          className={cn('flex-1 py-2.5 text-xs font-medium transition-colors',
            section === 'correlations' ? 'text-violet-700 border-b-2 border-violet-500 bg-violet-50' : 'text-slate-500 hover:text-slate-700')}
        >
          Peptide Impact
        </button>
      </div>

      <div className="p-4">
        {section === 'insights' && (
          <div className="space-y-2">
            {CATEGORIES.map(cat => (
              <CategoryCoachRow
                key={cat}
                category={cat}
                wellnessLogs={wellnessLogs}
                peptideLogs={peptideLogs}
                cycles={cycles}
                goals={goals}
                scores={scores}
              />
            ))}
          </div>
        )}

        {section === 'correlations' && (
          <PeptideImpactSummary wellnessLogs={wellnessLogs} peptideLogs={peptideLogs} />
        )}
      </div>
    </div>
  );
}