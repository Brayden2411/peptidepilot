import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Crown, BookOpen, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import CategoryTrendLine from './CategoryTrendLine';

const CATEGORY_CONFIG = {
  sleep: {
    label: 'Sleep', icon: '🌙',
    color: 'from-indigo-500 to-blue-600', bg: 'bg-indigo-50', border: 'border-indigo-100', text: 'text-indigo-700',
    goalTypes: ['sleep'],
    libraryCategory: 'sleep',
    peptideSuggestion: 'Explore peptides commonly researched for sleep quality and circadian regulation.',
    tips: [
      'Consistent sleep timing helps regulate your circadian rhythm.',
      'Cooler room temperatures are associated with deeper sleep stages.',
    ]
  },
  recovery: {
    label: 'Recovery', icon: '💪',
    color: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-700',
    goalTypes: ['recovery', 'cycle_completion'],
    libraryCategory: 'recovery',
    peptideSuggestion: 'Explore peptides commonly researched for tissue repair and recovery routines.',
    tips: [
      'Active recovery on rest days can reduce muscle soreness.',
      'Hydration plays a key role in tissue repair and overall recovery.',
    ]
  },
  mood: {
    label: 'Mood', icon: '😊',
    color: 'from-rose-500 to-pink-600', bg: 'bg-rose-50', border: 'border-rose-100', text: 'text-rose-700',
    goalTypes: ['mood'],
    libraryCategory: 'cognition',
    peptideSuggestion: 'Explore peptides commonly researched for mood and stress response support.',
    tips: [
      'Tracking mood patterns over time can reveal lifestyle correlations.',
      'Regular outdoor activity is associated with improved emotional wellbeing.',
    ]
  },
  energy: {
    label: 'Energy', icon: '⚡',
    color: 'from-amber-500 to-orange-500', bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700',
    goalTypes: ['energy', 'performance'],
    libraryCategory: 'metabolism',
    peptideSuggestion: 'Explore peptides commonly researched for metabolic energy and vitality.',
    tips: [
      'Consistent meal timing helps maintain stable energy levels.',
      'Short walks after meals are linked to sustained afternoon energy.',
    ]
  },
  performance: {
    label: 'Performance', icon: '🎯',
    color: 'from-violet-500 to-purple-600', bg: 'bg-violet-50', border: 'border-violet-100', text: 'text-violet-700',
    goalTypes: ['performance', 'focus'],
    libraryCategory: 'performance',
    peptideSuggestion: 'Explore peptides commonly researched for focus, cognitive output, and performance.',
    tips: [
      'Mental performance tends to peak in the late morning for most people.',
      'Breaking tasks into focused intervals can improve sustained output.',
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

function computeWeeklyChange(category, wellnessLogs) {
  const field = FIELD_MAP[category];
  const recent = wellnessLogs.slice(0, 7);
  const older = wellnessLogs.slice(7, 14);
  const avg = (arr) => {
    const vals = arr.map(l => l[field]).filter(v => v != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };
  const cur = avg(recent);
  const prev = avg(older);
  if (cur == null || prev == null) return null;
  return +(cur - prev).toFixed(1);
}

function generateInsights(category, wellnessLogs, goals) {
  const cfg = CATEGORY_CONFIG[category];
  const field = FIELD_MAP[category];
  const recent = wellnessLogs.slice(0, 7);
  const vals = recent.map(l => l[field]).filter(v => v != null);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const change = computeWeeklyChange(category, wellnessLogs);
  const insights = [];

  if (avg != null) {
    if (change != null && change > 0.5) insights.push(`${cfg.label} improved by +${change} pts vs last week 📈`);
    else if (change != null && change < -0.5) insights.push(`${cfg.label} dipped ${change} pts vs last week`);
    else if (avg >= 7) insights.push(`Solid ${cfg.label.toLowerCase()} averaging ${avg.toFixed(1)}/10 this week`);
    else if (avg < 5) insights.push(`${cfg.label} below average this week (avg ${avg.toFixed(1)}/10)`);
  }

  const logDays = new Set(recent.map(l => l.date));
  if (logDays.size >= 5) insights.push(`Great consistency — ${logDays.size}/7 days logged`);
  else if (logDays.size <= 2) insights.push(`Only ${logDays.size} logs this week — more tracking = better insights`);

  const relGoal = goals.find(g => cfg.goalTypes.includes(g.goal_type) && g.status === 'active');
  if (relGoal) {
    const pct = relGoal.target_value > 0 ? Math.round(((relGoal.current_value || 0) / relGoal.target_value) * 100) : 0;
    insights.push(`Goal "${relGoal.title || relGoal.goal_type}": ${pct}% complete`);
  }

  return insights.slice(0, 2);
}

export default function WellnessCategoryCard({
  category,
  score,
  wellnessLogs,
  goals,
  peptideLogs,
  cycles = [],
  isPremium,
  onLogWellness,
}) {
  const [expanded, setExpanded] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const cfg = CATEGORY_CONFIG[category];
  const relGoals = goals.filter(g => cfg.goalTypes.includes(g.goal_type) && g.status === 'active');
  const nextCycle = cycles.find(c => cfg.goalTypes.some(t => c.category?.toLowerCase().includes(t)));
  const insights = generateInsights(category, wellnessLogs, goals);
  const weeklyChange = computeWeeklyChange(category, wellnessLogs);
  const tip = cfg.tips[Math.floor(Date.now() / 86400000) % cfg.tips.length];

  const scoreColor = score >= 70 ? 'text-emerald-600' : score >= 45 ? 'text-amber-600' : 'text-rose-600';

  // Show peptide suggestion only when score dipped
  const showSuggestion = weeklyChange != null && weeklyChange < -0.5;

  const libraryUrl = createPageUrl('PeptideLibrary') + `?category=${cfg.libraryCategory}`;

  return (
    <>
      <div className={cn('bg-white rounded-2xl border overflow-hidden', cfg.border)}>
        {/* Header */}
        <div className={cn('p-4 flex items-center gap-3', cfg.bg)}>
          <span className="text-2xl">{cfg.icon}</span>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-slate-900">{cfg.label}</h3>
            {insights[0] && <p className="text-xs text-slate-500 truncate mt-0.5">{insights[0]}</p>}
          </div>
          <div className="text-right shrink-0 flex flex-col items-end gap-1">
            <span className={cn('text-xl font-bold', scoreColor)}>{score}</span>
            <span className="text-xs text-slate-400">/ 100</span>
            {weeklyChange != null && (
              <span className={cn('text-xs flex items-center gap-0.5', weeklyChange > 0 ? 'text-emerald-600' : weeklyChange < 0 ? 'text-rose-500' : 'text-slate-400')}>
                {weeklyChange > 0 ? <TrendingUp className="w-3 h-3" /> : weeklyChange < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                {weeklyChange > 0 ? '+' : ''}{weeklyChange}
              </span>
            )}
          </div>
        </div>

        {/* Trend line */}
        <div className="px-4 pt-3 pb-1">
          <p className="text-xs text-slate-400 mb-1">7-day trend</p>
          <CategoryTrendLine category={category} wellnessLogs={wellnessLogs} />
        </div>

        {/* Score bar */}
        <div className="px-4 py-3">
          <Progress value={score} className="h-2" />
        </div>

        {/* Peptide Suggestion Banner (premium, score dipped) */}
        {showSuggestion && (
          <div className={cn('mx-4 mb-3 rounded-xl px-4 py-3', cfg.bg)}>
            <div className="flex items-start gap-2 mb-2">
              <BookOpen className={cn('w-4 h-4 shrink-0 mt-0.5', cfg.text)} />
              <div className="flex-1">
                <p className={cn('text-xs font-semibold', cfg.text)}>Weekly Insight</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Your {cfg.label.toLowerCase()} score dipped this week. {cfg.peptideSuggestion}
                </p>
                <p className="text-xs text-slate-400 mt-1 italic">Educational only — not medical advice.</p>
              </div>
            </div>
            {isPremium ? (
              <Link to={libraryUrl}>
                <Button size="sm" className={cn('w-full rounded-xl text-xs gap-1.5 bg-gradient-to-r', cfg.color)}>
                  <BookOpen className="w-3 h-3" /> Explore in Peptide Library
                </Button>
              </Link>
            ) : (
              <button onClick={() => setUpgradeOpen(true)} className={cn('w-full text-xs flex items-center justify-center gap-1.5 py-2 rounded-xl border', cfg.border, cfg.text)}>
                <Crown className="w-3 h-3" /> Unlock Peptide Suggestions (Premium)
              </button>
            )}
          </div>
        )}

        {/* Expand toggle */}
        <div className="px-4 pb-3 flex justify-end">
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-2 rounded-xl hover:bg-slate-50 text-slate-400 flex items-center gap-1 text-xs"
          >
            {expanded ? <><ChevronUp className="w-4 h-4" /> Less</> : <><ChevronDown className="w-4 h-4" /> Details</>}
          </button>
        </div>

        {/* Expanded section */}
        {expanded && (
          <div className="border-t border-slate-100 px-4 py-4 space-y-4">
            {/* All insights */}
            {insights.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Insights</p>
                <ul className="space-y-1">
                  {insights.map((ins, i) => (
                    <li key={i} className={cn('text-xs rounded-lg px-3 py-2', cfg.bg, cfg.text)}>{ins}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Related Goals */}
            {relGoals.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Related Goals</p>
                <div className="space-y-2">
                  {relGoals.map(g => {
                    const pct = g.target_value > 0 ? Math.min(Math.round(((g.current_value || 0) / g.target_value) * 100), 100) : 0;
                    const nextMilestone = (g.milestones || []).find(m => !m.completed);
                    return (
                      <div key={g.id} className="rounded-xl border border-slate-100 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-slate-700 truncate">{g.title || g.goal_type}</span>
                          <span className="text-xs text-slate-500 shrink-0 ml-2">{pct}%</span>
                        </div>
                        <Progress value={pct} className="h-1.5" />
                        {nextMilestone && (
                          <p className="text-xs text-slate-400">Next milestone: {nextMilestone.label} at {nextMilestone.value}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cycle integration */}
            {nextCycle && (
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Active Cycle</p>
                <div className={cn('rounded-xl px-3 py-2 text-xs', cfg.bg, cfg.text)}>
                  <p className="font-medium">{nextCycle.peptide_name || 'Cycle'}</p>
                  {nextCycle.next_dose_date && <p className="text-slate-500 mt-0.5">Next dose: {nextCycle.next_dose_date}</p>}
                </div>
              </div>
            )}

            {/* Wellness tip */}
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Wellness Tip</p>
              <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">{tip}</p>
              <p className="text-xs text-slate-300 mt-1">Educational content only — not medical advice.</p>
            </div>
          </div>
        )}
      </div>

      {/* Premium upgrade modal */}
      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent className="sm:max-w-xs text-center">
          <DialogHeader>
            <DialogTitle className="text-center">Premium Feature</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 pt-2 pb-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <Crown className="w-7 h-7 text-white" />
            </div>
            <p className="text-sm text-slate-600">Peptide suggestions based on your weekly insights are a Premium feature.</p>
            <Link to={createPageUrl('Premium')} className="w-full">
              <Button className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 gap-2">
                <Crown className="w-4 h-4" /> Upgrade to Premium
              </Button>
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}