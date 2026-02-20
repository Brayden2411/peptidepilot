import React from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Award, ArrowRight } from 'lucide-react';
import { GOAL_CATEGORIES } from './goalConstants';

export default function AchievementModal({ goal, onClose, onSetNext }) {
  if (!goal) return null;
  const info = GOAL_CATEGORIES.find(c => c.id === goal.goal_type) || GOAL_CATEGORIES[0];

  const suggestedNext = goal.target_value ? `${goal.goal_type} — ${Math.round(goal.target_value * 1.5)} ${goal.unit_label || 'days'}` : null;

  return (
    <Dialog open={!!goal} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm text-center">
        <div className="py-4 space-y-4">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto shadow-lg">
            <Award className="w-10 h-10 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Goal Achieved! 🎉</h2>
            <p className="text-slate-500 mt-1">
              You completed: <strong>{goal.title || info.label}</strong>
            </p>
          </div>
          <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100">
            <p className="text-sm font-semibold text-emerald-700">
              {info.icon} {goal.target_value} {goal.unit_label || 'days'} of {info.label}
            </p>
            <p className="text-xs text-emerald-600 mt-1">Added to your achievements ✓</p>
          </div>
          {suggestedNext && (
            <div>
              <p className="text-xs text-slate-400 mb-2">Ready for your next challenge?</p>
              <button
                onClick={() => { onSetNext && onSetNext(); onClose(); }}
                className="flex items-center gap-2 text-sm text-violet-600 font-medium hover:text-violet-700 mx-auto"
              >
                Level up: {suggestedNext} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <Button onClick={onClose} className="w-full rounded-xl bg-slate-900 hover:bg-slate-800">
            Awesome!
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}