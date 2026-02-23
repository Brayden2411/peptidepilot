import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Moon, Zap, Heart, Dumbbell, Brain } from 'lucide-react';
import WelcomeHeader from '../components/dashboard/WelcomeHeader';
import QuickActions from '../components/dashboard/QuickActions';
import RecentActivity from '../components/dashboard/RecentActivity';
import GoalsProgress from '../components/dashboard/GoalsProgress';
import WellnessTrend from '../components/charts/WellnessTrend';
import MetricCard from '../components/ui/MetricCard';
import UpgradeCard from '../components/premium/UpgradeCard';
import { useSubscription } from '../components/premium/useSubscription';

export default function Home() {
  const [user, setUser] = useState(null);
  const { isPremium } = useSubscription();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 10),
    initialData: []
  });

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 14),
    initialData: []
  });

  const { data: goals } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.UserGoal.list(),
    initialData: []
  });

  const avgMetrics = wellnessLogs.length > 0 ? {
    sleep:    (wellnessLogs.reduce((a, b) => a + (b.sleep_quality || 0), 0) / wellnessLogs.length).toFixed(1),
    energy:   (wellnessLogs.reduce((a, b) => a + (b.energy_level  || 0), 0) / wellnessLogs.length).toFixed(1),
    mood:     (wellnessLogs.reduce((a, b) => a + (b.mood          || 0), 0) / wellnessLogs.length).toFixed(1),
    recovery: (wellnessLogs.reduce((a, b) => a + (b.recovery      || 0), 0) / wellnessLogs.length).toFixed(1),
    focus:    (wellnessLogs.reduce((a, b) => a + (b.focus         || 0), 0) / wellnessLogs.length).toFixed(1),
  } : null;

  const metricCards = avgMetrics ? [
    { title: 'Sleep Quality', value: `${avgMetrics.sleep}/10`, icon: Moon,     color: '#818CF8' },
    { title: 'Energy Level',  value: `${avgMetrics.energy}/10`,icon: Zap,      color: '#F5C16C' },
    { title: 'Mood',          value: `${avgMetrics.mood}/10`,  icon: Heart,    color: '#FF6B6B' },
    { title: 'Recovery',      value: `${avgMetrics.recovery}/10`,icon: Dumbbell,color: '#00C2A8' },
    { title: 'Focus',         value: `${avgMetrics.focus}/10`, icon: Brain,    color: '#4DE2C1' },
  ] : [];

  return (
    <div className="min-h-screen" style={{ background: '#0B0F19' }}>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">

        <WelcomeHeader user={user} />

        <QuickActions />

        {avgMetrics && (
          <div>
            <p className="text-sm font-medium mb-4 uppercase tracking-wide" style={{ color: '#A7B0C0' }}>
              14-Day Averages
            </p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {metricCards.map((m, i) => (
                <MetricCard
                  key={i}
                  title={m.title}
                  value={m.value}
                  subtitle="14-day avg"
                  icon={m.icon}
                  accentColor={m.color}
                />
              ))}
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <WellnessTrend data={wellnessLogs} />
          </div>
          <div>
            <GoalsProgress goals={goals} />
          </div>
        </div>

        <RecentActivity peptideLogs={peptideLogs} wellnessLogs={wellnessLogs} />

        {!isPremium && <UpgradeCard />}
      </div>
    </div>
  );
}