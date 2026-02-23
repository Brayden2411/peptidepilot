import React from 'react';
import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDailyInsight } from '../wellness/useDailyInsight';

const CATEGORIES = [
  { key: 'sleep',       label: 'Sleep',       icon: '🌙', color: 'text-indigo-700', bg: 'bg-indigo-50' },
  { key: 'recovery',    label: 'Recovery',     icon: '💪', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  { key: 'energy',      label: 'Energy',       icon: '⚡', color: 'text-amber-700', bg: 'bg-amber-50' },
  { key: 'mood',        label: 'Mood',         icon: '😊', color: 'text-rose-700', bg: 'bg-rose-50' },
  { key: 'performance', label: 'Performance',  icon: '🎯', color: 'text-violet-700', bg: 'bg-violet-50' },
];

function CategoryNextStep({ category, wellnessLogs, peptideLogs, cycles, goals }) {
  const { nextStep } = useDailyInsight({ category: category.key, wellnessLogs, peptideLogs, cycles, goals });
  if (!nextStep) return null;
  return (
    <div className={cn('flex items-start gap-3 rounded-xl px-3 py-2.5', category.bg)}>
      <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
        <span className="text-sm">{category.icon}</span>
        <Zap className={cn('w-3.5 h-3.5', category.color)} />
      </div>
      <div>
        <p className={cn('text-xs font-semibold mb-0.5', category.color)}>{category.label}</p>
        <p className="text-xs text-slate-600 leading-snug">{nextStep}</p>
      </div>
    </div>
  );
}

export default function NextStepSection({ wellnessLogs, peptideLogs, cycles, goals }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-50">
        <h2 className="font-semibold text-slate-900 text-sm">Next Step Recommendations</h2>
        <p className="text-xs text-slate-400">Personalized suggestions for tomorrow</p>
      </div>
      <div className="p-4 space-y-2">
        {CATEGORIES.map(cat => (
          <CategoryNextStep
            key={cat.key}
            category={cat}
            wellnessLogs={wellnessLogs}
            peptideLogs={peptideLogs}
            cycles={cycles}
            goals={goals}
          />
        ))}
      </div>
    </div>
  );
}