import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Crown, Lock, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { GOAL_TEMPLATES, GOAL_CATEGORIES, SMART_CATEGORIES } from './goalConstants';
import { EventBus } from '@/components/core/eventBus';

export default function GoalTemplates({ isPremium, onClose }) {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (template) => base44.entities.UserGoal.create({ ...template, current_value: 0, status: 'active' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      onClose();
    }
  });

  if (!isPremium) {
    return (
      <div className="relative rounded-2xl overflow-hidden border border-slate-200">
        <div className="p-4 blur-sm pointer-events-none select-none space-y-2">
          {GOAL_TEMPLATES.slice(0, 3).map((t, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
              <span className="text-xl">{i === 0 ? '💪' : i === 1 ? '🌙' : '📅'}</span>
              <div>
                <p className="text-sm font-medium text-slate-800">{t.title}</p>
                <p className="text-xs text-slate-400">{t.target_value} {t.unit_label}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 backdrop-blur-sm gap-3">
          <Lock className="w-6 h-6 text-amber-500" />
          <p className="text-sm font-medium text-slate-700 text-center">Goal Templates are Premium</p>
          <Link to={createPageUrl('Premium')}>
            <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl gap-1.5">
              <Crown className="w-3.5 h-3.5" /> Upgrade
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Group templates by smart category
  const groupedTemplates = {};
  GOAL_TEMPLATES.forEach(t => {
    const catInfo = GOAL_CATEGORIES.find(c => c.id === t.goal_type);
    const smartCatKey = catInfo?.smartCategory || 'Recovery';
    if (!groupedTemplates[smartCatKey]) groupedTemplates[smartCatKey] = [];
    groupedTemplates[smartCatKey].push(t);
  });

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Pick a pre-built goal and customize it.</p>
      {Object.entries(groupedTemplates).map(([catKey, templates]) => {
        const smartCat = SMART_CATEGORIES[catKey];
        if (!smartCat) return null;
        return (
          <div key={catKey}>
            <div className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full mb-2 ${smartCat.bgColor} ${smartCat.textColor}`}>
              <span>{smartCat.icon}</span> {smartCat.label}
            </div>
            <div className="space-y-2">
              {templates.map((t, i) => {
                const catInfo = GOAL_CATEGORIES.find(c => c.id === t.goal_type);
                return (
                  <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 hover:border-violet-200 hover:bg-violet-50/50 transition-all">
                    <span className="text-xl shrink-0">{catInfo?.icon || '🎯'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800">{t.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {t.target_value} {t.unit_label}
                        {t.linked_peptide && <span className="ml-2 text-violet-500"><Zap className="w-2.5 h-2.5 inline" /> Auto-tracks {t.linked_peptide}</span>}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" className="rounded-xl text-xs shrink-0"
                      onClick={() => createMutation.mutate(t)}
                      disabled={createMutation.isPending}>
                      Use
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}