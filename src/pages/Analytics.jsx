import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  ArrowLeft, BarChart3, TrendingUp, Brain, Lock, Crown,
  Moon, Zap, Heart, Dumbbell, Target, ArrowUpRight, ArrowDownRight, Minus, Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { format, subDays, parseISO, differenceInDays } from 'date-fns';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import PremiumBadge from '@/components/premium/PremiumBadge';
import PeptideUsageTable from '@/components/analytics/PeptideUsageTable';
import ConsistencyScore from '@/components/analytics/ConsistencyScore';
import TopPeptides from '@/components/analytics/TopPeptides';
import CycleAnalytics from '@/components/analytics/CycleAnalytics';
import UsageTrendChart from '@/components/analytics/UsageTrendChart';
import AIInsights from '@/components/analytics/AIInsights';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-slate-100 p-3">
        <p className="text-sm font-medium text-slate-900 mb-1">{label}</p>
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-slate-600">{entry.name}:</span>
            <span className="font-medium">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const MicroTrendLabel = ({ current, previous }) => {
  if (current == null || previous == null) return null;
  const diff = current - previous;
  const absDiff = Math.abs(diff);

  if (absDiff < 0.3) {
    return <span className="text-xs text-slate-400 font-medium">→ Stable</span>;
  }
  if (diff > 0) {
    return <span className="text-xs text-emerald-300 font-medium">↑ Improving</span>;
  }
  if (diff < -1.5) {
    return <span className="text-xs text-yellow-400 font-medium">⚠ Needs attention</span>;
  }
  return <span className="text-xs text-red-400 font-medium">↓ Declining</span>;
};

const TrendIndicator = ({ current, previous }) => {
  const diff = current - previous;
  const percentage = previous > 0 ? ((diff / previous) * 100).toFixed(1) : 0;
  const isNeutral = Math.abs(diff) < 0.3;
  if (isNeutral) return <div className="flex items-center gap-1 text-slate-500"><Minus className="w-4 h-4" /><span className="text-sm">Stable</span></div>;
  return diff > 0
    ? <div className="flex items-center gap-1 text-emerald-600"><ArrowUpRight className="w-4 h-4" /><span className="text-sm">+{percentage}%</span></div>
    : <div className="flex items-center gap-1 text-rose-600"><ArrowDownRight className="w-4 h-4" /><span className="text-sm">{percentage}%</span></div>;
};

