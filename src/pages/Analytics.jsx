import React, { useState, useCallback, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import PullToRefresh from '@/components/core/PullToRefresh';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Crown, Lock, Download, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns';
import { useSubscription } from '@/components/premium/useSubscription';
import { useAppSync } from '@/components/core/useAppSync';
import PremiumBadge from '@/components/premium/PremiumBadge';
import MonthDetailView from '@/components/analytics/MonthDetailView';

function groupByMonth(logs) {
  const map = {};
  logs.forEach(log => {
    const key = log.date ? format(parseISO(log.date), 'yyyy-MM') : null;
    if (!key) return;
    if (!map[key]) map[key] = [];
    map[key].push(log);
  });
  return map;
}

function avg(arr, key) {
  const vals = arr.map(l => l[key]).filter(v => v != null && v > 0);
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function getTrend(wellnessLogs, prevWellnessLogs) {
  const cur = avg(wellnessLogs, 'overall_wellness');
  const prev = avg(prevWellnessLogs, 'overall_wellness');
  if (cur == null) return null;
  if (prev == null) return 'stable';
  const diff = cur - prev;
  if (diff > 0.4) return 'up';
  if (diff < -0.4) return 'down';
  return 'stable';
}

function TrendBadge({ trend }) {
  if (!trend) return null;
  if (trend === 'up') return <span className="text-emerald-300 text-sm font-medium">↑ Improving</span>;
  if (trend === 'down') return <span className="text-red-400 text-sm font-medium">↓ Declining</span>;
  return <span className="text-slate-400 text-sm font-medium">→ Stable</span>;
}

function MonthCard({ monthKey, peptideLogs, wellnessLogs, prevWellnessLogs, onClick }) {
  const label = format(parseISO(`${monthKey}-01`), 'MMMM yyyy');
  const topPeptide = (() => {
    const map = {};
    peptideLogs.filter(l => l.status === 'logged').forEach(l => { map[l.peptide_name] = (map[l.peptide_name] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1])[0]?.[0];
  })();
  const avgWellness = avg(wellnessLogs, 'overall_wellness');
  const trend = getTrend(wellnessLogs, prevWellnessLogs);

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-600 hover:bg-slate-800/50 transition-all group"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-slate-200">{label}</h3>
        <div className="flex items-center gap-2">
          <TrendBadge trend={trend} />
          <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 transition-colors" />
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div>
        <p className="text-xs text-slate-500">Peptide Logs</p>
        <p className="text-lg font-bold text-slate-200">{peptideLogs.length}</p>
      </div>
      <div>
        <p className="text-xs text-slate-500">Wellness Logs</p>
        <p className="text-lg font-bold text-slate-200">{wellnessLogs.length}</p>
      </div>
      <div>
        <p className="text-xs text-slate-500">Top Peptide</p>
        <p className="text-sm font-semibold text-teal-400 truncate">{topPeptide ?? '—'}</p>
      </div>
      <div>
        <p className="text-xs text-slate-500">Avg Wellness</p>
        <p className="text-lg font-bold text-slate-200">{avgWellness ? avgWellness.toFixed(1) : '—'}</p>
      </div>
      </div>
      <p className="text-xs text-slate-600 mt-3 group-hover:text-slate-400 transition-colors">Tap to see full history & insights →</p>
    </button>
  );
}

export default function Analytics() {
  const { isPremium, isLoading: subLoading } = useSubscription();
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();
  useAppSync();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['wellnessLogs'] }),
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] }),
      queryClient.invalidateQueries({ queryKey: ['peptideCycles'] }),
    ]);
  }, [queryClient]);

  const { data: wellnessLogs } = useQuery({
    queryKey: ['wellnessLogs', user?.email],
    queryFn: () => user ? base44.entities.WellnessLog.filter({ created_by: user.email }, '-date', 200) : [],
    enabled: !!user,
    initialData: []
  });

  const { data: peptideLogs } = useQuery({
    queryKey: ['peptideLogs', user?.email],
    queryFn: () => user ? base44.entities.PeptideLog.filter({ created_by: user.email }, '-date', 500) : [],
    enabled: !!user,
    initialData: []
  });

  const { data: cycles } = useQuery({
    queryKey: ['peptideCycles', user?.email],
    queryFn: () => user ? base44.entities.PeptideCycle.filter({ created_by: user.email }, '-start_date', 50) : [],
    enabled: !!user,
    initialData: []
  });

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), peptideLogs, wellnessLogs }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${format(new Date(), 'yyyy-MM-dd')}.json`;
    document.body.appendChild(a); a.click(); URL.revokeObjectURL(url); a.remove();
  };

  if (!isPremium && !subLoading) {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 mb-6">
            <ArrowLeft className="w-4 h-4" />Back to Dashboard
          </Link>
          <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden">
            <div className="px-6 py-10 sm:p-12 text-center">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center mx-auto mb-6">
                <Lock className="w-8 h-8 sm:w-10 sm:h-10 text-teal-400" />
              </div>
              <div className="flex items-center justify-center gap-2 mb-3">
                <h1 className="text-2xl sm:text-3xl font-semibold text-slate-200">Analytics</h1>
                <span className="bg-teal-500 text-slate-950 px-2 py-1 rounded-md text-xs font-semibold">PRO</span>
              </div>
              <p className="text-slate-400 max-w-md mx-auto mb-8 text-sm sm:text-base">Full peptide history, monthly analytics, impact insights, and more.</p>
              <Link to={createPageUrl('Premium')} className="block">
                <Button className="w-full sm:w-auto bg-teal-500 hover:bg-teal-600 text-slate-950 rounded-xl h-12 px-6 text-sm sm:text-base font-semibold shadow-[0_0_12px_rgba(45,212,191,0.35)]">
                  <Crown className="w-4 h-4 mr-2 shrink-0" />
                  <span>Upgrade to Pro — $5.99/month</span>
                </Button>
              </Link>
            </div>
            <div className="px-6 pb-8 opacity-40 pointer-events-none space-y-4">
              {[1,2,3].map(i => <div key={i} className="bg-slate-800 rounded-xl h-20 animate-pulse" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Group by month
  const peptideByMonth = groupByMonth(peptideLogs);
  const wellnessByMonth = groupByMonth(wellnessLogs);
  const allMonths = [...new Set([...Object.keys(peptideByMonth), ...Object.keys(wellnessByMonth)])].sort((a, b) => b.localeCompare(a));

  if (selectedMonth) {
    return (
      <MonthDetailView
        monthKey={selectedMonth}
        peptideLogs={peptideByMonth[selectedMonth] || []}
        wellnessLogs={wellnessByMonth[selectedMonth] || []}
        cycles={cycles}
        onBack={() => setSelectedMonth(null)}
      />
    );
  }

  return (
    <PullToRefresh onRefresh={handleRefresh}>
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-300 mb-6">
          <ArrowLeft className="w-4 h-4" />Back to Dashboard
        </Link>

        <div className="flex items-start justify-between gap-3 mb-8">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h1 className="text-2xl font-semibold text-slate-200">Analytics</h1>
              <span className="bg-teal-500 text-slate-950 px-2 py-1 rounded-md text-xs font-semibold shrink-0">PRO</span>
            </div>
            <p className="text-slate-400 text-sm">History, patterns, and peptide intelligence by month</p>
          </div>
          <Button variant="ghost" onClick={handleExport} className="text-slate-500 hover:text-slate-300 gap-2 shrink-0">
            <Download className="w-4 h-4" /><span className="hidden sm:inline">Export</span>
          </Button>
        </div>

        {allMonths.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
            <p className="text-slate-400">No logs yet. Start logging peptides and wellness check-ins to see your history here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {allMonths.map((month, i) => {
              const prevMonth = allMonths[i + 1];
              return (
                <MonthCard
                  key={month}
                  monthKey={month}
                  peptideLogs={peptideByMonth[month] || []}
                  wellnessLogs={wellnessByMonth[month] || []}
                  prevWellnessLogs={prevMonth ? (wellnessByMonth[prevMonth] || []) : []}
                  onClick={() => setSelectedMonth(month)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
    </PullToRefresh>
  );
}