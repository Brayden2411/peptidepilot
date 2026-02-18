import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  ArrowLeft, BarChart3, TrendingUp, TrendingDown, Brain, 
  Sparkles, Loader2, Calendar, Moon, Zap, Heart, Dumbbell, Target,
  Lock, Crown, ArrowUpRight, ArrowDownRight, Minus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { format, subDays, parseISO, differenceInDays } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area, BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import ReactMarkdown from 'react-markdown';
import { useSubscription } from '@/components/premium/useSubscription';
import PremiumBadge from '@/components/premium/PremiumBadge';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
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

const TrendIndicator = ({ current, previous, label }) => {
  const diff = current - previous;
  const percentage = previous > 0 ? ((diff / previous) * 100).toFixed(1) : 0;
  const isUp = diff > 0;
  const isNeutral = Math.abs(diff) < 0.3;

  return (
    <div className="flex items-center gap-2">
      {isNeutral ? (
        <div className="flex items-center gap-1 text-slate-500">
          <Minus className="w-4 h-4" />
          <span className="text-sm">Stable</span>
        </div>
      ) : isUp ? (
        <div className="flex items-center gap-1 text-emerald-600">
          <ArrowUpRight className="w-4 h-4" />
          <span className="text-sm">+{percentage}%</span>
        </div>
      ) : (
        <div className="flex items-center gap-1 text-rose-600">
          <ArrowDownRight className="w-4 h-4" />
          <span className="text-sm">{percentage}%</span>
        </div>
      )}
    </div>
  );
};