export default function Analytics() {
  const { isPremium, isLoading: subLoading } = useSubscription();
  useAppSync();
  const [timeRange, setTimeRange] = useState('30');
  const [trendView, setTrendView] = useState('weekly');
  const [exportLoading, setExportLoading] = useState(false);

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

  const filteredWellness = wellnessLogs.filter(log => {
    const cutoff = subDays(new Date(), parseInt(timeRange));
    return parseISO(log.date) >= cutoff;
  });

  const chartData = [...filteredWellness].reverse().map(log => ({
    date: format(parseISO(log.date), 'MMM d'),
    Sleep: log.sleep_quality || 0,
    Energy: log.energy_level || 0,
    Mood: log.mood || 0,
    Recovery: log.recovery || 0,
    Focus: log.focus || 0
  }));

  const calculateAverages = (logs) => {
    if (!logs.length) return null;
    return {
      sleep: (logs.reduce((a, b) => a + (b.sleep_quality || 0), 0) / logs.length).toFixed(1),
      energy: (logs.reduce((a, b) => a + (b.energy_level || 0), 0) / logs.length).toFixed(1),
      mood: (logs.reduce((a, b) => a + (b.mood || 0), 0) / logs.length).toFixed(1),
      recovery: (logs.reduce((a, b) => a + (b.recovery || 0), 0) / logs.length).toFixed(1),
      focus: (logs.reduce((a, b) => a + (b.focus || 0), 0) / logs.length).toFixed(1)
    };
  };

  const currentWeekLogs = filteredWellness.filter(l => differenceInDays(new Date(), parseISO(l.date)) <= 7);
  const previousWeekLogs = filteredWellness.filter(l => { const d = differenceInDays(new Date(), parseISO(l.date)); return d > 7 && d <= 14; });
  const currentAvg = calculateAverages(currentWeekLogs);
  const previousAvg = calculateAverages(previousWeekLogs);

  const radarData = currentAvg ? [
    { metric: 'Sleep', value: parseFloat(currentAvg.sleep), fullMark: 10 },
    { metric: 'Energy', value: parseFloat(currentAvg.energy), fullMark: 10 },
    { metric: 'Mood', value: parseFloat(currentAvg.mood), fullMark: 10 },
    { metric: 'Recovery', value: parseFloat(currentAvg.recovery), fullMark: 10 },
    { metric: 'Focus', value: parseFloat(currentAvg.focus), fullMark: 10 }
  ] : [];

  const handleExport = async () => {
    setExportLoading(true);
    const snapshot = {
      exportedAt: new Date().toISOString(),
      peptideLogs,
      wellnessLogs,
      reminders,
      summary: {
        totalPeptideDoses: peptideLogs.length,
        totalWellnessLogs: wellnessLogs.length,
        currentWeekAverages: currentAvg,
        peptideUsed: [...new Set(peptideLogs.map(l => l.peptide_name))]
      }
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
    setExportLoading(false);
  };

  if (!isPremium && !subLoading) {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
            <ArrowLeft className="w-4 h-4" />Back to Dashboard
          </Link>
          <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden">
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-12 text-center">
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
            <div className="p-8 opacity-50 pointer-events-none">
              <div className="grid md:grid-cols-3 gap-4 mb-6">{[1,2,3].map(i => <div key={i} className="bg-slate-800 rounded-xl h-32 animate-pulse" />)}</div>
              <div className="bg-slate-800 rounded-xl h-64 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />Back to Dashboard
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-semibold text-slate-900">Advanced Analytics</h1>
              <PremiumBadge size="sm" />
            </div>
            <p className="text-slate-500 text-sm">Deep insights into your peptide usage and wellness journey</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <Tabs value={timeRange} onValueChange={setTimeRange}>
              <TabsList className="bg-white border">
                <TabsTrigger value="7">7d</TabsTrigger>
                <TabsTrigger value="30">30d</TabsTrigger>
                <TabsTrigger value="90">90d</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button variant="outline" onClick={handleExport} disabled={exportLoading} className="gap-2">
              <Download className="w-4 h-4" />
              {exportLoading ? 'Exporting...' : 'Export'}
            </Button>
          </div>
        </div>

        {/* Row 1: Top Peptides, Consistency Score, Cycle Analytics */}
        <div className="grid md:grid-cols-3 gap-5 mb-6">
          <TopPeptides peptideLogs={peptideLogs} />
          <ConsistencyScore peptideLogs={peptideLogs} reminders={reminders} />
          <CycleAnalytics peptideLogs={peptideLogs} reminders={reminders} />
        </div>

        {/* Row 2: Peptide Usage Table */}
        <div className="mb-6">
          <PeptideUsageTable peptideLogs={peptideLogs} reminders={reminders} />
        </div>

        {/* Row 3: Usage Trend Chart */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-violet-500" />
                Peptide Usage Trends
              </CardTitle>
              <Tabs value={trendView} onValueChange={setTrendView}>
                <TabsList className="bg-slate-50 border h-8 text-xs">
                  <TabsTrigger value="weekly" className="text-xs">Weekly</TabsTrigger>
                  <TabsTrigger value="monthly" className="text-xs">Monthly</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent>
            <UsageTrendChart peptideLogs={peptideLogs} view={trendView} />
          </CardContent>
        </Card>

        {/* Row 4: Wellness Trends + Radar */}
        <div className="grid lg:grid-cols-3 gap-6 mb-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-slate-400" />
                Wellness Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length > 1 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="energyGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/><stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis domain={[0, 10]} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="Sleep" stroke="#6366f1" fill="url(#sleepGrad)" strokeWidth={2} />
                      <Area type="monotone" dataKey="Energy" stroke="#f59e0b" fill="url(#energyGrad)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-slate-400 text-sm">Log wellness data to see trends</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Week-over-Week</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {currentAvg && previousAvg ? (
                [
                  { key: 'sleep', label: 'Sleep', icon: Moon },
                  { key: 'energy', label: 'Energy', icon: Zap },
                  { key: 'mood', label: 'Mood', icon: Heart },
                  { key: 'recovery', label: 'Recovery', icon: Dumbbell },
                  { key: 'focus', label: 'Focus', icon: Target }
                ].map(m => (
                  <div key={m.key} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <m.icon className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-sm text-slate-600">{m.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">{currentAvg[m.key]}</span>
                      <MicroTrendLabel current={parseFloat(currentAvg[m.key])} previous={parseFloat(previousAvg[m.key])} />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400 text-center py-6">Need 2 weeks of wellness logs</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Row 5: AI Insights */}
        <AIInsights peptideLogs={peptideLogs} reminders={reminders} wellnessLogs={wellnessLogs} />
      </div>
    </div>
  );
}