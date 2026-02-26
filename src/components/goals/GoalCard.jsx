import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Pause, Play, Trash2, Check, Zap, Award, ChevronDown, ChevronUp, Lock, Crown, Plus, Calendar, Pill, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { GOAL_CATEGORIES, GOAL_PEPTIDE_MAP, SMART_CATEGORIES } from './goalConstants';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { EventBus } from '@/components/core/eventBus';
import { logGoalEntry, deleteFuturePendingEntries } from '@/components/goals/useGoalDailyEntries';
import { base44 } from '@/api/base44Client';

const SUGGESTED_ACTIONS = {
  recovery: ['Log BPC-157 dose', 'Track recovery score', 'Note inflammation levels'],
  performance: ['Log workout peptide', 'Track strength metrics', 'Note energy output'],
  sleep: ['Log DSIP/Epithalon dose', 'Rate sleep quality', 'Track sleep hours'],
  mood: ['Log Selank/Semax', 'Rate mood score', 'Track stress levels'],
  energy: ['Log morning peptide', 'Track energy level', 'Note fatigue'],
  focus: ['Log Semax dose', 'Rate focus score', 'Track cognitive clarity'],
  body_composition: ['Log protocol dose', 'Track body metrics', 'Note composition changes'],
  weight: ['Log semaglutide dose', 'Track weight', 'Note appetite changes'],
  consistency: ['Log today\'s dose', 'Build your streak', 'Check cycle schedule'],
  cycle_completion: ['Log next scheduled dose', 'Check cycle progress', 'Mark dose complete'],
  education: ['Read peptide research', 'Log a new peptide', 'Browse peptide library']
};

