import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from 'lucide-react';

// ── Helpers ────────────────────────────────────────────────────────────────────
function trendColor(trend) {
  if (trend === 'improving') return 'text-emerald-300';
  if (trend === 'declining') return 'text-red-400';
  return 'text-slate-400';
}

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

function barColor(rawScore, isStress) {
  if (rawScore == null) return 'bg-slate-700';
  if (isStress) {
    if (rawScore <= 3) return 'bg-gradient-to-r from-teal-400 to-emerald-400';
    if (rawScore <= 6) return 'bg-gradient-to-r from-amber-400 to-orange-400';
    return 'bg-gradient-to-r from-red-400 to-rose-500';
  }
  if (rawScore >= 7) return 'bg-gradient-to-r from-teal-400 to-emerald-400';
  if (rawScore >= 4) return 'bg-gradient-to-r from-amber-400 to-orange-400';
  return 'bg-gradient-to-r from-red-400 to-rose-500';
}

// ── Trend arrow inline ─────────────────────────────────────────────────────────
function TrendArrow({ trend }) {
  const cls = cn('inline-flex items-center gap-0.5 text-xs font-medium', trendColor(trend));
  if (trend === 'improving') return <span className={cls}><TrendingUp className="w-3 h-3" /> Improving</span>;
  if (trend === 'declining') return <span className={cls}><TrendingDown className="w-3 h-3" /> Declining</span>;
  return <span className={cls}><Minus className="w-3 h-3" /> Stable</span>;
}

// ── Score bar ──────────────────────────────────────────────────────────────────
function ScoreBar({ rawScore, isStress }) {
  const displayRaw = isStress && rawScore != null ? 11 - rawScore : rawScore;
  const pct = displayRaw != null ? Math.round((displayRaw / 10) * 100) : 0;
  return (
    <div className="h-1 bg-slate-700 rounded-full overflow-hidden mt-1.5">
      <div className={cn('h-full rounded-full transition-all', barColor(rawScore, isStress))} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ── Single metric row (used inside combined cards) ─────────────────────────────
function MetricRow({ metric }) {
  const { label, rawScore, trend, isStress } = metric;
  return (
    <div className="bg-slate-800 rounded-lg p-2.5">
      <div className="flex items-center justify-between gap-2 mb-0.5">
        <div>
          <p className="text-xs font-semibold text-slate-300">{label}</p>
          <TrendArrow trend={trend} />
        </div>
        <span className={cn('text-xl font-bold', scoreColor(rawScore, isStress))}>
          {rawScore != null ? rawScore : '—'}
        </span>
      </div>
      <ScoreBar rawScore={rawScore} isStress={isStress} />
    </div>
  );
}

// ── Combined pillar card ───────────────────────────────────────────────────────
function CombinedPillarCard({ pillar }) {
  const [expanded, setExpanded] = useState(false);
  const { label, emoji, primary, secondary, drivers } = pillar;

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-xl p-4 cursor-pointer transition-shadow hover:shadow-md hover:border-slate-600"
      onClick={() => setExpanded(e => !e)}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{emoji}</span>
          <p className="text-sm font-semibold text-slate-200">{label}</p>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-slate-600" /> : <ChevronDown className="w-4 h-4 text-slate-600" />}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <MetricRow metric={primary} />
        <MetricRow metric={secondary} />
      </div>
      {expanded && drivers.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-700 space-y-1.5">
          {drivers.map((d, i) => <p key={i} className="text-xs text-slate-400">· {d}</p>)}
        </div>
      )}
    </div>
  );
}

// ── Single pillar card ─────────────────────────────────────────────────────────
function SinglePillarCard({ pillar }) {
  const [expanded, setExpanded] = useState(false);
  const { rawScore, label, emoji, trend, isStress, drivers } = pillar;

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
            <TrendArrow trend={trend} />
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className={cn('text-2xl font-bold', scoreColor(rawScore, isStress))}>
            {rawScore != null ? rawScore : '—'}
          </span>
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-600" /> : <ChevronDown className="w-4 h-4 text-slate-600" />}
        </div>
      </div>
      <ScoreBar rawScore={rawScore} isStress={isStress} />
      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-700 space-y-1.5">
          {drivers.length > 0
            ? drivers.map((d, i) => <p key={i} className="text-xs text-slate-400">· {d}</p>)
            : <p className="text-xs text-slate-500">Log today's assessment to see key drivers.</p>}
        </div>
      )}
    </div>
  );
}

// ── Export ─────────────────────────────────────────────────────────────────────
export default function PillarCards({ pillars }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {Object.values(pillars).map(p =>
        p.combined
          ? <CombinedPillarCard key={p.label} pillar={p} />
          : <SinglePillarCard key={p.label} pillar={p} />
      )}
    </div>
  );
}