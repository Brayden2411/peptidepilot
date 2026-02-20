import React, { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { ChevronDown, ChevronUp, Crown, Zap, Lock, Settings, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import CategoryTrendLine from './CategoryTrendLine';
import { useUnifiedPeptideLog } from './useUnifiedPeptideLog';

const CATEGORY_CONFIG = {
  sleep: {
    label: 'Sleep', icon: '🌙',
    color: 'from-indigo-500 to-blue-600', bg: 'bg-indigo-50', border: 'border-indigo-100', text: 'text-indigo-700',
    goalTypes: ['sleep'],
    quickAction: { label: 'Log Check-in', action: 'wellness' },
    tips: [
      'Consistent sleep timing helps regulate your circadian rhythm.',
      'Cooler room temperatures are associated with deeper sleep stages.',
      'Limiting screen exposure before bed may improve sleep onset.'
    ]
  },
  recovery: {
    label: 'Recovery', icon: '💪',
    color: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-700',
    goalTypes: ['recovery', 'cycle_completion'],
    quickAction: { label: 'Quick Log Peptide', action: 'peptide', premium: true },
    tips: [
      'Active recovery on rest days can reduce muscle soreness.',
      'Hydration plays a key role in tissue repair and overall recovery.'
    ]
  },
  mood: {
    label: 'Mood', icon: '😊',
    color: 'from-rose-500 to-pink-600', bg: 'bg-rose-50', border: 'border-rose-100', text: 'text-rose-700',
    goalTypes: ['mood'],
    quickAction: { label: 'Log Check-in', action: 'wellness' },
    tips: [
      'Tracking mood patterns over time can reveal lifestyle correlations.',
      'Regular outdoor activity is associated with improved emotional wellbeing.'
    ]
  },
  energy: {
    label: 'Energy', icon: '⚡',
    color: 'from-amber-500 to-orange-500', bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700',
    goalTypes: ['energy', 'performance'],
    quickAction: { label: 'Log Check-in', action: 'wellness' },
    tips: [
      'Consistent meal timing helps maintain stable energy levels.',
      'Short walks after meals are linked to sustained afternoon energy.'
    ]
  },
  performance: {
    label: 'Performance', icon: '🎯',
    color: 'from-violet-500 to-purple-600', bg: 'bg-violet-50', border: 'border-violet-100', text: 'text-violet-700',
    goalTypes: ['performance', 'focus'],
    quickAction: { label: 'Quick Log Peptide', action: 'peptide', premium: true },
    tips: [
      'Mental performance tends to peak in the late morning for most people.',
      'Breaking tasks into focused intervals can improve sustained output.'
    ]
  }
};

function generateInsights(category, wellnessLogs, goals) {
  const cfg = CATEGORY_CONFIG[category];
  const recent = wellnessLogs.slice(0, 7);
  const fieldMap = { sleep: 'sleep_quality', recovery: 'recovery', mood: 'mood', energy: 'energy_level', performance: 'focus' };
  const field = fieldMap[category];
  const vals = recent.map(l => l[field]).filter(v => v != null);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const older = wellnessLogs.slice(7, 14);
  const olderVals = older.map(l => l[field]).filter(v => v != null);
  const olderAvg = olderVals.length ? olderVals.reduce((a, b) => a + b, 0) / olderVals.length : null;
  const insights = [];

  if (avg != null) {
    const trend = olderAvg != null ? avg - olderAvg : 0;
    if (trend > 0.5) insights.push(`${cfg.label} improved by ${trend.toFixed(1)} pts vs last week 📈`);
    else if (trend < -0.5) insights.push(`${cfg.label} dipped ${Math.abs(trend).toFixed(1)} pts vs last week — worth monitoring`);
    else if (avg >= 7) insights.push(`Solid ${cfg.label.toLowerCase()} averaging ${avg.toFixed(1)}/10 this week!`);
    else if (avg < 5) insights.push(`${cfg.label} below average this week (${avg.toFixed(1)}/10)`);
  }

  const logDays = new Set(recent.map(l => l.date));
  if (logDays.size >= 5) insights.push(`Great consistency — ${logDays.size}/7 days logged`);
  else if (logDays.size <= 2) insights.push(`Only ${logDays.size} logs this week — track more for better insights`);

  const relGoal = goals.find(g => cfg.goalTypes.includes(g.goal_type) && g.status === 'active');
  if (relGoal) {
    const pct = relGoal.target_value > 0 ? Math.round(((relGoal.current_value || 0) / relGoal.target_value) * 100) : 0;
    insights.push(`Goal "${relGoal.title || relGoal.goal_type}": ${pct}% complete`);
  }

  return insights.slice(0, 2);
}

/** Top N peptides by frequency in logs */
function topPeptidesByFrequency(peptideLogs, n = 8) {
  const counts = {};
  for (const l of peptideLogs) {
    if (l.peptide_name) counts[l.peptide_name] = (counts[l.peptide_name] || 0) + 1;
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name]) => name);
}

