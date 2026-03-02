import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from 'lucide-react';

function TrendBadge({ trend }) {
  if (trend === 'improving') return (
    <span className="inline-flex items-center gap-0.5 text-xs text-emerald-600 font-medium">
      <TrendingUp className="w-3 h-3" /> Improving
    </span>
  );
  if (trend === 'declining') return (
    <span className="inline-flex items-center gap-0.5 text-xs text-red-500 font-medium">
      <TrendingDown className="w-3 h-3" /> Declining
    </span>
  );
  return (
    <span className="inline-flex items-center gap-0.5 text-xs text-slate-400 font-medium">
      <Minus className="w-3 h-3" /> Stable
    </span>
  );
}

function ScoreBar({ score }) {
  const color = score == null ? 'bg-slate-700'
    : score >= 70 ? 'bg-gradient-to-r from-teal-400 to-emerald-400'
    : score >= 45 ? 'bg-gradient-to-r from-amber-400 to-orange-400'
    : 'bg-gradient-to-r from-red-400 to-rose-500';

  return (
    <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden mt-2">
      <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${score ?? 0}%` }} />
    </div>
  );
}

function PillarDetail({ pillar }) {
  return (
    <div className="mt-3 pt-3 border-t border-slate-700 space-y-1.5">
      {pillar.drivers.length > 0 ? pillar.drivers.map((d, i) => (
        <p key={i} className="text-xs text-slate-400">· {d}</p>
      )) : (
        <p className="text-xs text-slate-500">Log today's assessment to see key drivers.</p>
      )}
    </div>
  );
}

function PillarCard({ pillar }) {
  const [expanded, setExpanded] = useState(false);
  const { score, label, emoji, trend, trendText } = pillar;

  const border = score == null ? 'border-slate-700'
    : score >= 70 ? 'border-teal-500/30'
    : score >= 45 ? 'border-amber-500/30'
    : 'border-red-500/30';

  const numColor = score == null ? 'text-slate-500'
    : score >= 70 ? 'text-teal-400'
    : score >= 45 ? 'text-amber-400'
    : 'text-red-400';

  return (
    <div
      className={cn('bg-slate-900 rounded-2xl border p-4 cursor-pointer transition-shadow hover:shadow-md hover:border-slate-600', border)}
      onClick={() => setExpanded(e => !e)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">{emoji}</span>
          <div>
            <p className="text-sm font-semibold text-slate-200">{label}</p>
            <TrendBadge trend={trend} />
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className={cn('text-2xl font-bold', numColor)}>{score ?? '—'}</span>
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-600" /> : <ChevronDown className="w-4 h-4 text-slate-600" />}
        </div>
      </div>
      <ScoreBar score={score} />
      {expanded && <PillarDetail pillar={pillar} />}
    </div>
  );
}

export default function PillarCards({ pillars }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {Object.values(pillars).map(p => (
        <PillarCard key={p.label} pillar={p} />
      ))}
    </div>
  );
}