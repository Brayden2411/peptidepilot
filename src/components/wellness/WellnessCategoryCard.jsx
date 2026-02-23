import React, { useState } from 'react';
import {
  Crown, BookOpen, TrendingDown, TrendingUp, Minus,
  Target, Lock, ThumbsUp, ThumbsDown, Sparkles,
  ArrowRight, ChevronDown, ChevronUp, Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useDailyInsight } from './useDailyInsight';
import { usePeptideCorrelation } from './usePeptideCorrelation';

const CATEGORY_CONFIG = {
  sleep:       { label: 'Sleep',       icon: '🌙', color: '#818CF8', glow: 'rgba(129,140,248,0.12)' },
  recovery:    { label: 'Recovery',    icon: '💪', color: '#4DE2C1', glow: 'rgba(77,226,193,0.12)'  },
  mood:        { label: 'Mood',        icon: '😊', color: '#FB7185', glow: 'rgba(251,113,133,0.12)' },
  energy:      { label: 'Energy',      icon: '⚡', color: '#F5C16C', glow: 'rgba(245,193,108,0.12)' },
  performance: { label: 'Performance', icon: '🎯', color: '#A78BFA', glow: 'rgba(167,139,250,0.12)' },
};

const MOMENTUM_CONFIG = {
  positive: { label: 'Positive Momentum', color: '#4DE2C1', bg: 'rgba(77,226,193,0.1)',  Icon: TrendingUp },
  negative: { label: 'Negative Momentum', color: '#FF6B6B', bg: 'rgba(255,107,107,0.1)', Icon: TrendingDown },
  neutral:  { label: 'Neutral Momentum',  color: '#A7B0C0', bg: 'rgba(167,176,192,0.1)', Icon: Minus },
};

const FORECAST_CONFIG = {
  improving: { label: 'Trending Up', color: '#4DE2C1', Icon: TrendingUp },
  stable:    { label: 'Stable',      color: '#A7B0C0', Icon: Minus },
  at_risk:   { label: 'At Risk',     color: '#FF6B6B', Icon: TrendingDown },
};

