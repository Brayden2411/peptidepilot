import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { ChevronDown, ChevronUp, Crown, Zap, Target, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import CategoryTrendLine from './CategoryTrendLine';
import { toast } from 'sonner';

const CATEGORY_CONFIG = {
  sleep: {
    label: 'Sleep',
    icon: '🌙',
    color: 'from-indigo-500 to-blue-600',
    bg: 'bg-indigo-50',
    border: 'border-indigo-100',
    text: 'text-indigo-700',
    goalTypes: ['sleep'],
    quickAction: { label: 'Log Sleep', action: 'wellness' },
    tips: [
      'Consistent sleep timing helps regulate your circadian rhythm.',
      'Cooler room temperatures are associated with deeper sleep stages.',
      'Limiting screen exposure before bed may improve sleep onset.'
    ]
  },
  recovery: {
    label: 'Recovery',
    icon: '💪',
    color: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-100',
    text: 'text-emerald-700',
    goalTypes: ['recovery', 'cycle_completion'],
    quickAction: { label: 'Quick Log Peptide', action: 'peptide', premium: true },
    tips: [
      'Active recovery on rest days can reduce muscle soreness.',
      'Hydration plays a key role in tissue repair and overall recovery.'
    ]
  },
  mood: {
    label: 'Mood',
    icon: '😊',
    color: 'from-rose-500 to-pink-600',
    bg: 'bg-rose-50',
    border: 'border-rose-100',
    text: 'text-rose-700',
    goalTypes: ['mood'],
    quickAction: { label: 'Log Mood', action: 'wellness' },
    tips: [
      'Tracking mood patterns over time can reveal lifestyle correlations.',
      'Regular outdoor activity is associated with improved emotional wellbeing.'
    ]
  },
  energy: {
    label: 'Energy',
    icon: '⚡',
    color: 'from-amber-500 to-orange-500',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
    text: 'text-amber-700',
    goalTypes: ['energy', 'performance'],
    quickAction: { label: 'Log Energy', action: 'wellness' },
    tips: [
      'Consistent meal timing helps maintain stable energy levels.',
      'Short walks after meals are linked to sustained afternoon energy.'
    ]
  },
  performance: {
    label: 'Performance',
    icon: '🎯',
    color: 'from-violet-500 to-purple-600',
    bg: 'bg-violet-50',
    border: 'border-violet-100',
    text: 'text-violet-700',
    goalTypes: ['performance', 'focus'],
    quickAction: { label: 'Log Focus', action: 'wellness' },
    tips: [
      'Mental performance tends to peak in the late morning for most people.',
      'Breaking tasks into focused intervals can improve sustained output.'
    ]
  }
};

function generateInsights(category, wellnessLogs, goals, peptideLogs, cycles) {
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
    if (trend > 0.5) insights.push(`Your ${cfg.label.toLowerCase()} score improved by ${trend.toFixed(1)} points vs last week. 📈`);
    else if (trend < -0.5) insights.push(`Your ${cfg.label.toLowerCase()} score dipped by ${Math.abs(trend).toFixed(1)} points vs last week — worth monitoring.`);
    else if (avg >= 7) insights.push(`Solid ${cfg.label.toLowerCase()} score averaging ${avg.toFixed(1)}/10 this week. Keep it up!`);
    else if (avg < 5) insights.push(`Your ${cfg.label.toLowerCase()} has been below average this week (avg ${avg.toFixed(1)}/10). Consider adjusting your routine.`);
  }

  // Logging streak
  const logDays = new Set(recent.map(l => l.date));
  if (logDays.size >= 5) insights.push(`Great logging consistency — ${logDays.size} of 7 days checked in!`);
  else if (logDays.size <= 2) insights.push(`Only ${logDays.size} logs this week — more consistent tracking gives better insights.`);

  // Related goals
  const relGoals = goals.filter(g => cfg.goalTypes.includes(g.goal_type) && g.status === 'active');
  if (relGoals.length) {
    const top = relGoals[0];
    const pct = top.target_value > 0 ? Math.round(((top.current_value || 0) / top.target_value) * 100) : 0;
    insights.push(`Goal "${top.title || top.goal_type}": ${pct}% complete.`);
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
  quickLogTemplates = [],
  isPremium,
  onLogWellness
}) {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [quickLogging, setQuickLogging] = useState(false);

  const cfg = CATEGORY_CONFIG[category];
  const relGoals = goals.filter(g => cfg.goalTypes.includes(g.goal_type) && g.status === 'active');

  // Cycle integration for recovery/performance
  const relCycles = cycles.filter(c => cfg.goalTypes.some(t => c.category?.toLowerCase().includes(t) || c.peptide_name));
  const nextCycle = relCycles[0] || null;

  const insights = generateInsights(category, wellnessLogs, goals, peptideLogs, cycles);
  const tip = cfg.tips[Math.floor(Date.now() / 86400000) % cfg.tips.length];

  const quickLogMutation = useMutation({
    mutationFn: async (template) => {
      const now = new Date();
      await base44.entities.PeptideLog.create({
        peptide_name: template.peptide_name,
        dosage: parseFloat(template.dosage),
        unit: template.unit || 'mcg',
        date: format(now, 'yyyy-MM-dd'),
        time: format(now, 'HH:mm'),
        notes: `Quick log from Wellness — ${cfg.label}`
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
      queryClient.refetchQueries({ queryKey: ['peptideLogs'] });
      setQuickLogging(false);
      toast.success('Peptide logged!');
    }
  });

  const handleQuickAction = () => {
    const action = cfg.quickAction;
    if (action.action === 'wellness') {
      onLogWellness?.();
      return;
    }
    if (action.action === 'peptide') {
      if (!isPremium) { setUpgradeOpen(true); return; }
      const template = quickLogTemplates[0];
      if (!template) { toast.info('No quick log templates set up. Add one on the Goals page.'); return; }
      setQuickLogging(true);
      quickLogMutation.mutate(template);
    }
  };

  const scoreColor = score >= 70 ? 'text-emerald-600' : score >= 45 ? 'text-amber-600' : 'text-rose-600';
  const scoreBg = score >= 70 ? 'bg-emerald-50' : score >= 45 ? 'bg-amber-50' : 'bg-rose-50';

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
          <div className={cn('text-right shrink-0')}>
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

        {/* Quick action */}
        <div className="px-4 pb-3 flex items-center gap-2">
          <Button
            size="sm"
            className={cn('rounded-xl text-xs gap-1.5 flex-1', `bg-gradient-to-r ${cfg.color} text-white hover:opacity-90`)}
            onClick={handleQuickAction}
            disabled={quickLogging}
          >
            {cfg.quickAction.premium && !isPremium && <Lock className="w-3 h-3" />}
            {quickLogging ? 'Logging...' : cfg.quickAction.label}
          </Button>
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-2 rounded-xl hover:bg-slate-50 text-slate-400"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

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
                          <div className="flex items-center gap-1.5">
                            {isPremium ? (
                              <Button
                                size="sm"
                                className={cn('rounded-lg text-xs gap-1 h-7 bg-gradient-to-r', cfg.color)}
                                onClick={() => {
                                  const tmpl = quickLogTemplates.find(t => t.peptide_name?.trim().toLowerCase() === g.linked_peptide?.trim().toLowerCase());
                                  if (!tmpl && !isPremium) { setUpgradeOpen(true); return; }
                                  const now = new Date();
                                  base44.entities.PeptideLog.create({
                                    peptide_name: g.linked_peptide,
                                    dosage: tmpl ? parseFloat(tmpl.dosage) : 1,
                                    unit: tmpl?.unit || 'mcg',
                                    date: format(now, 'yyyy-MM-dd'),
                                    time: format(now, 'HH:mm'),
                                    notes: `Quick log from Wellness — ${g.title || g.goal_type}`
                                  }).then(() => {
                                    queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
                                    toast.success('Logged!');
                                  });
                                }}
                              >
                                <Zap className="w-3 h-3" />
                                Quick Log {g.linked_peptide}
                              </Button>
                            ) : (
                              <button onClick={() => setUpgradeOpen(true)} className="text-xs text-amber-600 flex items-center gap-1">
                                <Crown className="w-3 h-3" /> Premium to quick log
                              </button>
                            )}
                          </div>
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