import React from 'react';
import { Crown, TrendingUp, TrendingDown, Target, Flame, BookOpen, Sparkles, Lock, ThumbsUp, ThumbsDown, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { subDays, format } from 'date-fns';
import { useAllCategoryCorrelations } from './usePeptideCorrelation';

const FIELDS = [
  { key: 'sleep_quality', label: 'Sleep', category: 'sleep' },
  { key: 'energy_level', label: 'Energy', category: 'energy' },
  { key: 'mood', label: 'Mood', category: 'mood' },
  { key: 'recovery', label: 'Recovery', category: 'recovery' },
  { key: 'focus', label: 'Performance', category: 'performance' }
];

// Category → library category param
const LIBRARY_CATS = {
  sleep: 'sleep',
  energy: 'metabolism',
  mood: 'cognition',
  recovery: 'recovery',
  performance: 'performance'
};

const PEPTIDE_SUGGESTIONS = {
  sleep: 'Peptides researched for sleep quality (e.g. DSIP, Epithalon)',
  energy: 'Peptides researched for metabolic energy (e.g. AOD-9604)',
  mood: 'Peptides researched for mood support (e.g. Selank, Semax)',
  recovery: 'Peptides researched for tissue recovery (e.g. BPC-157, TB-500)',
  performance: 'Peptides researched for focus & output (e.g. Semax, CJC-1295)'
};

const CATEGORY_LABELS = { sleep: 'Sleep', recovery: 'Recovery', mood: 'Mood', energy: 'Energy', performance: 'Performance' };
const LIBRARY_CATS_MAP = { sleep: 'sleep', energy: 'metabolism', mood: 'cognition', recovery: 'recovery', performance: 'performance' };

export default function WeeklyWellnessSummary({ isPremium, wellnessLogs, goals, peptideLogs, scores }) {
  const allCorrelations = useAllCategoryCorrelations({ wellnessLogs, peptideLogs });
  if (!isPremium) {
    return (
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 rounded-2xl p-6 text-center">
        <Crown className="w-8 h-8 text-amber-500 mx-auto mb-3" />
        <h3 className="font-semibold text-slate-800 mb-1">Weekly Wellness Summary</h3>
        <p className="text-sm text-slate-500 mb-4">Unlock your personalized weekly report with scores, insights, streaks, cycle progress, and peptide suggestions.</p>
        <Link to={createPageUrl('Premium')}>
          <Button className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 gap-2 text-sm">
            <Crown className="w-4 h-4" /> Unlock Weekly Reports
          </Button>
        </Link>
      </div>
    );
  }

  const last7 = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'));
  const prev7 = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), i + 7), 'yyyy-MM-dd'));
  const week = wellnessLogs.filter(l => last7.includes(l.date));
  const prevWeek = wellnessLogs.filter(l => prev7.includes(l.date));

  const weekAvg = (field) => {
    const vals = week.map(l => l[field]).filter(v => v != null);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  };
  const prevAvg = (field) => {
    const vals = prevWeek.map(l => l[field]).filter(v => v != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };

  const activeGoals = goals.filter(g => g.status === 'active');
  const peptideDays = new Set(peptideLogs.filter(l => last7.includes(l.date)).map(l => l.date)).size;

  let wellnessStreak = 0;
  for (let i = 0; i < 14; i++) {
    const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
    if (wellnessLogs.some(l => l.date === d)) wellnessStreak++;
    else break;
  }

  // Determine which categories dipped this week → generate suggestions
  const dippedCategories = FIELDS.filter(({ key }) => {
    const cur = weekAvg(key);
    const prev = prevAvg(key);
    return cur != null && prev != null && (cur - prev) < -0.5;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-4 flex items-center gap-3">
        <TrendingUp className="w-5 h-5 text-white" />
        <div>
          <h3 className="font-semibold text-white">Weekly Wellness Summary</h3>
          <p className="text-xs text-violet-200">Last 7 days vs prior week</p>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Metric scores with delta */}
        <div className="grid grid-cols-5 gap-2">
          {FIELDS.map(({ key, label }) => {
            const cur = weekAvg(key);
            const prev = prevAvg(key);
            const delta = cur != null && prev != null ? +(cur - prev).toFixed(1) : null;
            const display = cur != null ? cur.toFixed(1) : '—';
            return (
              <div key={key} className="text-center">
                <p className="text-xs text-slate-500 mb-1">{label}</p>
                <p className={cn('text-base font-bold', cur >= 7 ? 'text-emerald-600' : cur >= 4 ? 'text-amber-600' : 'text-rose-600')}>
                  {display}
                </p>
                {delta != null && (
                  <p className={cn('text-xs flex items-center justify-center gap-0.5', delta >= 0 ? 'text-emerald-500' : 'text-rose-400')}>
                    {delta >= 0 ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                    {delta > 0 ? '+' : ''}{delta}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-violet-600">{week.length}</p>
            <p className="text-xs text-slate-500 mt-0.5">Wellness Logs</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <Flame className="w-5 h-5 text-orange-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-orange-600">{wellnessStreak}</p>
            <p className="text-xs text-slate-500 mt-0.5">Day Streak</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <Target className="w-5 h-5 text-violet-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-violet-600">{activeGoals.length}</p>
            <p className="text-xs text-slate-500 mt-0.5">Active Goals</p>
          </div>
        </div>

        {/* Peptide consistency */}
        {peptideDays > 0 && (
          <div className="bg-emerald-50 rounded-xl px-4 py-3 flex items-center gap-3">
            <span className="text-lg">💊</span>
            <div>
              <p className="text-sm font-medium text-emerald-800">Peptide Consistency</p>
              <p className="text-xs text-emerald-600">{peptideDays}/7 days logged this week</p>
            </div>
          </div>
        )}

        {/* Goals snapshot */}
        {activeGoals.length > 0 && (
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Goal Progress</p>
            <div className="space-y-2">
              {activeGoals.slice(0, 3).map(g => {
                const pct = g.target_value > 0 ? Math.min(Math.round(((g.current_value || 0) / g.target_value) * 100), 100) : 0;
                return (
                  <div key={g.id} className="flex items-center gap-3">
                    <span className="text-xs text-slate-600 flex-1 truncate">{g.title || g.goal_type}</span>
                    <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-slate-500 w-8 text-right">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Peptide Suggestions based on dipped categories */}
        {dippedCategories.length > 0 && (
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Suggested Peptides This Week</p>
            <div className="space-y-2">
              {dippedCategories.map(({ key, label, category }) => (
                <div key={key} className="rounded-xl border border-violet-100 bg-violet-50 p-3">
                  <p className="text-xs font-semibold text-violet-700 mb-1">
                    {label} score dipped this week
                  </p>
                  <p className="text-xs text-slate-600 mb-2">{PEPTIDE_SUGGESTIONS[category]}</p>
                  <p className="text-xs text-slate-400 italic mb-2">Educational only — not medical advice.</p>
                  <Link to={`${createPageUrl('PeptideLibrary')}?category=${LIBRARY_CATS[category]}`}>
                    <Button size="sm" className="rounded-xl text-xs gap-1.5 bg-gradient-to-r from-violet-500 to-purple-600 hover:opacity-90">
                      <BookOpen className="w-3 h-3" /> Explore {label} Peptides
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Peptide Impact Highlights — Premium gated */}
        <div className="relative rounded-xl border border-violet-100 overflow-hidden">
          {!isPremium && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white/80 backdrop-blur-sm rounded-xl px-4 text-center">
              <Lock className="w-5 h-5 text-slate-500" />
              <p className="text-xs font-medium text-slate-700">Unlock Peptide Impact Insights with Premium</p>
              <Link to={createPageUrl('Premium')}>
                <button className="text-xs bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1.5 rounded-full font-medium flex items-center gap-1">
                  <Crown className="w-3 h-3" /> Upgrade
                </button>
              </Link>
            </div>
          )}
          <div className={cn('bg-violet-50 px-4 py-4 space-y-3', !isPremium && 'blur-[2px] select-none pointer-events-none')}>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-500" />
              <p className="text-xs font-semibold text-violet-700">Peptide Impact Highlights</p>
              {allCorrelations.length > 0 && (
                <span className="ml-auto text-xs text-slate-400">Based on past 14 days</span>
              )}
            </div>
            {allCorrelations.length === 0 ? (
              <p className="text-xs text-slate-500">Log more peptides and wellness data to see personalized correlations.</p>
            ) : (
              <div className="space-y-3">
                {allCorrelations.map((item) => (
                  <div key={item.category} className="bg-white/70 rounded-xl px-3 py-2.5 space-y-1.5">
                    {/* Category label + confidence */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-700">{CATEGORY_LABELS[item.category]}</span>
                      <span className={cn(
                        'text-xs font-medium px-2 py-0.5 rounded-full',
                        item.confidence === 'Strong'
                          ? 'bg-emerald-100 text-emerald-700'
                          : item.confidence === 'Moderate'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-500'
                      )}>
                        {item.confidenceLabel}
                      </span>
                    </div>

                    {/* Main insight */}
                    <div className="flex items-start gap-1.5">
                      {item.positive
                        ? <ThumbsUp className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        : <ThumbsDown className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />}
                      <p className="text-xs text-slate-700 font-medium leading-snug">{item.mainInsight}</p>
                    </div>

                    {/* Why you're seeing this */}
                    <p className="text-xs text-slate-500 leading-snug pl-5">{item.whyText}</p>

                    {/* Timestamp + CTA */}
                    <div className="flex items-center justify-between gap-2 pl-5">
                      <span className="text-xs text-slate-400">{item.updatedLabel}</span>
                      <Link
                        to={`${createPageUrl('PeptideLibrary')}?category=${item.libraryUrl}`}
                        className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-800"
                      >
                        <BookOpen className="w-3 h-3" />
                        Explore {CATEGORY_LABELS[item.category]}
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-400 border-t border-violet-100 pt-2">Observational patterns — not medical advice.</p>
          </div>
        </div>

        {/* Overall insight */}
        <div className="bg-violet-50 rounded-xl px-4 py-3">
          <p className="text-xs font-medium text-violet-700 mb-1">Weekly Insight</p>
          <p className="text-xs text-violet-600">
            {scores && Object.values(scores).reduce((a, b) => a + b, 0) / Object.keys(scores).length >= 60
              ? "Strong week overall! Your scores are above average — stay consistent."
              : "Your scores have room to grow. Consistency in logging and daily routines drives results."}
          </p>
        </div>
      </div>
    </div>
  );
}