export default function WellnessCategoryCard({
  category,
  score,
  wellnessLogs,
  goals,
  peptideLogs,
  cycles = [],
  quickLogTemplates = [],
  isPremium,
  onLogWellness,
  // User-selected peptide mapping stored in parent: { sleep: 'DSIP', recovery: 'BPC-157', ... }
  categoryPeptides = {},
  onSetCategoryPeptide,
}) {
  const [expanded, setExpanded] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [selectOpen, setSelectOpen] = useState(false);
  const [pendingPeptide, setPendingPeptide] = useState('');

  const cfg = CATEGORY_CONFIG[category];
  const relGoals = goals.filter(g => cfg.goalTypes.includes(g.goal_type) && g.status === 'active');
  const nextCycle = cycles.find(c => cfg.goalTypes.some(t => c.category?.toLowerCase().includes(t)));

  const insights = generateInsights(category, wellnessLogs, goals);
  const tip = cfg.tips[Math.floor(Date.now() / 86400000) % cfg.tips.length];

  // The peptide for this category: user-selected > first related goal's linked peptide > first template
  const assignedPeptide =
    categoryPeptides[category] ||
    relGoals.find(g => g.linked_peptide)?.linked_peptide ||
    (quickLogTemplates[0]?.peptide_name) ||
    null;

  // Top peptides from logs for auto-suggest
  const topPeptides = useMemo(() => topPeptidesByFrequency(peptideLogs), [peptideLogs]);
  const allPeptideOptions = [...new Set([...topPeptides, ...quickLogTemplates.map(t => t.peptide_name).filter(Boolean)])];

  // Template for the assigned peptide (for dosage)
  const assignedTemplate = quickLogTemplates.find(
    t => t.peptide_name?.trim().toLowerCase() === assignedPeptide?.trim().toLowerCase()
  );

  const logMutation = useUnifiedPeptideLog();

  const handleQuickAction = () => {
    const action = cfg.quickAction;
    if (action.action === 'wellness') {
      onLogWellness?.();
      return;
    }
    // peptide action
    if (!isPremium) { setUpgradeOpen(true); return; }
    if (!assignedPeptide) {
      setSelectOpen(true);
      return;
    }
    logMutation.mutate({
      peptide_name: assignedPeptide,
      dosage: assignedTemplate ? parseFloat(assignedTemplate.dosage) : 1,
      unit: assignedTemplate?.unit || 'mcg',
      notes: `Quick log from Wellness — ${cfg.label}`,
    });
  };

  const handleGoalQuickLog = (g) => {
    if (!isPremium) { setUpgradeOpen(true); return; }
    const tmpl = quickLogTemplates.find(t => t.peptide_name?.trim().toLowerCase() === g.linked_peptide?.trim().toLowerCase());
    logMutation.mutate({
      peptide_name: g.linked_peptide,
      dosage: tmpl ? parseFloat(tmpl.dosage) : 1,
      unit: tmpl?.unit || 'mcg',
      notes: `Quick log from Wellness — ${g.title || g.goal_type}`,
    });
  };

  const scoreColor = score >= 70 ? 'text-emerald-600' : score >= 45 ? 'text-amber-600' : 'text-rose-600';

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
          <div className="text-right shrink-0">
            <span className={cn('text-xl font-bold', scoreColor)}>{score}</span>
            <span className="text-xs text-slate-400 block">/ 100</span>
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

        {/* Quick action row */}
        <div className="px-4 pb-3 flex items-center gap-2">
          {/* Assigned peptide badge */}
          {cfg.quickAction.action === 'peptide' && assignedPeptide && isPremium && (
            <span className={cn('text-xs px-2 py-1 rounded-lg font-medium flex-shrink-0', cfg.bg, cfg.text)}>
              {assignedPeptide}
            </span>
          )}

          <Button
            size="sm"
            className={cn('rounded-xl text-xs gap-1.5 flex-1', `bg-gradient-to-r ${cfg.color} text-white hover:opacity-90`)}
            onClick={handleQuickAction}
            disabled={logMutation.isPending}
          >
            {cfg.quickAction.premium && !isPremium && <Lock className="w-3 h-3" />}
            {logMutation.isPending ? 'Logging...' : cfg.quickAction.label}
          </Button>

          {/* Change peptide button for peptide-action categories */}
          {cfg.quickAction.action === 'peptide' && isPremium && (
            <button
              onClick={() => { setPendingPeptide(assignedPeptide || ''); setSelectOpen(true); }}
              className="p-2 rounded-xl hover:bg-slate-50 text-slate-400"
              title="Change peptide"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={() => setExpanded(!expanded)}
            className="p-2 rounded-xl hover:bg-slate-50 text-slate-400"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {/* Auto-suggest banner */}
        {cfg.quickAction.action === 'peptide' && isPremium && !categoryPeptides[category] && topPeptides[0] && !assignedPeptide && (
          <div className={cn('mx-4 mb-3 rounded-xl px-3 py-2 flex items-center justify-between gap-2', cfg.bg)}>
            <p className="text-xs text-slate-600">
              You often log <strong>{topPeptides[0]}</strong> — use for {cfg.label}?
            </p>
            <Button
              size="sm"
              className={cn('text-xs h-7 rounded-lg bg-gradient-to-r', cfg.color)}
              onClick={() => onSetCategoryPeptide?.(category, topPeptides[0])}
            >
              Use
            </Button>
          </div>
        )}

        {/* Expanded section */}
        {expanded && (
          <div className="border-t border-slate-100 px-4 py-4 space-y-4">
            {/* Insights */}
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
                        {g.linked_peptide && (
                          isPremium ? (
                            <Button
                              size="sm"
                              className={cn('rounded-lg text-xs gap-1 h-7 bg-gradient-to-r', cfg.color)}
                              onClick={() => handleGoalQuickLog(g)}
                              disabled={logMutation.isPending}
                            >
                              <Zap className="w-3 h-3" />
                              Quick Log {g.linked_peptide}
                            </Button>
                          ) : (
                            <button onClick={() => setUpgradeOpen(true)} className="text-xs text-amber-600 flex items-center gap-1">
                              <Crown className="w-3 h-3" /> Premium to quick log
                            </button>
                          )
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

      {/* Select peptide dialog */}
      <Dialog open={selectOpen} onOpenChange={setSelectOpen}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Peptide for {cfg.label}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-xs text-slate-500">Choose which peptide to log when you tap Quick Log on {cfg.label}.</p>
            <Select value={pendingPeptide} onValueChange={setPendingPeptide}>
              <SelectTrigger className="rounded-xl h-11">
                <SelectValue placeholder="Select peptide" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {allPeptideOptions.map(name => (
                  <SelectItem key={name} value={name}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              className={cn('w-full rounded-xl bg-gradient-to-r', cfg.color)}
              disabled={!pendingPeptide}
              onClick={() => {
                onSetCategoryPeptide?.(category, pendingPeptide);
                setSelectOpen(false);
                // Immediately log if we just selected
                logMutation.mutate({
                  peptide_name: pendingPeptide,
                  dosage: assignedTemplate ? parseFloat(assignedTemplate.dosage) : 1,
                  unit: assignedTemplate?.unit || 'mcg',
                  notes: `Quick log from Wellness — ${cfg.label}`,
                });
              }}
            >
              <Check className="w-4 h-4 mr-2" /> Set & Log Now
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
            <p className="text-sm text-slate-600">Quick Log and Dynamic Scores are Premium features.</p>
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