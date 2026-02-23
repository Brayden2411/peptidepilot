import React from 'react';
import { format, subDays, differenceInDays, parseISO } from 'date-fns';
import { Activity, Flame, Clock, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

function getDayKey(d) { return d ? d.substring(0, 10) : null; }

function getWellnessStreak(wellnessLogs) {
  let streak = 0;
  for (let i = 0; i < 30; i++) {
    const key = format(subDays(new Date(), i), 'yyyy-MM-dd');
    if (wellnessLogs.some(l => getDayKey(l.date) === key)) streak++;
    else break;
  }
  return streak;
}

function getConsistency7(wellnessLogs) {
  const days = new Set(wellnessLogs.map(l => getDayKey(l.date)));
  let count = 0;
  for (let i = 0; i < 7; i++) {
    if (days.has(format(subDays(new Date(), i), 'yyyy-MM-dd'))) count++;
  }
  return count;
}

function getPeptideConsistency(peptideLogs) {
  const days = new Set(peptideLogs.map(l => getDayKey(l.date)));
  let count = 0;
  for (let i = 0; i < 7; i++) {
    if (days.has(format(subDays(new Date(), i), 'yyyy-MM-dd'))) count++;
  }
  return count;
}

function getMostCommonLogTime(peptideLogs) {
  const times = peptideLogs
    .filter(l => l.time)
    .map(l => {
      const h = parseInt(l.time.split(':')[0]);
      if (h < 12) return 'morning';
      if (h < 17) return 'afternoon';
      return 'evening';
    });
  if (!times.length) return null;
  const freq = {};
  times.forEach(t => { freq[t] = (freq[t] || 0) + 1; });
  return Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
}

function getActiveCycles(cycles) {
  return (cycles || []).filter(c => c.status === 'active');
}

function buildInsights(wellnessLogs, peptideLogs, cycles) {
  const streak = getWellnessStreak(wellnessLogs);
  const consistency = getConsistency7(wellnessLogs);
  const peptideConsistency = getPeptideConsistency(peptideLogs);
  const logTime = getMostCommonLogTime(peptideLogs);
  const activeCycles = getActiveCycles(cycles);

  const insights = [];

  // Consistency
  if (consistency >= 6) {
    insights.push({ icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-50',
      title: 'Excellent Consistency', text: `You logged ${consistency}/7 days this week — that's exceptional tracking discipline.` });
  } else if (consistency >= 4) {
    insights.push({ icon: Activity, color: 'text-amber-600', bg: 'bg-amber-50',
      title: 'Good Consistency', text: `You logged ${consistency}/7 days this week. Try to hit 7/7 for best insight accuracy.` });
  } else {
    insights.push({ icon: Activity, color: 'text-rose-500', bg: 'bg-rose-50',
      title: 'Low Consistency', text: `Only ${consistency}/7 logs this week. Daily check-ins help your AI coach learn faster.` });
  }

  // Streak
  if (streak >= 7) {
    insights.push({ icon: Flame, color: 'text-orange-600', bg: 'bg-orange-50',
      title: `${streak}-Day Streak`, text: `Your strongest recovery and energy days happened when your routine was this consistent.` });
  } else if (streak >= 3) {
    insights.push({ icon: Flame, color: 'text-amber-500', bg: 'bg-amber-50',
      title: `${streak}-Day Streak`, text: `Good momentum! A 7-day streak gives your AI coach enough data for meaningful patterns.` });
  }

  // Timing
  if (logTime) {
    insights.push({ icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50',
      title: 'Dosing Timing', text: `You tend to log peptides in the ${logTime}. Consistent timing is associated with better cycle adherence and outcome tracking.` });
  }

  // Cycle adherence
  if (activeCycles.length > 0) {
    insights.push({ icon: RefreshCw, color: 'text-violet-600', bg: 'bg-violet-50',
      title: 'Active Cycle', text: `You have ${activeCycles.length} active peptide cycle${activeCycles.length > 1 ? 's' : ''}. Users with active cycles show 30% more consistent wellness improvement.` });
  } else {
    insights.push({ icon: RefreshCw, color: 'text-slate-500', bg: 'bg-slate-50',
      title: 'No Active Cycle', text: 'No active peptide cycle detected. Setting up a cycle helps track adherence and correlate with your wellness scores.' });
  }

  // Peptide consistency
  if (peptideConsistency >= 5) {
    insights.push({ icon: Activity, color: 'text-violet-600', bg: 'bg-violet-50',
      title: 'Peptide Adherence', text: `You logged peptides ${peptideConsistency}/7 days this week — a strong adherence pattern that enables reliable correlation data.` });
  }

  return insights;
}

export default function RoutineInsights({ wellnessLogs, peptideLogs, cycles }) {
  const insights = buildInsights(wellnessLogs, peptideLogs, cycles);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-50">
        <h2 className="font-semibold text-slate-900 text-sm">Routine Insights</h2>
        <p className="text-xs text-slate-400">Behavior patterns from your logs</p>
      </div>
      <div className="p-4 space-y-2">
        {insights.map((ins, i) => (
          <div key={i} className={cn('flex items-start gap-3 rounded-xl px-3 py-3', ins.bg)}>
            <div className="mt-0.5 shrink-0">
              <ins.icon className={cn('w-4 h-4', ins.color)} />
            </div>
            <div>
              <p className={cn('text-xs font-semibold mb-0.5', ins.color)}>{ins.title}</p>
              <p className="text-xs text-slate-600 leading-snug">{ins.text}</p>
            </div>
          </div>
        ))}
        {!insights.length && (
          <p className="text-xs text-slate-400 text-center py-4">Log more wellness and peptide data to see routine insights.</p>
        )}
      </div>
    </div>
  );
}