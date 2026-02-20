import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Pause, Play, Trash2, Check, Zap, Award, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { GOAL_CATEGORIES } from './goalConstants';
import confetti from 'canvas-confetti';

export default function GoalCard({ goal, peptideLogs, onAchieve }) {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);

  const categoryInfo = GOAL_CATEGORIES.find(c => c.id === goal.goal_type) || GOAL_CATEGORIES[0];

  // Auto-progress: count logs for linked peptide
  const autoProgress = React.useMemo(() => {
    if (!goal.linked_peptide || !peptideLogs?.length) return null;
    const uniqueDays = new Set(
      peptideLogs
        .filter(l => l.peptide_name === goal.linked_peptide)
        .map(l => l.date)
    );
    return uniqueDays.size;
  }, [goal.linked_peptide, peptideLogs]);

  const displayProgress = autoProgress !== null ? autoProgress : (goal.current_value || 0);
  const progress = goal.target_value > 0 ? Math.min(100, (displayProgress / goal.target_value) * 100) : 0;
  const isComplete = progress >= 100;

  // Streak from logs
  const streak = goal.streak || 0;
  const consistency = goal.target_value > 0
    ? Math.round((displayProgress / goal.target_value) * 100)
    : 0;

  // Milestones
  const milestones = goal.milestones || [];
  const nextMilestone = milestones.find(m => !m.completed && displayProgress < m.value);
  const completedMilestones = milestones.filter(m => displayProgress >= m.value).length;

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.UserGoal.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.UserGoal.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] })
  });

  const handleManualLog = () => {
    const newVal = (goal.current_value || 0) + 1;
    const today = format(new Date(), 'yyyy-MM-dd');
    const nowAchieved = newVal >= goal.target_value;
    updateMutation.mutate({
      id: goal.id,
      data: {
        current_value: newVal,
        last_logged_date: today,
        ...(nowAchieved ? { status: 'achieved', achieved_at: today } : {})
      }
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

  const priorityColor = { high: 'bg-red-100 text-red-600', medium: 'bg-amber-100 text-amber-600', low: 'bg-slate-100 text-slate-500' };
  const progressColor = isComplete ? 'bg-emerald-500' : progress >= 75 ? 'bg-violet-500' : progress >= 50 ? 'bg-blue-500' : 'bg-slate-400';

  return (
    <div className={cn(
      "bg-white rounded-2xl border overflow-hidden transition-all",
      goal.status === 'achieved' ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-100',
      goal.status === 'paused' && 'opacity-60'
    )}>
      {/* Header */}
      <div className="p-5 pb-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-2xl shrink-0">{categoryInfo.icon}</span>
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 truncate">
                {goal.title || categoryInfo.label}
              </h3>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="text-xs text-slate-400">{goal.category || categoryInfo.category}</span>
                <span className={cn("text-xs font-medium px-1.5 py-0.5 rounded-full", priorityColor[goal.priority] || priorityColor.medium)}>
                  {goal.priority}
                </span>
                {goal.linked_peptide && (
                  <span className="text-xs bg-violet-50 text-violet-600 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                    <Zap className="w-2.5 h-2.5" /> Auto
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {goal.status === 'active' && isComplete && (
              <Button variant="ghost" size="icon" onClick={handleMarkAchieved} className="text-emerald-400 hover:text-emerald-600 h-8 w-8">
                <Award className="w-4 h-4" />
              </Button>
            )}
            {goal.status === 'active' && (
              <Button variant="ghost" size="icon" onClick={() => updateMutation.mutate({ id: goal.id, data: { status: 'paused' } })} className="text-slate-300 hover:text-amber-500 h-8 w-8">
                <Pause className="w-4 h-4" />
              </Button>
            )}
            {goal.status === 'paused' && (
              <Button variant="ghost" size="icon" onClick={() => updateMutation.mutate({ id: goal.id, data: { status: 'active' } })} className="text-slate-300 hover:text-emerald-500 h-8 w-8">
                <Play className="w-4 h-4" />
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(goal.id)} className="text-slate-300 hover:text-red-500 h-8 w-8">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Progress */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Progress</span>
            <span className="font-semibold text-slate-800">
              {displayProgress} / {goal.target_value} {goal.unit_label || 'days'}
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className={cn("h-full rounded-full transition-all duration-500", progressColor)} style={{ width: `${progress}%` }} />
          </div>
          <div className="flex justify-between text-xs text-slate-400">
            <span>{Math.round(progress)}% complete</span>
            {nextMilestone && <span>Next: {nextMilestone.label} at {nextMilestone.value}</span>}
          </div>
        </div>

        {/* Streak & stats */}
        {(streak > 0 || consistency > 0) && (
          <div className="flex gap-4 mt-3 pt-3 border-t border-slate-100">
            {streak > 0 && (
              <div className="text-center">
                <p className="text-lg font-bold text-orange-500">🔥 {streak}</p>
                <p className="text-xs text-slate-400">streak</p>
              </div>
            )}
            <div className="text-center">
              <p className="text-lg font-bold text-violet-600">{consistency}%</p>
              <p className="text-xs text-slate-400">consistency</p>
            </div>
            {completedMilestones > 0 && (
              <div className="text-center">
                <p className="text-lg font-bold text-amber-500">🏅 {completedMilestones}</p>
                <p className="text-xs text-slate-400">milestones</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action bar */}
      {goal.status === 'active' && (
        <div className="px-5 pb-4">
          {goal.linked_peptide ? (
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-violet-50 rounded-xl px-3 py-2 text-xs text-violet-600 font-medium">
                <Zap className="w-3 h-3 inline mr-1" />
                Auto-tracked from <strong>{goal.linked_peptide}</strong> logs
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1 rounded-xl text-xs"
                onClick={() => updateMutation.mutate({ id: goal.id, data: { current_value: Math.max(0, (goal.current_value || 0) - 1) } })}>
                −1
              </Button>
              <Button size="sm" className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs"
                onClick={handleManualLog} disabled={updateMutation.isPending}>
                +1 Day
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Achieved badge */}
      {goal.status === 'achieved' && (
        <div className="px-5 pb-4">
          <div className="flex items-center gap-2 bg-emerald-100 rounded-xl px-3 py-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-medium text-emerald-700">
              Goal achieved! {goal.achieved_at && `on ${new Date(goal.achieved_at).toLocaleDateString()}`}
            </span>
          </div>
        </div>
      )}

      {/* Milestones expand */}
      {milestones.length > 0 && (
        <>
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full flex items-center justify-center gap-1 py-2 text-xs text-slate-400 hover:text-slate-600 border-t border-slate-100 transition-colors"
          >
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {milestones.length} milestones
          </button>
          {expanded && (
            <div className="px-5 pb-4 space-y-1.5">
              {milestones.map((m, i) => (
                <div key={i} className={cn("flex items-center gap-2 text-xs", displayProgress >= m.value ? 'text-emerald-600' : 'text-slate-400')}>
                  <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                    displayProgress >= m.value ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300')}>
                    {displayProgress >= m.value && <Check className="w-2.5 h-2.5 text-white" />}
                  </div>
                  <span>{m.label}</span>
                  <span className="ml-auto font-medium">{m.value} {goal.unit_label || 'days'}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}