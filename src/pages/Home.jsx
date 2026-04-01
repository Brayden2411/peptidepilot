import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import PullToRefresh from '@/components/core/PullToRefresh';
import WelcomeHeader from '../components/dashboard/WelcomeHeader';
import QuickActions from '../components/dashboard/QuickActions';
import TodaysActionCard from '../components/dashboard/TodaysActionCard';
import MiniCalendarPreview from '../components/dashboard/MiniCalendarPreview';
import QuickMetrics from '../components/dashboard/QuickMetrics';
import ActiveCycleMiniHub from '../components/dashboard/ActiveCycleMiniHub';
import PremiumInsightTeaser from '../components/dashboard/PremiumInsightTeaser';
import TodayCycleSchedule from '../components/dashboard/TodayCycleSchedule';
import InstallBanner from '../components/dashboard/InstallBanner';
import { useSubscription } from '../components/premium/useSubscription';
import { useAppSync } from '../components/core/useAppSync';

export default function Home() {
  const [user, setUser] = useState(null);
  const { isPremium } = useSubscription();
  const queryClient = useQueryClient();
  useAppSync(); // global real-time sync — updates any query on log/edit/delete events

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs', user?.email],
    queryFn: () => user ? base44.entities.PeptideLog.filter({ created_by: user.email }, '-date', 200) : [],
    enabled: !!user,
    initialData: [],
    staleTime: 30_000,
  });

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs', user?.email],
    queryFn: () => user ? base44.entities.WellnessLog.filter({ created_by: user.email }, '-date', 14) : [],
    enabled: !!user,
    initialData: [],
    staleTime: 30_000,
  });

  const { data: cycles } = useQuery({
    queryKey: ['peptideCycles', user?.email],
    queryFn: () => user ? base44.entities.PeptideCycle.filter({ created_by: user.email }, '-start_date', 50) : [],
    enabled: !!user,
    initialData: [],
    staleTime: 30_000,
  });

  const { data: reminders } = useQuery({
    queryKey: ['reminders', user?.email],
    queryFn: () => user ? base44.entities.Reminder.filter({ created_by: user.email }, 'time', 100) : [],
    enabled: !!user,
    initialData: [],
    staleTime: 30_000,
  });

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] }),
      queryClient.invalidateQueries({ queryKey: ['wellnessLogs'] }),
      queryClient.invalidateQueries({ queryKey: ['peptideCycles'] }),
      queryClient.invalidateQueries({ queryKey: ['reminders'] }),
    ]);
  }, [queryClient]);

  return (
    <PullToRefresh onRefresh={handleRefresh}>
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">

        {/* Greeting */}
        <WelcomeHeader user={user} />

        {/* PWA install banner — only shown when installable */}
        <InstallBanner />

        {/* Today's cycle reminders */}
        <TodayCycleSchedule reminders={reminders} peptideLogs={peptideLogs} />

        {/* Quick action buttons */}
        <QuickActions />

        {/* Quick wellness metrics */}
        <QuickMetrics wellnessLogs={wellnessLogs} />

        {/* Today's doses + 7-day upcoming — side by side on large screens */}
        <div className="grid lg:grid-cols-2 gap-6">
          <TodaysActionCard peptideLogs={peptideLogs} />
          <MiniCalendarPreview peptideLogs={peptideLogs} />
        </div>

        {/* Active cycle hub */}
        <ActiveCycleMiniHub cycles={cycles} />

        {/* Premium teaser — hidden when already premium */}
        <PremiumInsightTeaser isPremium={isPremium} />

      </div>
    </div>
    </PullToRefresh>
  );
}