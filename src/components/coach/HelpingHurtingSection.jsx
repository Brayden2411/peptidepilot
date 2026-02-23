import React from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDailyInsight } from '../wellness/useDailyInsight';

const CATEGORIES = [
  { key: 'sleep',       label: 'Sleep',       icon: '🌙' },
  { key: 'recovery',    label: 'Recovery',     icon: '💪' },
  { key: 'energy',      label: 'Energy',       icon: '⚡' },
  { key: 'mood',        label: 'Mood',         icon: '😊' },
  { key: 'performance', label: 'Performance',  icon: '🎯' },
];

function CategoryDrivers({ category, wellnessLogs, peptideLogs, cycles, goals }) {
  const { helping, hurting } = useDailyInsight({ category: category.key, wellnessLogs, peptideLogs, cycles, goals });
  if (!helping.length && !hurting.length) return null;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-base">{category.icon}</span>
        <p className="text-sm font-semibold text-slate-700">{category.label}</p>
      </div>
      <div className="pl-7 space-y-2">
        {helping.length > 0 && (
          <div className="bg-emerald-50 rounded-xl px-3 py-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
              <p className="text-xs font-semibold text-emerald-700">Helping</p>
            </div>
            {helping.map((h, i) => (
              <p key={i} className="text-xs text-emerald-700 leading-snug">• {h}</p>
            ))}
          </div>
        )}
        {hurting.length > 0 && (
          <div className="bg-rose-50 rounded-xl px-3 py-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <ThumbsDown className="w-3.5 h-3.5 text-rose-500" />
              <p className="text-xs font-semibold text-rose-600">Hurting</p>
            </div>
            {hurting.map((h, i) => (
              <p key={i} className="text-xs text-rose-600 leading-snug">• {h}</p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function HelpingHurtingSection({ wellnessLogs, peptideLogs, cycles, goals }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-50">
        <h2 className="font-semibold text-slate-900 text-sm">What's Helping / What's Hurting</h2>
        <p className="text-xs text-slate-400">Per-category behavior drivers</p>
      </div>
      <div className="p-4 space-y-5">
        {CATEGORIES.map(cat => (
          <CategoryDrivers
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