export default function WellnessCategoryCard({
  category,
  score,
  wellnessLogs = [],
  goals = [],
  cycles = [],
  peptideLogs = [],
  isPremium,
  isWeakest = false,
}) {
  const [expanded, setExpanded]     = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const cfg = CATEGORY_CONFIG[category];

  const {
    consistency, streak, wkChange, momentum, forecast, forecastText,
    helping, hurting, relGoals, dailyInsightText, nextStep, libraryCategory,
  } = useDailyInsight({ category, wellnessLogs, peptideLogs, cycles, goals });

  const { insight: peptideInsight } = usePeptideCorrelation({ category, wellnessLogs, peptideLogs });

  const mc = MOMENTUM_CONFIG[momentum] || MOMENTUM_CONFIG.neutral;
  const fc = FORECAST_CONFIG[forecast] || FORECAST_CONFIG.stable;

  const scoreColor = score >= 70 ? '#4DE2C1' : score >= 45 ? '#F5C16C' : '#FF6B6B';
  const libraryUrl = `${createPageUrl('PeptideLibrary')}?category=${libraryCategory}`;

  return (
    <>
      <div className="rounded-2xl overflow-hidden fade-in-up" style={{ background: '#121722', border: '1px solid #1E2430' }}>

        {/* ── Header ── */}
        <div className="px-5 pt-5 pb-3 flex items-start gap-3"
          style={{ background: `linear-gradient(135deg, ${cfg.glow.replace('0.12', '0.08')}, transparent)` }}>
          <span className="text-2xl mt-0.5">{cfg.icon}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-white" style={{ fontSize: 16 }}>{cfg.label}</h3>
              {isWeakest && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(255,107,107,0.15)', color: '#FF6B6B' }}>
                  Biggest Opportunity
                </span>
              )}
            </div>
            <div className="inline-flex items-center gap-1 mt-1.5 text-xs font-medium px-2.5 py-1 rounded-full"
              style={{ background: mc.bg, color: mc.color }}>
              <mc.Icon className="w-3 h-3" />
              {mc.label}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <span className="font-bold" style={{ fontSize: 28, color: scoreColor }}>{score}</span>
            <span className="text-xs ml-1" style={{ color: '#A7B0C0' }}>/100</span>
            {wkChange != null && (
              <div className="flex items-center gap-0.5 justify-end mt-0.5 text-xs font-medium"
                style={{ color: wkChange > 0 ? '#4DE2C1' : wkChange < 0 ? '#FF6B6B' : '#A7B0C0' }}>
                {wkChange > 0 ? <TrendingUp className="w-3 h-3" /> : wkChange < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                {wkChange > 0 ? '+' : ''}{wkChange} vs last week
              </div>
            )}
          </div>
        </div>

        {/* ── Score bar ── */}
        <div className="px-5 pb-3">
          <div className="h-1.5 rounded-full" style={{ background: '#1E2430' }}>
            <div className="h-full rounded-full transition-all duration-500"
              style={{ width: `${score}%`, background: `linear-gradient(90deg, ${cfg.color}99, ${cfg.color})` }} />
          </div>
        </div>

        {/* ── Daily Insight ── */}
        {dailyInsightText && (
          <div className="mx-5 mb-3 rounded-xl px-3 py-2"
            style={{ background: '#0B0F19', border: '1px solid #1E2430' }}>
            <p className="text-xs leading-snug" style={{ color: '#A7B0C0' }}>{dailyInsightText}</p>
          </div>
        )}

        {/* ── Quick stats ── */}
        <div className="px-5 pb-3 grid grid-cols-3 gap-2">
          {[
            { label: 'Consistency', value: `${consistency}/7` },
            { label: 'Streak',      value: `${streak}d` },
            { label: 'Forecast',    value: fc.label, color: fc.color, Icon: fc.Icon },
          ].map((stat, i) => (
            <div key={i} className="text-center rounded-lg py-2 px-1"
              style={{ background: '#0B0F19', border: '1px solid #1E2430' }}>
              <p className="text-xs mb-0.5" style={{ color: '#A7B0C0' }}>{stat.label}</p>
              {stat.Icon ? (
                <div className="flex items-center justify-center gap-0.5 text-xs font-semibold"
                  style={{ color: stat.color }}>
                  <stat.Icon className="w-3 h-3" />{stat.value}
                </div>
              ) : (
                <p className="text-sm font-semibold text-white">{stat.value}</p>
              )}
            </div>
          ))}
        </div>

        {/* ── What's Helping / Hurting ── */}
        {(helping.length > 0 || hurting.length > 0) && (
          <div className="mx-5 mb-3 space-y-2">
            {helping.length > 0 && (
              <div className="flex items-start gap-2 rounded-xl px-3 py-2"
                style={{ background: 'rgba(77,226,193,0.07)', border: '1px solid rgba(77,226,193,0.15)' }}>
                <ThumbsUp className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: '#4DE2C1' }} />
                <div>
                  <p className="text-xs font-semibold mb-0.5" style={{ color: '#4DE2C1' }}>What's helping</p>
                  {helping.map((h, i) => <p key={i} className="text-xs" style={{ color: '#A7B0C0' }}>{h}</p>)}
                </div>
              </div>
            )}
            {hurting.length > 0 && (
              <div className="flex items-start gap-2 rounded-xl px-3 py-2"
                style={{ background: 'rgba(255,107,107,0.07)', border: '1px solid rgba(255,107,107,0.15)' }}>
                <ThumbsDown className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: '#FF6B6B' }} />
                <div>
                  <p className="text-xs font-semibold mb-0.5" style={{ color: '#FF6B6B' }}>What's hurting</p>
                  {hurting.map((h, i) => <p key={i} className="text-xs" style={{ color: '#A7B0C0' }}>{h}</p>)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Peptide Impact — Premium gated ── */}
        <div className="mx-5 mb-3">
          <div className="relative rounded-xl overflow-hidden" style={{ border: '1px solid #1E2430' }}>
            {!isPremium && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 px-4 text-center rounded-xl"
                style={{ background: 'rgba(18,23,34,0.92)', backdropFilter: 'blur(4px)' }}>
                <Lock className="w-4 h-4" style={{ color: '#A7B0C0' }} />
                <p className="text-xs font-semibold text-white">Unlock personalized {cfg.label} insights</p>
                <p className="text-xs leading-snug max-w-[200px]" style={{ color: '#A7B0C0' }}>Peptide correlations, suggestions & advanced analytics.</p>
                <button
                  onClick={() => setUpgradeOpen(true)}
                  className="text-xs font-semibold px-4 py-1.5 rounded-full flex items-center gap-1 transition-opacity hover:opacity-80"
                  style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}
                >
                  <Crown className="w-3 h-3" /> Upgrade to Premium
                </button>
              </div>
            )}
            <div className={cn('px-3 py-3 space-y-2', !isPremium && 'blur-[2px] select-none pointer-events-none')}
              style={{ background: `${cfg.glow.replace('0.12', '0.06')}` }}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" style={{ color: cfg.color }} />
                  <p className="text-xs font-semibold" style={{ color: cfg.color }}>Peptide Impact</p>
                </div>
                {peptideInsight && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full"
                    style={{
                      background: peptideInsight.confidence === 'Strong' ? 'rgba(77,226,193,0.15)' :
                        peptideInsight.confidence === 'Moderate' ? 'rgba(245,193,108,0.15)' : 'rgba(167,176,192,0.15)',
                      color: peptideInsight.confidence === 'Strong' ? '#4DE2C1' :
                        peptideInsight.confidence === 'Moderate' ? '#F5C16C' : '#A7B0C0',
                    }}>
                    {peptideInsight.confidenceLabel}
                  </span>
                )}
              </div>

              {peptideInsight ? (
                <>
                  <p className="text-xs font-medium leading-snug text-white">{peptideInsight.mainInsight}</p>
                  <div className="rounded-lg px-2.5 py-1.5" style={{ background: 'rgba(0,0,0,0.3)' }}>
                    <p className="text-xs font-medium mb-0.5" style={{ color: '#A7B0C0' }}>Why you're seeing this</p>
                    <p className="text-xs leading-snug" style={{ color: '#A7B0C0' }}>{peptideInsight.whyText}</p>
                  </div>
                  <Link
                    to={`${createPageUrl('PeptideLibrary')}?category=${peptideInsight.libraryUrl}`}
                    className="flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80"
                    style={{ color: cfg.color }}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Explore peptides for {cfg.label.toLowerCase()} routines
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </>
              ) : (
                <p className="text-xs" style={{ color: '#A7B0C0' }}>Log more peptides & wellness data to see personalized insights.</p>
              )}
              <p className="text-xs pt-1.5" style={{ color: '#A7B0C0', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                Observational patterns — not medical advice.
              </p>
            </div>
          </div>
        </div>

        {/* ── Peptide Suggestion Card ── */}
        <div className="mx-5 mb-3 rounded-xl overflow-hidden" style={{ border: '1px solid #1E2430' }}>
          {!isPremium ? (
            <div className="relative p-3" style={{ background: '#0B0F19' }}>
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 px-4 text-center rounded-xl"
                style={{ background: 'rgba(18,23,34,0.9)', backdropFilter: 'blur(4px)' }}>
                <Lock className="w-3.5 h-3.5" style={{ color: '#A7B0C0' }} />
                <p className="text-xs font-medium text-white">Premium: Peptide suggestions</p>
                <button onClick={() => setUpgradeOpen(true)}
                  className="text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1"
                  style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}>
                  <Crown className="w-3 h-3" /> Upgrade
                </button>
              </div>
              <div className="blur-[2px] select-none">
                <p className="text-xs font-semibold mb-2" style={{ color: cfg.color }}>
                  Explore peptides for {cfg.label.toLowerCase()} routines
                </p>
                <div className="w-full rounded-xl text-xs h-8 flex items-center justify-center font-semibold"
                  style={{ background: cfg.color, color: '#0B0F19' }}>
                  <ArrowRight className="w-3 h-3 mr-1" /> Open Peptide Library
                </div>
              </div>
            </div>
          ) : (
            <Link to={libraryUrl} className="block p-3 transition-opacity hover:opacity-80" style={{ background: '#0B0F19' }}>
              <p className="text-xs font-semibold mb-1" style={{ color: cfg.color }}>
                Explore peptides for {cfg.label.toLowerCase()} routines
              </p>
              <p className="text-xs mb-2" style={{ color: '#A7B0C0' }}>Educational only — not medical advice.</p>
              <div className="w-full rounded-xl text-xs h-8 flex items-center justify-center font-semibold gap-1"
                style={{ background: cfg.color, color: '#0B0F19' }}>
                <ArrowRight className="w-3 h-3" /> Open Peptide Library
              </div>
            </Link>
          )}
        </div>

        {/* ── Next Step — Premium only ── */}
        {isPremium && nextStep && (
          <div className="mx-5 mb-3 rounded-xl px-3 py-2.5 flex items-start gap-2"
            style={{ background: 'rgba(0,194,168,0.06)', border: '1px solid rgba(0,194,168,0.15)' }}>
            <Zap className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: '#00C2A8' }} />
            <div>
              <p className="text-xs font-semibold mb-0.5" style={{ color: '#00C2A8' }}>Next Step</p>
              <p className="text-xs leading-snug" style={{ color: '#A7B0C0' }}>{nextStep}</p>
            </div>
          </div>
        )}

        {/* ── Expand / collapse ── */}
        <div className="px-5 pb-4 flex justify-end">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-xs py-1 px-2 rounded-lg transition-colors"
            style={{ color: '#A7B0C0' }}
          >
            {expanded ? <><ChevronUp className="w-3.5 h-3.5" /> Less</> : <><ChevronDown className="w-3.5 h-3.5" /> Details</>}
          </button>
        </div>

        {/* ── Expanded detail ── */}
        {expanded && (
          <div className="px-5 pb-5 space-y-4" style={{ borderTop: '1px solid #1E2430', paddingTop: 16 }}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: '#A7B0C0' }}>Forecast</p>
              <div className="flex items-start gap-2 rounded-xl px-3 py-2"
                style={{
                  background: forecast === 'improving' ? 'rgba(77,226,193,0.07)' :
                    forecast === 'at_risk' ? 'rgba(255,107,107,0.07)' : '#0B0F19',
                  border: `1px solid ${forecast === 'improving' ? 'rgba(77,226,193,0.15)' :
                    forecast === 'at_risk' ? 'rgba(255,107,107,0.15)' : '#1E2430'}`,
                }}>
                <fc.Icon className="w-4 h-4 shrink-0 mt-0.5" style={{ color: fc.color }} />
                <p className="text-xs leading-relaxed" style={{ color: fc.color }}>{forecastText}</p>
              </div>
            </div>

            {relGoals.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: '#A7B0C0' }}>Related Goals</p>
                <div className="space-y-2">
                  {relGoals.map(g => {
                    const pct = g.target_value > 0 ? Math.min(Math.round(((g.current_value || 0) / g.target_value) * 100), 100) : 0;
                    return (
                      <div key={g.id} className="rounded-xl p-3 space-y-2"
                        style={{ background: '#0B0F19', border: '1px solid #1E2430' }}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-white truncate">{g.title || g.goal_type}</span>
                          <span className="text-xs" style={{ color: '#A7B0C0' }}>{pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full" style={{ background: '#1E2430' }}>
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: '#00C2A8' }} />
                        </div>
                        <Link to={createPageUrl('Goals')}>
                          <button className="h-7 px-3 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
                            style={{ background: '#1E2430', color: '#A7B0C0', border: '1px solid #1E2430' }}>
                            <Target className="w-3 h-3" /> View Goal
                          </button>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Premium upgrade dialog */}
      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent className="sm:max-w-xs text-center"
          style={{ background: '#121722', border: '1px solid #1E2430', color: '#FFFFFF' }}>
          <DialogHeader>
            <p className="text-center font-bold text-white text-lg">Premium Feature</p>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)' }}>
              <Crown className="w-7 h-7 text-white" />
            </div>
            <p className="text-sm" style={{ color: '#A7B0C0' }}>
              Personalized peptide insights, correlations, and Next Step recommendations are Premium features.
            </p>
            <Link to={createPageUrl('Premium')} className="w-full">
              <button className="w-full h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}>
                <Crown className="w-4 h-4" /> Upgrade to Premium
              </button>
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}