import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { ArrowLeft, TrendingUp, TrendingDown, Minus, Lock, Crown, Brain, CheckCircle2, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import { useWellnessDashboard } from '@/components/wellness/useWellnessDashboard';

// ── Score ring ───────────────────────────────────────────────────────────────
function ScoreRing({ score, size = 140, label }) {
  if (score == null) {
    return (
      <div className="flex flex-col items-center gap-1">
        <div style={{ width: size, height: size }} className="rounded-full border-4 border-slate-200 flex items-center justify-center bg-slate-50">
          <span className="text-slate-400 text-sm font-medium">No data</span>
        </div>
        {label && <p className="text-xs text-slate-400">{label}</p>}
      </div>
    );
  }

  const radius = (size - 12) / 2;
  const circ   = 2 * Math.PI * radius;
  const fill   = circ * (score / 100);
  const color  = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="flex flex-col items-center gap-1">
      <div style={{ width: size, height: size }} className="relative">
        <svg width={size} height={size} className="-rotate-90" viewBox={`0 0 ${size} ${size}`}>
          <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={10} />
          <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke={color} strokeWidth={10}
            strokeDasharray={`${fill} ${circ}`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-slate-900">{score}</span>
          <span className="text-xs text-slate-400">/ 100</span>
        </div>
      </div>
      {label && <p className="text-xs font-medium text-slate-500">{label}</p>}
    </div>
  );
}

// ── Pillar card ──────────────────────────────────────────────────────────────
function PillarCard({ pillar }) {
  const { score, label, emoji } = pillar;
  const color = score == null ? 'bg-slate-50 border-slate-200'
    : score >= 75 ? 'bg-emerald-50 border-emerald-100'
    : score >= 50 ? 'bg-amber-50 border-amber-100'
    : 'bg-red-50 border-red-100';

  const textColor = score == null ? 'text-slate-400'
    : score >= 75 ? 'text-emerald-700'
    : score >= 50 ? 'text-amber-700'
    : 'text-red-700';

  return (
    <div className={cn('rounded-2xl border p-4 flex items-center gap-4', color)}>
      <span className="text-2xl">{emoji}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className={cn('text-xs mt-0.5', textColor)}>
          {score == null ? 'Log wellness to track' : score >= 75 ? 'Strong' : score >= 50 ? 'Moderate' : 'Needs attention'}
        </p>
      </div>
      <div className={cn('text-2xl font-bold', textColor)}>
        {score != null ? score : '—'}
      </div>
    </div>
  );
}

// ── Weekly stat pill ─────────────────────────────────────────────────────────
function StatPill({ label, value, suffix = '' }) {
  return (
    <div className="bg-slate-50 rounded-xl px-4 py-3 text-center">
      <p className="text-lg font-bold text-slate-900">{value != null ? (typeof value === 'number' && !Number.isInteger(value) ? value.toFixed(1) : value) : '—'}{suffix}</p>
      <p className="text-xs text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function WellnessCheck() {
  const { isPremium } = useSubscription();
  useAppSync();

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 30),
    initialData: []
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 200),
    initialData: []
  });

  const dash = useWellnessDashboard({ wellnessLogs, peptideLogs });

  const overallLabel = dash.overallScore == null ? null
    : dash.overallScore >= 75 ? 'Performing Well'
    : dash.overallScore >= 50 ? 'Moderate'
    : 'Needs Attention';

  const dateLabel = format(new Date(), 'EEEE, MMMM d');

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

        {/* Header */}
        <div>
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-5 text-sm">
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Performance Dashboard</h1>
            <p className="text-sm text-slate-400 mt-0.5">{dateLabel} · Read from your logs</p>
          </div>
          {!dash.loggedToday && (
            <div className="mt-3 inline-flex items-center gap-2 bg-amber-50 text-amber-700 text-xs px-3 py-1.5 rounded-full border border-amber-100">
              <AlertCircle className="w-3.5 h-3.5" />
              No wellness check-in yet today — <Link to={createPageUrl('WellnessCheck')} className="underline font-medium">log now</Link> to update scores
            </div>
          )}
          {dash.loggedToday && (
            <div className="mt-3 inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 text-xs px-3 py-1.5 rounded-full border border-emerald-100">
              <CheckCircle2 className="w-3.5 h-3.5" /> Checked in today
            </div>
          )}
        </div>

        {/* ── TODAY VIEW ─────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* Overall score ring */}
            <div className="shrink-0">
              <ScoreRing score={dash.overallScore} size={140} />
              {overallLabel && (
                <p className="text-center text-xs font-semibold text-slate-600 mt-2">{overallLabel}</p>
              )}
            </div>

            {/* Helping / Hurting */}
            <div className="flex-1 space-y-4 w-full">
              {dash.helping.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-emerald-700 mb-1.5 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> What's helping
                  </p>
                  <ul className="space-y-1">
                    {dash.helping.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <span className="text-emerald-500 mt-0.5">✓</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {dash.hurting.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-red-600 mb-1.5 flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> What's hurting
                  </p>
                  <ul className="space-y-1">
                    {dash.hurting.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <span className="text-red-400 mt-0.5">↓</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {dash.helping.length === 0 && dash.hurting.length === 0 && (
                <p className="text-sm text-slate-400">Log a wellness check-in to see insights here.</p>
              )}
            </div>
          </div>

          {/* Premium insight */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-amber-500" /> Premium Insight
            </p>
            {isPremium ? (
              <p className="text-sm text-slate-700 leading-relaxed">{dash.premiumInsight}</p>
            ) : (
              <div className="relative">
                <p className="text-sm text-slate-700 leading-relaxed blur-sm select-none">{dash.premiumInsight}</p>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Link to={createPageUrl('Premium')}>
                    <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl gap-1.5 text-xs">
                      <Lock className="w-3.5 h-3.5" /> Unlock with Premium
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── FOUR PILLARS ────────────────────────────────────────────────── */}
        <div>
          <h2 className="text-sm font-semibold text-slate-700 mb-3">Today's Pillars</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.values(dash.pillars).map(pillar => (
              <PillarCard key={pillar.label} pillar={pillar} />
            ))}
          </div>
        </div>

        {/* ── WEEKLY SUMMARY ──────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">7-Day Summary</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            <StatPill label="Days logged" value={dash.weekly.daysLogged} suffix="/7" />
            <StatPill label="Avg Recovery" value={dash.weekly.avgRecovery} suffix="/10" />
            <StatPill label="Avg Energy"   value={dash.weekly.avgEnergy}   suffix="/10" />
            <StatPill label="Avg Sleep"    value={dash.weekly.avgSleep}    suffix="/10" />
            <StatPill label="Avg Mood"     value={dash.weekly.avgMood}     suffix="/10" />
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-400">Peptide days this week</p>
            <p className="text-sm font-bold text-violet-700">{dash.weekly.peptideDays} / 7</p>
          </div>
        </div>

        {/* ── CTA ─────────────────────────────────────────────────────────── */}
        <div className="bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100 rounded-2xl p-6 text-center">
          <p className="text-sm font-semibold text-slate-800 mb-1">Want a full AI analysis?</p>
          <p className="text-xs text-slate-500 mb-4">Get a deep-dive assessment across all wellness dimensions.</p>
          <Link to={createPageUrl('Assessment')}>
            <Button className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 gap-2">
              <Brain className="w-4 h-4" /> Take AI Assessment
            </Button>
          </Link>
        </div>

      </div>
    </div>
  );
}