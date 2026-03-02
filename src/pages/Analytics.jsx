import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Lock, Crown, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import PremiumBadge from '@/components/premium/PremiumBadge';

import HowYouveBeenFeeling from '@/components/analytics/HowYouveBeenFeeling';
import PeptideBenefitsOverview from '@/components/analytics/PeptideBenefitsOverview';
import WhatIsHelpingYou from '@/components/analytics/WhatIsHelpingYou';
import WhatsDrainingYou from '@/components/analytics/WhatsDrainingYou';
import PeptideConsistencyTracker from '@/components/analytics/PeptideConsistencyTracker';
import WeeklyWellnessReflection from '@/components/analytics/WeeklyWellnessReflection';
import AIInsights from '@/components/analytics/AIInsights';

export default function Analytics() {
  const { isPremium, isLoading: subLoading } = useSubscription();
  useAppSync();

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs', 'all'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 90),
    initialData: []
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs', 'all'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 200),
    initialData: []
  });

  const { data: reminders } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.Reminder.list(),
    initialData: []
  });

  const { data: cycles } = useQuery({
    queryKey: ['peptideCycles'],
    queryFn: () => base44.entities.PeptideCycle.list('-start_date', 50),
    initialData: []
  });

  const handleExport = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      peptideLogs,
      wellnessLogs,
      reminders,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-snapshot-${format(new Date(), 'yyyy-MM-dd')}.json`;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    a.remove();
  };

  if (!isPremium && !subLoading) {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 mb-6">
            <ArrowLeft className="w-4 h-4" />Back to Dashboard
          </Link>
          <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden">
            <div className="p-12 text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center mx-auto mb-6">
                <Lock className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl font-semibold text-white mb-3">Unlock Your True Potential</h1>
              <p className="text-slate-400 max-w-md mx-auto mb-8">Advanced analytics, AI insights, peptide breakdowns, and more.</p>
              <Link to={createPageUrl('Premium')}>
                <Button className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl h-12 px-8 text-base">
                  <Crown className="w-5 h-5 mr-2" />Get the edge. Upgrade for $5.99/month.
                </Button>
              </Link>
            </div>
            <div className="p-8 opacity-40 pointer-events-none space-y-4">
              {[1,2,3].map(i => <div key={i} className="bg-slate-800 rounded-xl h-28 animate-pulse" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 mb-6">
          <ArrowLeft className="w-4 h-4" />Back to Dashboard
        </Link>

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-semibold text-slate-200">Your Wellness Story</h1>
              <PremiumBadge size="sm" />
            </div>
            <p className="text-slate-400 text-sm">A calm, friendly look at how you've been doing</p>
          </div>
          <Button variant="ghost" onClick={handleExport} className="text-slate-500 hover:text-slate-300 gap-2">
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>

        <div className="space-y-5">
          {/* 1. How You've Been Feeling */}
          <HowYouveBeenFeeling wellnessLogs={wellnessLogs} />

          {/* 2 + 3 side by side on larger screens */}
          <div className="grid md:grid-cols-2 gap-5">
            <WhatIsHelpingYou peptideLogs={peptideLogs} wellnessLogs={wellnessLogs} />
            <WhatsDrainingYou peptideLogs={peptideLogs} wellnessLogs={wellnessLogs} />
          </div>

          {/* 4. Peptide Consistency Tracker */}
          <PeptideConsistencyTracker peptideLogs={peptideLogs} />

          {/* 5. Peptide Benefits Overview */}
          <PeptideBenefitsOverview peptideLogs={peptideLogs} cycles={cycles} />

          {/* 6. Weekly Wellness Reflection */}
          <WeeklyWellnessReflection wellnessLogs={wellnessLogs} peptideLogs={peptideLogs} />

          {/* 7. AI Insights */}
          <AIInsights peptideLogs={peptideLogs} reminders={reminders} wellnessLogs={wellnessLogs} />
        </div>
      </div>
    </div>
  );
}