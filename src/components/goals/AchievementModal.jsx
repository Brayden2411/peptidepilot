import React, { useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Award, ArrowRight, Star, Trophy } from 'lucide-react';
import { GOAL_CATEGORIES, SMART_CATEGORIES } from './goalConstants';
import confetti from 'canvas-confetti';

function fireConfetti() {
  const duration = 2500;
  const end = Date.now() + duration;
  const colors = ['#a855f7', '#6366f1', '#10b981', '#f59e0b', '#ec4899'];

  (function frame() {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

export default function AchievementModal({ goal, onClose, onSetNext }) {
  useEffect(() => {
    if (goal) {
      setTimeout(fireConfetti, 100);
    }
  }, [goal]);

  if (!goal) return null;

  const info = GOAL_CATEGORIES.find(c => c.id === goal.goal_type) || GOAL_CATEGORIES[0];
  const smartCat = info?.smartCategory ? SMART_CATEGORIES[info.smartCategory] : null;
  const suggestedTarget = goal.target_value ? Math.round(goal.target_value * 1.5) : null;

  return (
    <Dialog open={!!goal} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm text-center overflow-hidden">
        <div className="py-4 space-y-4">
          {/* Trophy */}
          <div className="relative mx-auto w-24 h-24">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 flex items-center justify-center shadow-xl shadow-orange-200">
              <Trophy className="w-12 h-12 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-8 h-8 bg-gradient-to-br from-violet-500 to-purple-600 rounded-full flex items-center justify-center shadow-md">
              <Star className="w-4 h-4 text-white fill-white" />
            </div>
          </div>

          {/* Headline */}
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Goal Achieved! 🎉</h2>
            <p className="text-slate-500 mt-1 text-sm">
              You completed: <strong className="text-slate-800">{goal.title || info.label}</strong>
            </p>
          </div>

          {/* Achievement card */}
          <div className={`rounded-2xl p-4 border ${smartCat?.bgColor || 'bg-emerald-50'} ${smartCat?.borderColor || 'border-emerald-100'}`}>
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="text-2xl">{info.icon}</span>
              <p className={`text-sm font-bold ${smartCat?.textColor || 'text-emerald-700'}`}>
                {goal.target_value} {goal.unit_label || 'days'} of {info.label}
              </p>
            </div>
            {smartCat && (
              <p className={`text-xs ${smartCat.textColor} opacity-80`}>{smartCat.label} category ✓</p>
            )}
            <p className="text-xs text-slate-500 mt-1">Saved to your achievements</p>
          </div>

          {/* Level-up suggestion */}
          {suggestedTarget && (
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <p className="text-xs text-slate-500 mb-1.5">Ready for your next challenge?</p>
              <button
                onClick={() => { onSetNext?.(); onClose(); }}
                className="flex items-center gap-2 text-sm text-violet-600 font-medium hover:text-violet-700 mx-auto group"
              >
                Level up: {info.label} × {suggestedTarget} {goal.unit_label || 'days'}
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          )}

          <Button onClick={onClose} className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 font-semibold">
            Awesome! 🚀
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}