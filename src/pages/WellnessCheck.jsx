import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format as dateFnsFormat } from 'date-fns';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import {
  ArrowLeft, CheckCircle2, AlertCircle, Brain, Crown, Lock,
  TrendingUp, TrendingDown, Lightbulb, Target
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import { EventBus } from '@/components/core/eventBus';
import { useWellnessDashboard } from '@/components/wellness/useWellnessDashboard';
import DailyAssessmentModal from '@/components/wellness/DailyAssessmentModal';
import PillarCards from '@/components/wellness/PillarCards';
import PeptideImpactCard from '@/components/wellness/PeptideImpactCard';
import MicroTrends from '@/components/wellness/MicroTrends';
import WeeklySummaryCard from '@/components/wellness/WeeklySummaryCard';
import PeptideSuggestionCard from '@/components/wellness/PeptideSuggestionCard';

// ── Animated score ring ──────────────────────────────────────────────────────
function ScoreRing({ score, statusLabel }) {
  const size = 160;
  const radius = (size - 14) / 2;
  const circ = 2 * Math.PI * radius;
  const fill = score != null ? circ * (score / 100) : 0;
  const color = score == null ? '#e2e8f0'
    : score >= 75 ? '#10b981'
    : score >= 50 ? '#f59e0b'
    : '#ef4444';

  const label = score == null ? null
    : score >= 80 ? 'High Performance'
    : score >= 65 ? 'Balanced'
    : score >= 50 ? 'Moderate'
    : score >= 35 ? 'Under-Recovered'
    : 'Needs Attention';

  const labelColor = score == null ? 'text-slate-400'
    : score >= 65 ? 'text-emerald-600'
    : score >= 50 ? 'text-amber-600'
    : 'text-red-500';

  return (
    <div className="flex flex-col items-center gap-3">
      <div style={{ width: size, height: size }} className="relative">
        <svg width={size} height={size} className="-rotate-90" viewBox={`0 0 ${size} ${size}`}>
          <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="#f1f5f9" strokeWidth={12} />
          <circle
            cx={size/2} cy={size/2} r={radius} fill="none" stroke={color} strokeWidth={12}
            strokeDasharray={`${fill} ${circ}`} strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.6s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {score != null ? (
            <>
              <span className="text-4xl font-bold text-slate-100 leading-none">{score}</span>
              <span className="text-xs text-slate-400 mt-1">/ 100</span>
            </>
          ) : (
            <span className="text-sm text-slate-400 text-center px-4">Log assessment</span>
          )}
        </div>
      </div>
      {label && <span className={cn('text-sm font-semibold', labelColor)}>{label}</span>}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function WellnessCheck() {
  const { isPremium } = useSubscription();
  const queryClient = useQueryClient();
  useAppSync();
  const [user, setUser] = useState(null);

  const [assessmentOpen, setAssessmentOpen] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs', user?.email],
    queryFn: () => user ? base44.entities.WellnessLog.filter({ created_by: user.email }, '-date', 30) : [],
    enabled: !!user,
    initialData: []
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs', user?.email],
    queryFn: () => user ? base44.entities.PeptideLog.filter({ created_by: user.email }, '-date', 200) : [],
    enabled: !!user,
    initialData: []
  });

  const { data: cycles } = useQuery({
    queryKey: ['peptideCycles', user?.email],
    queryFn: () => user ? base44.entities.PeptideCycle.filter({ created_by: user.email }, '-start_date', 20) : [],
    enabled: !!user,
    initialData: []
  });

  const today = format(new Date(), 'yyyy-MM-dd');
  const todayLog = wellnessLogs.find(l => l.date?.substring(0, 10) === today) ?? null;

  const dash = useWellnessDashboard({ wellnessLogs, peptideLogs, cycles });

  // Create or update today's log
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const payload = { ...data, date: today };
      if (todayLog?.id) {
        return base44.entities.WellnessLog.update(todayLog.id, payload);
      }
      return base44.entities.WellnessLog.create(payload);
    },
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['wellnessLogs'] });
      const previous = queryClient.getQueryData(['wellnessLogs']);
      const optimistic = { id: todayLog?.id || `optimistic-${Date.now()}`, ...data, date: today };
      queryClient.setQueryData(['wellnessLogs'], old => {
        const filtered = (old || []).filter(l => l.date?.substring(0, 10) !== today);
        return [optimistic, ...filtered];
      });
      return { previous };
    },
    onError: (_err, _data, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['wellnessLogs'], context.previous);
      }
    },
    onSuccess: () => {
      EventBus.emit(EventBus.events.LOG_WELLNESS);
      queryClient.invalidateQueries({ queryKey: ['wellnessLogs'] });
      setAssessmentOpen(false);
    }
  });

  const dateLabel = format(new Date(), 'EEEE, MMMM d');

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div>
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-5 text-sm">
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900">Wellness Dashboard</h1>
              <p className="text-sm text-slate-400 mt-0.5">{dateLabel}</p>
            </div>
            <Button
              onClick={() => setAssessmentOpen(true)}
              className={cn(
                'rounded-xl gap-2 text-sm font-semibold',
                todayLog
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white shadow-sm'
              )}
            >
              {todayLog ? <><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Update Check-In</> : '+ Daily Check-In'}
            </Button>
          </div>
        </div>

        {/* ── Assessment banner ─────────────────────────────────────────── */}
        {!todayLog && (
          <button
            onClick={() => setAssessmentOpen(true)}
            className="w-full bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow text-left"
          >
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-sm">Complete Your Daily Wellness Check-In</p>
              <p className="text-xs text-teal-100 mt-0.5">Takes ~30 seconds · Unlocks today's full dashboard</p>
            </div>
            <div className="ml-auto shrink-0 text-teal-100">→</div>
          </button>
        )}

        {/* ── Score ring + helping/hurting ─────────────────────────────── */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="shrink-0">
              <ScoreRing score={dash.overallScore} />
            </div>

            <div className="flex-1 space-y-4 w-full">
              {dash.helping.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-emerald-600 mb-1.5 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> What's helping
                  </p>
                  <ul className="space-y-1">
                    {dash.helping.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <span className="text-emerald-500 mt-0.5 shrink-0">✓</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {dash.hurting.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-red-500 mb-1.5 flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> What's hurting
                  </p>
                  <ul className="space-y-1">
                    {dash.hurting.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <span className="text-red-400 mt-0.5 shrink-0">↓</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {!dash.helping.length && !dash.hurting.length && (
                <p className="text-sm text-slate-400">Complete today's check-in to see insights.</p>
              )}
            </div>
          </div>

          {/* Today's Insight + Recommended Action */}
          {todayLog && (
            <div className="mt-5 pt-4 border-t border-slate-800 space-y-3">
              <div className="flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                <p className="text-sm text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-200">Today's Insight: </span>
                  {dash.todayInsight}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Target className="w-4 h-4 text-violet-500 mt-0.5 shrink-0" />
                <p className="text-sm text-slate-300 leading-relaxed">
                  <span className="font-semibold text-slate-200">Recommended: </span>
                  {dash.recommendedAction}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ── Peptide Suggestions ──────────────────────────────────────── */}
        <PeptideSuggestionCard todayLog={todayLog} isPremium={isPremium} />

        {/* ── Four Pillars ─────────────────────────────────────────────── */}
        <div>
          <h2 className="text-sm font-semibold text-slate-300 mb-3">Today's Pillars</h2>
          <PillarCards pillars={dash.pillars} />
        </div>

        {/* ── Peptide Impact ───────────────────────────────────────────── */}
        <PeptideImpactCard peptideImpact={dash.peptideImpact} />

        {/* ── Micro-Trends ─────────────────────────────────────────────── */}
        <div>
          <h2 className="text-sm font-semibold text-slate-300 mb-3">Micro-Trends · Last 7 Days</h2>
          <MicroTrends statements={dash.trendStatements} />
        </div>

        {/* ── Premium Insights ─────────────────────────────────────────── */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <Crown className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-300">Premium Insights</h2>
          </div>

          {isPremium ? (
            <div className="space-y-3">
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                <p className="text-sm text-slate-300 leading-relaxed">{dash.premiumInsight}</p>
              </div>
              {dash.behavioralCorrelations.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">Behavioral Correlations</p>
                  <div className="space-y-2">
                    {dash.behavioralCorrelations.map((c, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm text-slate-300">
                        <span className="text-violet-400 mt-0.5 shrink-0">→</span> {c}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="space-y-2 blur-sm select-none pointer-events-none">
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                  <p className="text-sm text-slate-300">{dash.premiumInsight}</p>
                </div>
                <p className="text-sm text-slate-400">→ When sleep ≥ 7hrs, recovery improves by 18%.</p>
                <p className="text-sm text-slate-400">→ Peptide adherence is your #1 energy driver.</p>
              </div>
              <Link to={createPageUrl('Premium') + '#pricing'} className="block w-full mt-4 bg-teal-500 text-slate-950 rounded-xl px-4 py-3 font-semibold shadow-[0_0_12px_rgba(45,212,191,0.35)] text-center text-sm">
                Unlock with Pro
              </Link>
            </div>
          )}
        </div>

        {/* ── Weekly Summary ───────────────────────────────────────────── */}
        <WeeklySummaryCard weekly={dash.weekly} />

        {/* ── AI Assessment CTA ────────────────────────────────────────── */}
        <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl p-6 text-center">
          <p className="text-sm font-semibold text-slate-200 mb-1">Want a deep AI analysis?</p>
          <p className="text-xs text-slate-400 mb-4">Get personalized recommendations across all wellness dimensions.</p>
          <Link to={createPageUrl('Assessment')}>
            <Button className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 gap-2">
              <Brain className="w-4 h-4" /> Take AI Assessment
            </Button>
          </Link>
        </div>

      </div>

      {/* ── Assessment Modal ─────────────────────────────────────────────── */}
      <DailyAssessmentModal
        open={assessmentOpen}
        onClose={() => setAssessmentOpen(false)}
        onSubmit={(data) => saveMutation.mutate(data)}
        isSaving={saveMutation.isPending}
        existingLog={todayLog}
      />
    </div>
  );
}