export default function GoalCard({ goal, trackedData, onAchieve, isPremium = false, quickLogTemplates = [], todayAlreadyLogged = false, goalEntries = [] }) {
  const [expanded, setExpanded] = useState(false);
  const [quickLogging, setQuickLogging] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const categoryInfo = GOAL_CATEGORIES.find(c => c.id === goal.goal_type) || GOAL_CATEGORIES[0];
  const smartCat = categoryInfo?.smartCategory ? SMART_CATEGORIES[categoryInfo.smartCategory] : null;
  const supportingPeptides = GOAL_PEPTIDE_MAP[goal.goal_type] || [];
  const suggestedActions = SUGGESTED_ACTIONS[goal.goal_type] || [];

  const {
    displayProgress = goal.current_value || 0,
    streak = goal.streak || 0,
    longestStreak = goal.longest_streak || 0,
    missedDays = 0,
    consistency = 0,
    milestones = goal.milestones || []
  } = trackedData || {};

  const progress = goal.target_value > 0 ? Math.min(100, (displayProgress / goal.target_value) * 100) : 0;
  const isComplete = progress >= 100;

  const completedMilestones = milestones.filter(m => m.completed).length;
  const nextMilestone = milestones.find(m => !m.completed);

  const displayMilestones = milestones.length > 0 ? milestones : [25, 50, 75, 100].map(pct => ({
    label: `${pct}%`,
    value: Math.round(goal.target_value * pct / 100),
    completed: displayProgress >= Math.round(goal.target_value * pct / 100)
  }));

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.UserGoal.update(id, data),
    onSuccess: () => EventBus.emit(EventBus.events.GOAL_UPDATED)
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      // Remove future pending calendar entries before deleting goal
      await deleteFuturePendingEntries(id);
      return base44.entities.UserGoal.delete(id);
    },
    onSuccess: () => EventBus.emit(EventBus.events.GOAL_DELETED)
  });

  const handleManualLog = async () => {
    if (todayAlreadyLogged) {
      toast.info("You've already logged this goal today.");
      return;
    }
    const result = await logGoalEntry(goal.id);
    if (result.alreadyLogged) {
      toast.info("You've already logged this goal today.");
      return;
    }
    const newVal = (goal.current_value || 0) + 1;
    const today = format(new Date(), 'yyyy-MM-dd');
    const nowAchieved = newVal >= goal.target_value;
    updateMutation.mutate({
      id: goal.id,
      data: { current_value: newVal, last_logged_date: today, ...(nowAchieved ? { status: 'achieved', achieved_at: today } : {}) }
    });
    if (nowAchieved) {
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
      onAchieve && onAchieve(goal);
    }
  };

  const handleMarkAchieved = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    updateMutation.mutate({ id: goal.id, data: { status: 'achieved', achieved_at: today } });
    confetti({ particleCount: 150, spread: 80, origin: { y: 0.55 } });
    onAchieve && onAchieve(goal);
  };

  const linkedTemplate = goal.linked_peptide
    ? quickLogTemplates.find(t => t.peptide_name?.trim().toLowerCase() === goal.linked_peptide?.trim().toLowerCase())
    : null;

  const handleQuickLog = async () => {
    if (!isPremium) { setUpgradeOpen(true); return; }
    if (!goal.linked_peptide) return;
    if (todayAlreadyLogged) {
      toast.info("You've already logged this goal today.");
      return;
    }
    setQuickLogging(true);
    const now = new Date();
    const dosage = linkedTemplate ? parseFloat(linkedTemplate.dosage) : 1;
    const unit = linkedTemplate ? linkedTemplate.unit : 'mcg';
    await base44.entities.PeptideLog.create({
      peptide_name: goal.linked_peptide,
      dosage,
      unit,
      date: format(now, 'yyyy-MM-dd'),
      time: format(now, 'HH:mm'),
      status: 'logged',
      notes: `Quick log from goal: ${goal.title || categoryInfo.label}`
    });
    // Mark today's goal entry as logged
    await logGoalEntry(goal.id);
    // Emit event so all pages refresh
    EventBus.emit(EventBus.events.LOG_GOAL);
    setQuickLogging(false);

    const newProgress = displayProgress + 1;
    const pct = goal.target_value > 0 ? Math.round((newProgress / goal.target_value) * 100) : 0;
    if (pct >= 100) {
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.55 } });
      toast.success('🏆 Goal complete! Amazing work!');
      handleMarkAchieved();
    } else if (streak >= 6) {
      toast.success(`🔥 ${streak + 1}-day streak! Keep going!`);
    } else if (pct >= 75) {
      toast.success(`💪 ${pct}% done — almost there!`);
    } else if (pct >= 50) {
      toast.success(`⚡ Halfway there! ${goal.target_value - newProgress} ${goal.unit_label || 'days'} to go.`);
    } else {
      toast.success('✅ Goal progress updated!');
    }
  };

  // Progress bar color by smart category
  const progressBarColor = isComplete
    ? 'bg-emerald-500'
    : smartCat?.id === 'Recovery' ? 'bg-emerald-500'
    : smartCat?.id === 'Performance' ? 'bg-blue-500'
    : smartCat?.id === 'Cognitive' ? 'bg-violet-500'
    : smartCat?.id === 'Longevity' ? 'bg-amber-500'
    : 'bg-slate-300';

  const priorityColor = { high: 'bg-red-100 text-red-600', medium: 'bg-amber-100 text-amber-600', low: 'bg-slate-100 text-slate-500' };

  return (
    <div className={cn(
      "bg-white rounded-2xl border overflow-hidden transition-all",
      goal.status === 'achieved' ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-100 hover:border-slate-200',
      goal.status === 'paused' && 'opacity-60'
    )}>
      <div className="p-5 pb-3">
        {/* Smart category badge */}
        {smartCat && (
          <div className={cn('inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full mb-2', smartCat.bgColor, smartCat.textColor)}>
            <span>{smartCat.icon}</span> {smartCat.label}
          </div>
        )}

        {/* Title row */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl shrink-0">{categoryInfo.icon}</span>
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 text-sm leading-tight truncate">
                {goal.title || categoryInfo.label}
              </h3>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span className={cn("text-xs font-medium px-1.5 py-0.5 rounded-full", priorityColor[goal.priority] || priorityColor.medium)}>
                  {goal.priority}
                </span>
                {goal.linked_peptide && (
                  <span className="text-xs bg-violet-50 text-violet-600 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                    <Zap className="w-2.5 h-2.5" /> Auto
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {goal.status === 'active' && isComplete && (
              <Button variant="ghost" size="icon" onClick={handleMarkAchieved} className="text-emerald-400 hover:text-emerald-600 h-7 w-7">
                <Award className="w-3.5 h-3.5" />
              </Button>
            )}
            {goal.status === 'active' && (
              <Button variant="ghost" size="icon" onClick={() => updateMutation.mutate({ id: goal.id, data: { status: 'paused' } })} className="text-slate-300 hover:text-amber-500 h-7 w-7">
                <Pause className="w-3.5 h-3.5" />
              </Button>
            )}
            {goal.status === 'paused' && (
              <Button variant="ghost" size="icon" onClick={() => updateMutation.mutate({ id: goal.id, data: { status: 'active' } })} className="text-slate-300 hover:text-emerald-500 h-7 w-7">
                <Play className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(goal.id)} className="text-slate-300 hover:text-red-500 h-7 w-7">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Progress</span>
            <span className="font-semibold text-slate-800">{displayProgress} / {goal.target_value} {goal.unit_label || 'days'}</span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className={cn("h-full rounded-full transition-all duration-700", progressBarColor)} style={{ width: `${progress}%` }} />
          </div>
          <div className="flex justify-between text-xs text-slate-400">
            <span>{Math.round(progress)}% complete</span>
            {nextMilestone && !isComplete && <span>Next: {nextMilestone.label}</span>}
          </div>
        </div>

        {/* Stats row */}
        <div className="flex gap-4 mt-3 pt-3 border-t border-slate-100">
          {streak > 0 && (
            <div className="text-center">
              <p className="text-base font-bold text-orange-500 leading-none">🔥 {streak}</p>
              <p className="text-xs text-slate-400 mt-0.5">streak</p>
            </div>
          )}
          <div className="text-center">
            <p className="text-base font-bold text-violet-600 leading-none">{consistency}%</p>
            <p className="text-xs text-slate-400 mt-0.5">consistency</p>
          </div>
          {longestStreak > 0 && (
            <div className="text-center">
              <p className="text-base font-bold text-blue-500 leading-none">{longestStreak}</p>
              <p className="text-xs text-slate-400 mt-0.5">best streak</p>
            </div>
          )}
          {missedDays > 0 && (
            <div className="text-center">
              <p className="text-base font-bold text-slate-400 leading-none">{missedDays}</p>
              <p className="text-xs text-slate-400 mt-0.5">missed</p>
            </div>
          )}
          {completedMilestones > 0 && (
            <div className="text-center">
              <p className="text-base font-bold text-amber-500 leading-none">🏅 {completedMilestones}</p>
              <p className="text-xs text-slate-400 mt-0.5">milestones</p>
            </div>
          )}
        </div>

        {/* Last logged */}
        {goal.last_logged_date && (
          <p className="text-[10px] text-slate-400 mt-2">
            Last logged: {format(new Date(goal.last_logged_date + 'T00:00:00'), 'MMM d, yyyy')}
          </p>
        )}
      </div>

      {/* Action bar */}
      {goal.status === 'active' && (
        <div className="px-5 pb-3">
          {goal.linked_peptide ? (
            <div className="flex gap-2">
              <div className="flex-1 bg-violet-50 rounded-xl px-3 py-2 text-xs text-violet-600 font-medium truncate">
                <Zap className="w-3 h-3 inline mr-1" />
                Auto: <strong>{goal.linked_peptide}</strong>
                {linkedTemplate && <span className="text-violet-400 ml-1">· {linkedTemplate.dosage}{linkedTemplate.unit}</span>}
              </div>
              {isPremium ? (
                todayAlreadyLogged ? (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 text-xs px-3 py-1.5 flex items-center gap-1 shrink-0 font-medium">
                    ✓ Logged today
                  </div>
                ) : (
                <Button
                  size="sm"
                  className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-xs gap-1 shrink-0"
                  onClick={handleQuickLog}
                  disabled={quickLogging}
                >
                  <Zap className="w-3 h-3" />
                  {quickLogging ? 'Logging...' : 'Quick Log'}
                </Button>
                )
              ) : (
                <Button
                  size="sm"
                  className="rounded-xl bg-slate-100 text-slate-400 text-xs gap-1 shrink-0"
                  onClick={() => setUpgradeOpen(true)}
                >
                  <Lock className="w-3 h-3" />
                  Quick Log
                </Button>
              )}
            </div>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1 rounded-xl text-xs h-8"
                onClick={() => updateMutation.mutate({ id: goal.id, data: { current_value: Math.max(0, (goal.current_value || 0) - 1) } })}>
                −1
              </Button>
              {todayAlreadyLogged ? (
                <div className="flex-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 text-xs h-8 flex items-center justify-center font-medium">
                  ✓ Logged today
                </div>
              ) : (
                <Button size="sm" className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs h-8"
                  onClick={handleManualLog} disabled={updateMutation.isPending}>
                  +1 Day
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Achieved badge */}
      {goal.status === 'achieved' && (
        <div className="px-5 pb-3">
          <div className="flex items-center gap-2 bg-emerald-100 rounded-xl px-3 py-2">
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="text-xs font-medium text-emerald-700">
              Achieved! {goal.achieved_at && format(new Date(goal.achieved_at + 'T00:00:00'), 'MMM d, yyyy')}
            </span>
          </div>
        </div>
      )}

      {/* Expand: Peptides + Actions + Calendar + Milestones */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-center gap-1 py-2 text-xs text-slate-400 hover:text-slate-600 border-t border-slate-100 transition-colors"
      >
        {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {expanded ? 'Less' : `Details · ${displayMilestones.filter(m => m.completed).length}/${displayMilestones.length} milestones`}
      </button>

      {expanded && (
        <div className="px-5 pb-4 space-y-4 border-t border-slate-50 pt-3">
          {/* Supporting peptides */}
          {supportingPeptides.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1">
                <Pill className="w-3 h-3" /> Supporting peptides (educational)
              </p>
              <div className="flex flex-wrap gap-1">
                {supportingPeptides.slice(0, 4).map(p => (
                  <span key={p} className={cn('text-[10px] px-2 py-0.5 rounded-full border font-medium',
                    goal.linked_peptide?.toLowerCase() === p.toLowerCase()
                      ? 'bg-violet-100 text-violet-700 border-violet-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  )}>
                    {p}
                    {goal.linked_peptide?.toLowerCase() === p.toLowerCase() && ' ✓'}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Suggested actions */}
          {suggestedActions.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1">
                <ArrowRight className="w-3 h-3" /> Suggested next actions
              </p>
              <div className="space-y-1">
                {suggestedActions.slice(0, 3).map((action, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-slate-500">
                    <div className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                    {action}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Calendar link */}
          <Link to={createPageUrl('CycleCalendar')} className="flex items-center gap-2 text-xs text-violet-600 hover:text-violet-800 transition-colors">
            <Calendar className="w-3 h-3" />
            View in calendar
          </Link>

          {/* Milestones */}
          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">Milestones</p>
            <div className="space-y-1.5">
              {displayMilestones.map((m, i) => (
                <div key={i} className={cn("flex items-center gap-2 text-xs", m.completed ? 'text-emerald-600' : 'text-slate-400')}>
                  <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                    m.completed ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300')}>
                    {m.completed && <Check className="w-2.5 h-2.5 text-white" />}
                  </div>
                  <span className="flex-1">{m.label}</span>
                  <span className="font-medium">{m.value} {goal.unit_label || 'days'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Premium upgrade modal */}
      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent className="sm:max-w-xs text-center">
          <DialogHeader>
            <DialogTitle className="text-center">Unlock Quick Log</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 pt-2 pb-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <Crown className="w-7 h-7 text-white" />
            </div>
            <div className="space-y-1.5 text-sm text-slate-600">
              {['One-tap peptide logging', 'Auto goal progress', 'Cycle-linked reminders', 'Advanced analytics'].map(f => (
                <div key={f} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
            <Link to={createPageUrl('Premium')} className="w-full">
              <Button className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 gap-2">
                <Crown className="w-4 h-4" /> Upgrade to Premium
              </Button>
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}