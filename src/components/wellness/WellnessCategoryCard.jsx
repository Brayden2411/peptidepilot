import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Crown, BookOpen, TrendingDown, TrendingUp, Minus, Target, Lock, Moon, Zap, Smile, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import CategoryTrendLine from './CategoryTrendLine';
import { subDays, format } from 'date-fns';

// Category → library filter mapping
const PEPTIDE_CATEGORY_MAP = {
  sleep: 'sleep',
  recovery: 'recovery',
  energy: 'metabolism',
  mood: 'cognition',
  performance: 'performance'
};

const CATEGORY_ICONS = {
  sleep: Moon,
  recovery: Activity,
  mood: Smile,
  energy: Zap,
  performance: Target,
};

const CATEGORY_CONFIG = {
  sleep: {
    label: 'Sleep', icon: '🌙',
    bg: 'bg-indigo-50', border: 'border-indigo-100', text: 'text-indigo-700',
    gradient: 'from-indigo-500 to-blue-600',
    goalTypes: ['sleep'],
    libraryCategory: PEPTIDE_CATEGORY_MAP.sleep,
    suggestionText: 'Explore peptides commonly used in sleep-focused wellness routines.',
    tips: [
      'Consistent sleep timing helps regulate your circadian rhythm.',
      'Cooler room temperatures are associated with deeper sleep stages.',
      'Reducing screen brightness 1 hour before bed may improve sleep onset.',
    ]
  },
  recovery: {
    label: 'Recovery', icon: '💪',
    bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-700',
    gradient: 'from-emerald-500 to-teal-600',
    goalTypes: ['recovery', 'cycle_completion'],
    libraryCategory: PEPTIDE_CATEGORY_MAP.recovery,
    suggestionText: 'Explore peptides commonly used in recovery and healing wellness routines.',
    tips: [
      'Active recovery on rest days can reduce muscle soreness.',
      'Hydration plays a key role in tissue repair and overall recovery.',
      'Protein intake within 2 hours post-training supports muscle repair.',
    ]
  },
  mood: {
    label: 'Mood', icon: '😊',
    bg: 'bg-rose-50', border: 'border-rose-100', text: 'text-rose-700',
    gradient: 'from-rose-500 to-pink-600',
    goalTypes: ['mood'],
    libraryCategory: PEPTIDE_CATEGORY_MAP.mood,
    suggestionText: 'Explore peptides commonly used in mood and well-being wellness routines.',
    tips: [
      'Tracking mood patterns over time can reveal lifestyle correlations.',
      'Regular outdoor activity is associated with improved emotional wellbeing.',
      'Social connection and routine are foundational to mood stability.',
    ]
  },
  energy: {
    label: 'Energy', icon: '⚡',
    bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700',
    gradient: 'from-amber-500 to-orange-500',
    goalTypes: ['energy', 'performance'],
    libraryCategory: PEPTIDE_CATEGORY_MAP.energy,
    suggestionText: 'Explore peptides commonly used in energy and vitality wellness routines.',
    tips: [
      'Consistent meal timing helps maintain stable energy levels throughout the day.',
      'Short walks after meals are linked to sustained afternoon energy.',
      'Dehydration is one of the most common causes of low energy.',
    ]
  },
  performance: {
    label: 'Performance', icon: '🎯',
    bg: 'bg-violet-50', border: 'border-violet-100', text: 'text-violet-700',
    gradient: 'from-violet-500 to-purple-600',
    goalTypes: ['performance', 'focus'],
    libraryCategory: PEPTIDE_CATEGORY_MAP.performance,
    suggestionText: 'Explore peptides commonly used in performance and training wellness routines.',
    tips: [
      'Mental performance tends to peak in the late morning for most people.',
      'Breaking tasks into focused intervals can improve sustained output.',
      'Consistent warm-up routines are linked to better physical performance outcomes.',
    ]
  }
};

const FIELD_MAP = {
  sleep: 'sleep_quality',
  recovery: 'recovery',
  mood: 'mood',
  energy: 'energy_level',
  performance: 'focus'
};

