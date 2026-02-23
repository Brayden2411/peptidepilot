import React from 'react';
import { BookOpen, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  { key: 'sleep',       label: 'Sleep',       icon: '🌙', lib: 'sleep',        gradient: 'from-indigo-500 to-blue-600',  border: 'border-indigo-100', bg: 'bg-indigo-50', text: 'text-indigo-700' },
  { key: 'recovery',    label: 'Recovery',    icon: '💪', lib: 'recovery',     gradient: 'from-emerald-500 to-teal-600', border: 'border-emerald-100', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  { key: 'mood',        label: 'Mood',        icon: '😊', lib: 'cognition',    gradient: 'from-rose-500 to-pink-600',    border: 'border-rose-100', bg: 'bg-rose-50', text: 'text-rose-700' },
  { key: 'energy',      label: 'Energy',      icon: '⚡', lib: 'metabolism',   gradient: 'from-amber-500 to-orange-500', border: 'border-amber-100', bg: 'bg-amber-50', text: 'text-amber-700' },
  { key: 'performance', label: 'Performance', icon: '🎯', lib: 'performance',  gradient: 'from-violet-500 to-purple-600', border: 'border-violet-100', bg: 'bg-violet-50', text: 'text-violet-700' },
];

export default function PeptideSuggestionCards() {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-50">
        <h2 className="font-semibold text-slate-900 text-sm">Explore Peptides for Your Goals</h2>
        <p className="text-xs text-slate-400">Tap any category to open the filtered Peptide Library</p>
      </div>
      <div className="p-4 grid grid-cols-1 gap-2">
        {CATEGORIES.map(cat => (
          <Link
            key={cat.key}
            to={`${createPageUrl('PeptideLibrary')}?category=${cat.lib}`}
            className={cn('flex items-center gap-3 rounded-xl border px-4 py-3 transition-all hover:shadow-sm', cat.border, cat.bg)}
          >
            <span className="text-xl">{cat.icon}</span>
            <div className="flex-1 min-w-0">
              <p className={cn('text-sm font-semibold', cat.text)}>
                Explore peptides commonly used in {cat.label.toLowerCase()} routines
              </p>
              <p className="text-xs text-slate-400 mt-0.5">Educational only — not medical advice.</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}