import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, Brain, Crown, Plus, Check } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { useSubscription } from '@/components/premium/useSubscription';
import { useCategoryScore } from '@/components/wellness/useCategoryScore';

import DailyCheckinSummary from '@/components/coach/DailyCheckinSummary';
import RoutineInsights from '@/components/coach/RoutineInsights';
import PeptideImpactSection from '@/components/coach/PeptideImpactSection';
import HelpingHurtingSection from '@/components/coach/HelpingHurtingSection';
import NextStepSection from '@/components/coach/NextStepSection';
import PeptideSuggestionCards from '@/components/coach/PeptideSuggestionCards';
import WeeklyProgressReport from '@/components/coach/WeeklyProgressReport';

function PremiumGate() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center gap-5">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
        <Brain className="w-8 h-8 text-white" />
      </div>
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Unlock your AI Wellness Coach</h2>
        <p className="text-sm text-slate-500 max-w-sm">
          Get personalized insights, peptide correlations, and routine guidance — updated daily after every check-in.
        </p>
      </div>

      {/* Blurred preview */}
      <div className="w-full max-w-sm relative">
        <div className="blur-[4px] select-none pointer-events-none space-y-2">
          {['Daily Check-in', 'Routine Insights', 'Peptide Impact', "What's Helping", 'Next Steps', 'Weekly Report'].map(s => (
            <div key={s} className="bg-white border border-slate-100 rounded-xl px-4 py-3 flex items-center gap-3">
              <div className="w-4 h-4 rounded-full bg-slate-200" />
              <div className="flex-1 space-y-1.5">
                <div className="h-2.5 bg-slate-200 rounded w-24" />
                <div className="h-2 bg-slate-100 rounded w-40" />
              </div>
            </div>
          ))}
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <Crown className="w-8 h-8 text-amber-500 opacity-60" />
        </div>
      </div>

      <Link to={createPageUrl('Premium')}>
        <Button className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 gap-2 font-medium h-12 px-6">
          <Crown className="w-4 h-4" /> Upgrade to Premium
        </Button>
      </Link>
      <p className="text-xs text-slate-400">$5.99/month · Cancel anytime</p>
    </div>
  );
}

export default function AICoach() {
  const { isPremium, isLoading: subLoading } = useSubscription();

  const { data: wellnessLogs = [] } = useQuery({
    queryKey: ['wellnessLogs'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 60),
    initialData: [],
  });

  const { data: peptideLogs = [] } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 200),
    initialData: [],
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.UserGoal.list(),
    initialData: [],
  });

  const scores = useCategoryScore({ wellnessLogs, goals, peptideLogs });
  const loggedToday = wellnessLogs.some(l => l.date === format(new Date(), 'yyyy-MM-dd'));

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-5">
        {/* Header */}
        <div>
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-5">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-slate-900">AI Coach</h1>
                <p className="text-xs text-slate-400">Updates after every check-in · {format(new Date(), 'MMMM d, yyyy')}</p>
              </div>
            </div>
            {isPremium && (
              <span className="text-xs bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1 rounded-full font-medium flex items-center gap-1">
                <Crown className="w-3 h-3" /> Premium
              </span>
            )}
          </div>

          {/* Check-in status */}
          <div className="mt-4 flex items-center gap-3">
            {loggedToday ? (
              <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 text-xs px-3 py-1.5 rounded-full">
                <Check className="w-3.5 h-3.5" /> Checked in today — coach data is up to date
              </div>
            ) : (
              <Link to={createPageUrl('WellnessCheck')}>
                <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 text-xs px-3 py-1.5 rounded-full hover:bg-amber-100 transition-colors cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Log today's check-in to refresh your coach
                </div>
              </Link>
            )}
          </div>
        </div>

        {/* Premium gate */}
        {!subLoading && !isPremium ? (
          <PremiumGate />
        ) : (
          <div className="space-y-5">
            {/* 1. Daily Check-in Summary */}
            <DailyCheckinSummary
              wellnessLogs={wellnessLogs}
              peptideLogs={peptideLogs}
              goals={goals}
              cycles={[]}
            />

            {/* 2. Routine Insights */}
            <RoutineInsights
              wellnessLogs={wellnessLogs}
              peptideLogs={peptideLogs}
              cycles={[]}
            />

            {/* 3. Peptide Impact */}
            <PeptideImpactSection
              wellnessLogs={wellnessLogs}
              peptideLogs={peptideLogs}
            />

            {/* 4. Helping / Hurting */}
            <HelpingHurtingSection
              wellnessLogs={wellnessLogs}
              peptideLogs={peptideLogs}
              cycles={[]}
              goals={goals}
            />

            {/* 5. Next Steps */}
            <NextStepSection
              wellnessLogs={wellnessLogs}
              peptideLogs={peptideLogs}
              cycles={[]}
              goals={goals}
            />

            {/* 6. Peptide Suggestions (premium) */}
            <PeptideSuggestionCards />

            {/* 7. Weekly Progress Report (premium) */}
            <WeeklyProgressReport
              wellnessLogs={wellnessLogs}
              peptideLogs={peptideLogs}
              goals={goals}
              scores={scores}
            />
          </div>
        )}
      </div>
    </div>
  );
}