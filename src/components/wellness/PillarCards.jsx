import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from 'lucide-react';

// ── Universal trend color ──────────────────────────────────────────────────────
function trendColor(trend) {
  if (trend === 'improving') return 'text-emerald-300';
  if (trend === 'declining') return 'text-red-400';
  return 'text-slate-400';
}

// ── Universal score color ──────────────────────────────────────────────────────
// isStress=true inverts the mapping (lower stress = better)
function scoreColor(rawScore, isStress = false) {
  if (rawScore == null) return 'text-slate-500';
  if (isStress) {
    if (rawScore <= 3) return 'text-emerald-300';
    if (rawScore <= 6) return 'text-yellow-400';
    return 'text-red-400';
  }
  if (rawScore >= 7) return 'text-emerald-300';
  if (rawScore >= 4) return 'text-yellow-400';
  return 'text-red-400';
}

// ── Trend badge ────────────────────────────────────────────────────────────────
function TrendBadge({ trend }) {
  const cls = cn('inline-flex items-center gap-0.5 text-xs font-medium', trendColor(trend));
  if (trend === 'improving') return <span className={cls}><TrendingUp className="w-3 h-3" /> Improving</span>;
  if (trend === 'declining') return <span className={cls}><TrendingDown className="w-3 h-3" /> Declining</span>;
  return <span className={cls}><Minus className="w-3 h-3" /> Stable</span>;
}

// ── Score bar ──────────────────────────────────────────────────────────────────
function ScoreBar({ rawScore, isStress }) {
  if (rawScore == null) return <div className="h-1.5 bg-slate-700 rounded-full mt-2" />;

  // For stress, invert the fill so low stress = full green bar
  const displayRaw = isStress ? 11 - rawScore : rawScore;
  const pct = Math.round((displayRaw / 10) * 100);

  const barColor = isStress
    ? rawScore <= 3 ? 'bg-gradient-to-r from-teal-400 to-emerald-400'
      : rawScore <= 6 ? 'bg-gradient-to-r from-amber-400 to-orange-400'
      : 'bg-gradient-to-r from-red-400 to-rose-500'
    : rawScore >= 7 ? 'bg-gradient-to-r from-teal-400 to-emerald-400'
      : rawScore >= 4 ? 'bg-gradient-to-r from-amber-400 to-orange-400'
      : 'bg-gradient-to-r from-red-400 to-rose-500';

  return (
    <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden mt-2">
      <div className={cn('h-full rounded-full transition-all', barColor)} style={{ width: `${pct}%` }} />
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
  const { rawScore, label, emoji, trend, isStress } = pillar;

  const numCls = scoreColor(rawScore, isStress);

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-xl p-4 cursor-pointer transition-shadow hover:shadow-md hover:border-slate-600"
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
          <span className={cn('text-2xl font-bold', numCls)}>
            {rawScore != null ? rawScore : '—'}
          </span>
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-600" /> : <ChevronDown className="w-4 h-4 text-slate-600" />}
        </div>
      </div>
      <ScoreBar rawScore={rawScore} isStress={isStress} />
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