export default function Analytics() {
  const { isPremium, isLoading: subLoading } = useSubscription();
  const [generatingReport, setGeneratingReport] = useState(false);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [timeRange, setTimeRange] = useState('30');

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs', 'all'],
    queryFn: () => base44.entities.WellnessLog.list('-date', 90),
    initialData: []
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs', 'all'],
    queryFn: () => base44.entities.PeptideLog.list('-date', 90),
    initialData: []
  });

  const filteredWellness = wellnessLogs.filter(log => {
    const logDate = parseISO(log.date);
    const cutoff = subDays(new Date(), parseInt(timeRange));
    return logDate >= cutoff;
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
    if (logs.length === 0) return null;
    return {
      sleep: (logs.reduce((a, b) => a + (b.sleep_quality || 0), 0) / logs.length).toFixed(1),
      energy: (logs.reduce((a, b) => a + (b.energy_level || 0), 0) / logs.length).toFixed(1),
      mood: (logs.reduce((a, b) => a + (b.mood || 0), 0) / logs.length).toFixed(1),
      recovery: (logs.reduce((a, b) => a + (b.recovery || 0), 0) / logs.length).toFixed(1),
      focus: (logs.reduce((a, b) => a + (b.focus || 0), 0) / logs.length).toFixed(1)
    };
  };

  const currentWeekLogs = filteredWellness.filter(log => {
    const logDate = parseISO(log.date);
    return differenceInDays(new Date(), logDate) <= 7;
  });

  const previousWeekLogs = filteredWellness.filter(log => {
    const logDate = parseISO(log.date);
    const daysDiff = differenceInDays(new Date(), logDate);
    return daysDiff > 7 && daysDiff <= 14;
  });

  const currentAvg = calculateAverages(currentWeekLogs);
  const previousAvg = calculateAverages(previousWeekLogs);

  const radarData = currentAvg ? [
    { metric: 'Sleep', value: parseFloat(currentAvg.sleep), fullMark: 10 },
    { metric: 'Energy', value: parseFloat(currentAvg.energy), fullMark: 10 },
    { metric: 'Mood', value: parseFloat(currentAvg.mood), fullMark: 10 },
    { metric: 'Recovery', value: parseFloat(currentAvg.recovery), fullMark: 10 },
    { metric: 'Focus', value: parseFloat(currentAvg.focus), fullMark: 10 }
  ] : [];

  const peptideFrequency = peptideLogs.reduce((acc, log) => {
    acc[log.peptide_name] = (acc[log.peptide_name] || 0) + 1;
    return acc;
  }, {});

  const peptideChartData = Object.entries(peptideFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  const generateWeeklyReport = async () => {
    setGeneratingReport(true);

    const prompt = `You are an expert wellness analyst. Based on the following user tracking data, generate a comprehensive weekly wellness report with actionable insights.

**Current Week Averages (last 7 days):**
${currentAvg ? `
- Sleep Quality: ${currentAvg.sleep}/10
- Energy Level: ${currentAvg.energy}/10
- Mood: ${currentAvg.mood}/10
- Recovery: ${currentAvg.recovery}/10
- Focus: ${currentAvg.focus}/10
` : 'No data for current week'}

**Previous Week Averages (8-14 days ago):**
${previousAvg ? `
- Sleep Quality: ${previousAvg.sleep}/10
- Energy Level: ${previousAvg.energy}/10
- Mood: ${previousAvg.mood}/10
- Recovery: ${previousAvg.recovery}/10
- Focus: ${previousAvg.focus}/10
` : 'No data for previous week'}

**Peptides Used (last 30 days):**
${Object.entries(peptideFrequency).map(([name, count]) => `- ${name}: ${count} doses`).join('\n') || 'No peptide logs'}

**Total Wellness Logs:** ${filteredWellness.length} entries over ${timeRange} days

Please provide:
1. **Weekly Summary** - Brief overview of overall wellness trends
2. **Key Insights** - 3-4 specific observations about patterns and correlations
3. **Performance Highlights** - What's improving and areas of strength
4. **Areas for Attention** - Any declining metrics or concerns
5. **Personalized Recommendations** - 3-4 actionable suggestions based on the data
6. **Peptide Protocol Analysis** - Observations about usage patterns and timing

Keep the tone supportive and educational. Use markdown formatting with emojis for visual appeal.`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      add_context_from_internet: true
    });

    setWeeklyReport(result);
    setGeneratingReport(false);
  };

  if (!isPremium && !subLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden">
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-12 text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center mx-auto mb-6">
                <Lock className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl font-semibold text-white mb-3">Unlock Your True Potential</h1>
              <p className="text-slate-400 max-w-md mx-auto mb-2">
                Get the edge with deeper insights, smarter analytics, and seamless health integrations.
              </p>
              <p className="text-slate-500 text-sm mb-8">Advanced analytics dashboard · Weekly AI reports · Trend correlations</p>
              <Link to={createPageUrl('Premium')}>
                <Button className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl h-12 px-8 text-base">
                  <Crown className="w-5 h-5 mr-2" />
                  Get the edge. Upgrade for $5.99/month.
                </Button>
              </Link>
            </div>

            <div className="p-8 opacity-50 pointer-events-none">
              <div className="grid md:grid-cols-3 gap-4 mb-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="bg-slate-100 rounded-xl h-32 animate-pulse" />
                ))}
              </div>
              <div className="bg-slate-100 rounded-xl h-64 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-semibold text-slate-900">Advanced Analytics</h1>
              <PremiumBadge size="sm" />
            </div>
            <p className="text-slate-500">Deep insights into your wellness journey</p>
          </div>
          <Tabs value={timeRange} onValueChange={setTimeRange}>
            <TabsList className="bg-white border">
              <TabsTrigger value="7">7 Days</TabsTrigger>
              <TabsTrigger value="30">30 Days</TabsTrigger>
              <TabsTrigger value="90">90 Days</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Week-over-Week Comparison */}
        <div className="grid md:grid-cols-5 gap-4 mb-8">
          {currentAvg && previousAvg && [
            { key: 'sleep', label: 'Sleep', icon: Moon, color: 'indigo' },
            { key: 'energy', label: 'Energy', icon: Zap, color: 'amber' },
            { key: 'mood', label: 'Mood', icon: Heart, color: 'rose' },
            { key: 'recovery', label: 'Recovery', icon: Dumbbell, color: 'emerald' },
            { key: 'focus', label: 'Focus', icon: Target, color: 'violet' }
          ].map(metric => (
            <Card key={metric.key} className="bg-white">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <metric.icon className={`w-4 h-4 text-${metric.color}-500`} />
                  <span className="text-sm text-slate-600">{metric.label}</span>
                </div>
                <p className="text-2xl font-semibold text-slate-900 mb-1">
                  {currentAvg[metric.key]}/10
                </p>
                <TrendIndicator 
                  current={parseFloat(currentAvg[metric.key])} 
                  previous={parseFloat(previousAvg[metric.key])} 
                />
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          {/* Trend Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-slate-400" />
                Wellness Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length > 1 ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="sleepGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="energyGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <YAxis domain={[0, 10]} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="Sleep" stroke="#6366f1" fill="url(#sleepGradient)" strokeWidth={2} />
                      <Area type="monotone" dataKey="Energy" stroke="#f59e0b" fill="url(#energyGradient)" strokeWidth={2} />
                      <Line type="monotone" dataKey="Mood" stroke="#ec4899" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="Recovery" stroke="#10b981" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="Focus" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-72 flex items-center justify-center text-slate-400">
                  Log more wellness data to see trends
                </div>
              )}
            </CardContent>
          </Card>

          {/* Radar Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-slate-400" />
                Current Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              {radarData.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="metric" tick={{ fill: '#64748b', fontSize: 12 }} />
                      <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
                      <Radar name="Current" dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} strokeWidth={2} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-slate-400">
                  No data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Peptide Usage */}
        {peptideChartData.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Peptide Usage Frequency</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={peptideChartData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} width={100} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* AI Weekly Report */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-amber-500" />
                AI Weekly Report
              </CardTitle>
              <Button
                onClick={generateWeeklyReport}
                disabled={generatingReport}
                className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl"
              >
                {generatingReport ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Report
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {weeklyReport ? (
              <div className="prose prose-slate max-w-none">
                <ReactMarkdown>{weeklyReport}</ReactMarkdown>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400">
                <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Click "Generate Report" to get AI-powered insights based on your tracking data</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}