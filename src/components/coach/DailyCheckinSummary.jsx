import React from 'react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useDailyInsight } from '../wellness/useDailyInsight';

const CATEGORIES = [
  { key: 'sleep',       label: 'Sleep',       icon: '🌙', field: 'sleep_quality' },
  { key: 'recovery',    label: 'Recovery',     icon: '💪', field: 'recovery' },
  { key: 'energy',      label: 'Energy',       icon: '⚡', field: 'energy_level' },
  { key: 'mood',        label: 'Mood',         icon: '😊', field: 'mood' },
  { key: 'performance', label: 'Performance',  icon: '🎯', field: 'focus' },
];

function ScorePill({ value }) {
  if (value == null) return <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">Not logged</span>;
  const color = value >= 7 ? 'bg-emerald-100 text-emerald-700' : value >= 4 ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700';
  return <span className={cn('text-sm font-bold px-2.5 py-0.5 rounded-full', color)}>{value}/10</span>;
}

function CategoryRow({ category, wellnessLogs, peptideLogs, cycles, goals }) {
  const { raw, dailyInsightText } = useDailyInsight({ category: category.key, wellnessLogs, peptideLogs, cycles, goals });
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-slate-50 last:border-0">
      <span className="text-xl w-7 shrink-0">{category.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <p className="text-sm font-medium text-slate-700">{category.label}</p>
          <ScorePill value={raw} />
        </div>
        {dailyInsightText
          ? <p className="text-xs text-slate-500 leading-snug">{dailyInsightText}</p>
          : <p className="text-xs text-slate-400 italic">Log today's check-in to see your insight.</p>
        }
      </div>
    </div>
  );
}

export default function DailyCheckinSummary({ wellnessLogs, peptideLogs, goals, cycles }) {
  const today = format(new Date(), 'EEEE, MMMM d');
  const loggedToday = wellnessLogs.some(l => l.date === format(new Date(), 'yyyy-MM-dd'));

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-50 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-slate-900 text-sm">Today's Check-in</h2>
          <p className="text-xs text-slate-400">{today}</p>
        </div>
        {loggedToday
          ? <span className="text-xs bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full font-medium">✓ Logged</span>
          : <span className="text-xs bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full">Not yet logged</span>
        }
      </div>
      <div className="px-5 py-2">
        {CATEGORIES.map(cat => (
          <CategoryRow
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