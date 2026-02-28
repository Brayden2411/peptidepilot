import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { CheckCircle2, Circle, Droplets, Moon, Zap, Heart, Brain, Dumbbell, Apple, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const CATEGORY_ICONS = {
  peptide:   { icon: Zap,      color: 'text-violet-500', bg: 'bg-violet-50' },
  hydration: { icon: Droplets, color: 'text-blue-500',   bg: 'bg-blue-50' },
  sleep:     { icon: Moon,     color: 'text-indigo-500', bg: 'bg-indigo-50' },
  nutrition: { icon: Apple,    color: 'text-green-500',  bg: 'bg-green-50' },
  movement:  { icon: Dumbbell, color: 'text-orange-500', bg: 'bg-orange-50' },
  recovery:  { icon: Heart,    color: 'text-rose-500',   bg: 'bg-rose-50' },
  mindset:   { icon: Brain,    color: 'text-amber-500',  bg: 'bg-amber-50' },
  other:     { icon: Circle,   color: 'text-slate-400',  bg: 'bg-slate-50' },
};

const CATEGORY_LOG_PAGE = {
  peptide:   'LogPeptide',
  hydration: 'WellnessCheck',
  sleep:     'WellnessCheck',
  nutrition: 'WellnessCheck',
  movement:  'WellnessCheck',
  recovery:  'WellnessCheck',
  mindset:   'WellnessCheck',
  other:     'LogPeptide',
};

export default function ActionList({ actionResults = [] }) {
  if (actionResults.length === 0) {
    return (
      <p className="text-sm text-slate-400 text-center py-6">No actions defined for this protocol.</p>
    );
  }

  return (
    <div className="space-y-2">
      {actionResults.map((action) => {
        const cfg = CATEGORY_ICONS[action.category] || CATEGORY_ICONS.other;
        const Icon = cfg.icon;
        const page = CATEGORY_LOG_PAGE[action.category] || 'LogPeptide';

        return (
          <div
            key={action.id}
            className={cn(
              'flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors',
              action.completed
                ? 'bg-emerald-50 border-emerald-100'
                : 'bg-white border-slate-100 hover:border-slate-200'
            )}
          >
            {/* Status icon */}
            {action.completed ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <Circle className="w-5 h-5 text-slate-300 shrink-0" />
            )}

            {/* Category icon */}
            <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', cfg.bg)}>
              <Icon className={cn('w-4 h-4', cfg.color)} />
            </div>

            {/* Label */}
            <div className="flex-1 min-w-0">
              <p className={cn('text-sm font-medium', action.completed ? 'text-emerald-800' : 'text-slate-700')}>
                {action.label}
              </p>
              {action.completed ? (
                <p className="text-xs text-emerald-500">Completed today</p>
              ) : (
                <p className="text-xs text-slate-400 capitalize">{action.category}</p>
              )}
            </div>

            {/* Action link — disabled when already done */}
            {!action.completed && (
              <Link
                to={createPageUrl(page)}
                className="shrink-0 flex items-center gap-0.5 text-xs text-violet-600 hover:text-violet-800 font-medium"
              >
                Log <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}