function weeklyChange(category, wellnessLogs) {
  const field = FIELD_MAP[category];
  const avg = (arr) => {
    const vals = arr.map(l => l[field]).filter(v => v != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };
  const cur = avg(wellnessLogs.slice(0, 7));
  const prev = avg(wellnessLogs.slice(7, 14));
  if (cur == null || prev == null) return null;
  return +(cur - prev).toFixed(1);
}

function generateInsights(category, wellnessLogs, goals) {
  const cfg = CATEGORY_CONFIG[category];
  const field = FIELD_MAP[category];
  const recent = wellnessLogs.slice(0, 7);
  const vals = recent.map(l => l[field]).filter(v => v != null);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const change = weeklyChange(category, wellnessLogs);
  const insights = [];

  if (avg != null) {
    if (change != null && change > 0.5) insights.push(`${cfg.label} improved +${change} pts vs last week 📈`);
    else if (change != null && change < -0.5) insights.push(`${cfg.label} dipped ${change} pts vs last week`);
    else if (avg >= 7) insights.push(`Solid ${cfg.label.toLowerCase()} averaging ${avg.toFixed(1)}/10 this week`);
    else if (avg < 5) insights.push(`${cfg.label} below average this week (avg ${avg.toFixed(1)}/10)`);
  }

  const logDays = new Set(recent.map(l => l.date));
  if (logDays.size >= 5) insights.push(`Strong consistency — ${logDays.size}/7 days logged`);
  else if (logDays.size > 0 && logDays.size <= 2) insights.push(`${logDays.size} logs this week — more tracking = better insights`);

  return insights.slice(0, 2);
}

export default function WellnessCategoryCard({
  category,
  score,
  wellnessLogs,
  goals,
  cycles = [],
  isPremium,
}) {
  const [expanded, setExpanded] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const cfg = CATEGORY_CONFIG[category];
  const relGoals = goals.filter(g => cfg.goalTypes.includes(g.goal_type) && g.status === 'active');
  const insights = generateInsights(category, wellnessLogs, goals);
  const change = weeklyChange(category, wellnessLogs);
  const todayIndex = Math.floor(Date.now() / 86400000);
  const tip = cfg.tips[todayIndex % cfg.tips.length];

  const scoreColor = score >= 70 ? 'text-emerald-600' : score >= 45 ? 'text-amber-600' : 'text-rose-600';

  // Score dropped = this week lower than last week
  const scoreDropped = change != null && change < 0;
  // Always show suggestion card; title changes based on whether score dropped
  const libraryUrl = `${createPageUrl('PeptideLibrary')}?category=${cfg.libraryCategory}`;
  const CategoryIcon = CATEGORY_ICONS[category];

  return (
    <>
      <div className={cn('bg-white rounded-2xl border overflow-hidden', cfg.border)}>
        {/* Header row */}
        <div className={cn('px-4 pt-4 pb-3 flex items-start gap-3', cfg.bg)}>
          <span className="text-2xl mt-0.5">{cfg.icon}</span>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-slate-900">{cfg.label}</h3>
            {insights[0] && (
              <p className="text-xs text-slate-500 mt-0.5 leading-snug">{insights[0]}</p>
            )}
          </div>
          <div className="shrink-0 text-right flex flex-col items-end gap-0.5">
            <span className={cn('text-2xl font-bold', scoreColor)}>{score}</span>
            <span className="text-xs text-slate-400">/ 100</span>
            {change != null && (
              <span className={cn('text-xs flex items-center gap-0.5 font-medium', change > 0 ? 'text-emerald-600' : change < 0 ? 'text-rose-500' : 'text-slate-400')}>
                {change > 0 ? <TrendingUp className="w-3 h-3" /> : change < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                {change > 0 ? '+' : ''}{change} this week
              </span>
            )}
          </div>
        </div>

        {/* 7-day trend */}
        <div className="px-4 pt-2 pb-1">
          <p className="text-xs text-slate-400 mb-1">7-day trend</p>
          <CategoryTrendLine category={category} wellnessLogs={wellnessLogs} />
        </div>

        {/* Score bar */}
        <div className="px-4 pb-3">
          <Progress value={score} className="h-1.5" />
        </div>

        {/* Peptide suggestion card — always shown, triggered by score drop */}
        <div className={cn('mx-4 mb-3 rounded-xl border overflow-hidden', cfg.border)}>
          {/* Card content — blurred for non-premium */}
          <div className={cn('relative', !isPremium && 'select-none')}>
            {!isPremium && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white/70 backdrop-blur-sm rounded-xl px-4 text-center">
                <Lock className="w-5 h-5 text-slate-500" />
                <p className="text-xs font-medium text-slate-700">Unlock personalized peptide suggestions with Premium</p>
                <button
                  onClick={() => setUpgradeOpen(true)}
                  className="mt-1 text-xs bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1.5 rounded-full font-medium flex items-center gap-1"
                >
                  <Crown className="w-3 h-3" /> Upgrade
                </button>
              </div>
            )}
            <div className={cn('p-3', cfg.bg, !isPremium && 'blur-[2px]')}>
              <div className="flex gap-2 mb-2.5">
                {CategoryIcon && <CategoryIcon className={cn('w-4 h-4 shrink-0 mt-0.5', cfg.text)} />}
                <div>
                  <p className={cn('text-xs font-semibold', cfg.text)}>
                    {scoreDropped ? `Your ${cfg.label} score dipped this week` : `Explore ${cfg.label} Peptides`}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{cfg.suggestionText}</p>
                  <p className="text-xs text-slate-400 mt-1 italic">Educational only — not medical advice.</p>
                </div>
              </div>
              <div className={cn('w-full rounded-xl text-xs h-8 gap-1.5 flex items-center justify-center font-medium text-white bg-gradient-to-r', cfg.gradient)}>
                <BookOpen className="w-3 h-3" /> Explore in Peptide Library
              </div>
            </div>
          </div>
          {/* Tappable overlay for premium users */}
          {isPremium && (
            <Link to={libraryUrl} className="block -mt-[56px] h-[56px] relative z-10" />
          )}
        </div>

        {/* Expand / collapse */}
        <div className="px-4 pb-3 flex justify-end">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 py-1 px-2 rounded-lg hover:bg-slate-50 transition-colors"
          >
            {expanded ? <><ChevronUp className="w-3.5 h-3.5" /> Less</> : <><ChevronDown className="w-3.5 h-3.5" /> Details</>}
          </button>
        </div>

        {/* Expanded details */}
        {expanded && (
          <div className="border-t border-slate-100 px-4 py-4 space-y-4">
            {/* Insights */}
            {insights.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Insights</p>
                <ul className="space-y-1.5">
                  {insights.map((ins, i) => (
                    <li key={i} className={cn('text-xs rounded-lg px-3 py-2', cfg.bg, cfg.text)}>{ins}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Related goals */}
            {relGoals.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Related Goals</p>
                <div className="space-y-2">
                  {relGoals.map(g => {
                    const pct = g.target_value > 0 ? Math.min(Math.round(((g.current_value || 0) / g.target_value) * 100), 100) : 0;
                    const nextMilestone = (g.milestones || []).find(m => !m.completed);
                    return (
                      <div key={g.id} className="rounded-xl border border-slate-100 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-700 truncate">{g.title || g.goal_type}</span>
                          <span className="text-xs text-slate-500 shrink-0">{pct}%</span>
                        </div>
                        <Progress value={pct} className="h-1.5" />
                        {nextMilestone && (
                          <p className="text-xs text-slate-400">Next milestone: {nextMilestone.label}</p>
                        )}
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

            {/* Wellness tip */}
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Wellness Tip</p>
              <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 leading-relaxed">{tip}</p>
              <p className="text-xs text-slate-300 mt-1">Educational only — not medical advice.</p>
            </div>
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
            <p className="text-sm text-slate-600">Personalized peptide suggestions based on your weekly wellness insights are a Premium feature.</p>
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