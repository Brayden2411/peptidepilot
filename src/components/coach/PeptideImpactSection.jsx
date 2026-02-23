import React from 'react';
import { Sparkles, BookOpen, ArrowRight, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import { useAllCategoryCorrelations } from '../wellness/usePeptideCorrelation';

const CATEGORY_ICONS = {
  sleep: '🌙', recovery: '💪', mood: '😊', energy: '⚡', performance: '🎯',
};
const CATEGORY_LABELS = {
  sleep: 'Sleep', recovery: 'Recovery', mood: 'Mood', energy: 'Energy', performance: 'Performance',
};

export default function PeptideImpactSection({ wellnessLogs, peptideLogs }) {
  const correlations = useAllCategoryCorrelations({ wellnessLogs, peptideLogs });

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-50 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-violet-500" />
        <div>
          <h2 className="font-semibold text-slate-900 text-sm">Peptide Impact</h2>
          <p className="text-xs text-slate-400">Personalized correlations from your logs</p>
        </div>
        {correlations.length > 0 && (
          <span className="ml-auto text-xs text-slate-400">Past 14 days</span>
        )}
      </div>

      <div className="p-4 space-y-3">
        {!correlations.length ? (
          <div className="text-center py-6">
            <p className="text-sm text-slate-500">No correlation data yet.</p>
            <p className="text-xs text-slate-400 mt-1">Log at least 3 wellness check-ins and 2 peptide sessions to see personalized patterns.</p>
          </div>
        ) : (
          correlations.map(item => (
            <div key={item.category} className="rounded-xl border border-violet-100 bg-violet-50 p-3.5 space-y-2">
              {/* Header */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-base">{CATEGORY_ICONS[item.category]}</span>
                  <span className="text-sm font-semibold text-violet-800">{CATEGORY_LABELS[item.category]}</span>
                </div>
                <span className={cn('text-xs font-medium px-2.5 py-0.5 rounded-full',
                  item.confidence === 'Strong'   ? 'bg-emerald-100 text-emerald-700' :
                  item.confidence === 'Moderate' ? 'bg-amber-100 text-amber-700'     : 'bg-slate-100 text-slate-500'
                )}>
                  {item.confidenceLabel}
                </span>
              </div>

              {/* Main insight */}
              <div className="flex items-start gap-2">
                {item.positive
                  ? <ThumbsUp className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  : <ThumbsDown className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                }
                <p className="text-sm font-medium text-slate-800 leading-snug">{item.mainInsight}</p>
              </div>

              {/* Why */}
              <div className="bg-white/60 rounded-lg px-3 py-2">
                <p className="text-xs text-slate-500 font-medium mb-0.5">Why you're seeing this</p>
                <p className="text-xs text-slate-600 leading-snug">{item.whyText}</p>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs text-slate-400">{item.basedOnLabel}</span>
                <Link
                  to={`${createPageUrl('PeptideLibrary')}?category=${item.libraryUrl}`}
                  className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-800 transition-colors"
                >
                  <BookOpen className="w-3 h-3" /> Explore <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))
        )}
        <p className="text-xs text-slate-400 text-center">Observational patterns — not medical advice.</p>
      </div>
    </div>
  );
}