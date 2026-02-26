import React, { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Sparkles, Zap, AlertCircle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { GOAL_PEPTIDE_MAP, GOAL_CATEGORIES, BEHAVIOR_SUGGESTIONS, SMART_CATEGORIES } from './goalConstants';
import { EventBus } from '@/components/core/eventBus';

export default function SmartGoalSuggestions({ peptideLogs, cycles, wellnessLogs, goals, onGoalCreated }) {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.UserGoal.create({ ...data, current_value: 0, status: 'active' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      onGoalCreated?.();
    }
  });

  // Active peptide names from cycles
  const activePeptides = useMemo(() => {
    const names = new Set();
    cycles.filter(c => c.status === 'active' || c.status === 'paused').forEach(c => {
      if (c.peptide_name) names.add(c.peptide_name);
    });
    // Also from recent logs (last 14 days)
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 14);
    peptideLogs.forEach(l => {
      if (l.date && new Date(l.date) >= cutoff && l.peptide_name) names.add(l.peptide_name);
    });
    return [...names];
  }, [cycles, peptideLogs]);

  const existingGoalTypes = new Set(goals.map(g => g.goal_type));
  const existingLinkedPeptides = new Set(goals.map(g => g.linked_peptide).filter(Boolean));

  // 1. Cycle-based suggestions: suggest goals aligned to active peptides
  const peptideSuggestions = useMemo(() => {
    const suggestions = [];
    for (const [goalType, peptideList] of Object.entries(GOAL_PEPTIDE_MAP)) {
      if (existingGoalTypes.has(goalType)) continue;
      const matching = peptideList.filter(p =>
        activePeptides.some(ap => ap.toLowerCase().includes(p.toLowerCase()) || p.toLowerCase().includes(ap.toLowerCase()))
      );
      if (matching.length > 0) {
        const catInfo = GOAL_CATEGORIES.find(c => c.id === goalType);
        const smartCat = catInfo?.smartCategory ? SMART_CATEGORIES[catInfo.smartCategory] : null;
        suggestions.push({ goalType, catInfo, smartCat, matchingPeptides: matching, type: 'cycle' });
      }
    }
    return suggestions.slice(0, 3);
  }, [activePeptides, existingGoalTypes]);

  // 2. Behavior-based suggestions from wellness logs
  const behaviorSuggestions = useMemo(() => {
    if (!wellnessLogs?.length) return [];
    const recent = wellnessLogs.slice(0, 7);
    const avgWl = {};
    const keys = ['sleep_quality', 'recovery', 'mood', 'energy_level', 'focus'];
    keys.forEach(k => {
      const vals = recent.map(l => l[k]).filter(v => v != null);
      if (vals.length) avgWl[k] = vals.reduce((a, b) => a + b, 0) / vals.length;
    });
    return BEHAVIOR_SUGGESTIONS
      .filter(s => s.condition(avgWl) && !existingGoalTypes.has(s.goalType))
      .slice(0, 2);
  }, [wellnessLogs, existingGoalTypes]);

  // 3. If no active cycles, suggest peptides for popular goals
  const peptideRecommendations = useMemo(() => {
    if (activePeptides.length > 0) return [];
    return Object.entries(SMART_CATEGORIES).slice(0, 2).map(([key, cat]) => ({
      ...cat,
      key,
      peptides: cat.peptides.slice(0, 3)
    }));
  }, [activePeptides]);

  const hasSuggestions = peptideSuggestions.length > 0 || behaviorSuggestions.length > 0 || peptideRecommendations.length > 0;
  if (!hasSuggestions) return null;

  const handleCreate = (suggestion) => {
    const catInfo = suggestion.catInfo || GOAL_CATEGORIES.find(c => c.id === suggestion.goalType);
    createMutation.mutate({
      goal_type: suggestion.goalType,
      title: `${catInfo?.icon || ''} ${catInfo?.label || suggestion.goalType}`,
      category: catInfo?.category || suggestion.goalType,
      target_value: 30,
      unit_label: 'days',
      priority: 'medium',
      linked_peptide: suggestion.matchingPeptides?.[0] || '',
      notes: `Auto-suggested based on your active peptides`,
      milestones: [
        { label: '1 week', value: 7, completed: false },
        { label: '2 weeks', value: 14, completed: false },
        { label: '1 month', value: 30, completed: false }
      ]
    });
  };

  return (
    <div className="mb-6 bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl border border-violet-100 p-4">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-violet-500" />
        <h3 className="text-sm font-semibold text-violet-800">Smart Suggestions</h3>
        <span className="text-xs text-violet-500 bg-violet-100 px-2 py-0.5 rounded-full">AI-powered</span>
      </div>

      <div className="space-y-2.5">
        {/* Cycle-based suggestions */}
        {peptideSuggestions.map((s, i) => (
          <div key={`cycle-${i}`} className="flex items-center gap-3 bg-white rounded-xl p-3 border border-violet-100">
            <span className="text-lg shrink-0">{s.catInfo?.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-800">{s.catInfo?.label}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Aligned with your active <span className="text-violet-600 font-medium">{s.matchingPeptides[0]}</span>
                {s.smartCat && <span className={cn('ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium', s.smartCat.bgColor, s.smartCat.textColor)}>{s.smartCat.label}</span>}
              </p>
            </div>
            <Button size="sm" variant="outline" className="rounded-xl text-xs shrink-0 h-7 border-violet-200 text-violet-700 hover:bg-violet-50"
              onClick={() => handleCreate(s)} disabled={createMutation.isPending}>
              <Plus className="w-3 h-3 mr-0.5" /> Add
            </Button>
          </div>
        ))}

        {/* Behavior-based suggestions */}
        {behaviorSuggestions.map((s, i) => {
          const catInfo = GOAL_CATEGORIES.find(c => c.id === s.goalType);
          return (
            <div key={`behavior-${i}`} className="flex items-center gap-3 bg-white rounded-xl p-3 border border-amber-100">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-700">{s.message}</p>
                <div className="flex gap-1 mt-1 flex-wrap">
                  {s.peptides.map(p => (
                    <span key={p} className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded-full">{p}</span>
                  ))}
                </div>
              </div>
              <Button size="sm" variant="outline" className="rounded-xl text-xs shrink-0 h-7 border-amber-200 text-amber-700 hover:bg-amber-50"
                onClick={() => handleCreate({ goalType: s.goalType, catInfo, matchingPeptides: s.peptides })}
                disabled={createMutation.isPending}>
                <Plus className="w-3 h-3 mr-0.5" /> Add
              </Button>
            </div>
          );
        })}

        {/* No-cycle peptide recommendations */}
        {peptideRecommendations.map((cat) => (
          <div key={cat.key} className={cn('rounded-xl p-3 border', cat.bgColor, cat.borderColor)}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-base">{cat.icon}</span>
              <p className={cn('text-sm font-semibold', cat.textColor)}>{cat.label} Goal</p>
            </div>
            <p className="text-xs text-slate-600 mb-2">{cat.description}</p>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-slate-500">Commonly studied peptides:</span>
              {cat.peptides.map(p => (
                <span key={p} className="text-[10px] bg-white/80 text-slate-700 px-1.5 py-0.5 rounded-full border border-slate-200">{p}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}