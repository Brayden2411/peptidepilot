import React from 'react';
import { Lightbulb } from 'lucide-react';
import { differenceInDays } from 'date-fns';

function avg(arr, key) {
  const vals = arr.map(l => l[key]).filter(v => v != null && v > 0);
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export default function MonthInsights({ peptideLogs, wellnessLogs }) {
  const insights = React.useMemo(() => {
    const results = [];
    const logged = peptideLogs.filter(l => l.status === 'logged');
    const peptideNames = [...new Set(logged.map(l => l.peptide_name))];

    // Per-peptide recovery/energy correlation
    peptideNames.forEach(name => {
      const pepDates = new Set(logged.filter(l => l.peptide_name === name).map(l => l.date));
      const pepDays = wellnessLogs.filter(l => pepDates.has(l.date));
      const noPepDays = wellnessLogs.filter(l => !pepDates.has(l.date));

      const pepRecovery = avg(pepDays, 'recovery');
      const noPepRecovery = avg(noPepDays, 'recovery');
      if (pepRecovery && noPepRecovery && pepRecovery - noPepRecovery > 0.5) {
        const pct = Math.round(((pepRecovery - noPepRecovery) / noPepRecovery) * 100);
        results.push(`Recovery improved on days you took ${name} (avg +${pct}% vs days without).`);
      }

      const pepEnergy = avg(pepDays, 'energy_level');
      const noPepEnergy = avg(noPepDays, 'energy_level');
      if (pepEnergy && noPepEnergy && pepEnergy - noPepEnergy > 0.5) {
        results.push(`Energy was higher on days you used ${name}.`);
      }
    });

    // Morning dosing + metabolism
    const morningDoses = logged.filter(l => l.time && parseInt(l.time) < 10);
    if (morningDoses.length >= 3) {
      const morningDates = new Set(morningDoses.map(l => l.date));
      const morningWellness = wellnessLogs.filter(l => morningDates.has(l.date));
      const metab = avg(morningWellness, 'metabolism');
      if (metab && metab >= 6.5) {
        results.push(`Your metabolism score averaged ${metab.toFixed(1)}/10 on days with early-morning doses.`);
      }
    }

    // Weekend miss pattern
    const weekendMissed = peptideLogs.filter(l => { const d = new Date(l.date).getDay(); return l.status === 'missed' && (d === 0 || d === 6); }).length;
    const weekdayMissed = peptideLogs.filter(l => { const d = new Date(l.date).getDay(); return l.status === 'missed' && d > 0 && d < 6; }).length;
    if (weekendMissed >= 2 && weekendMissed > weekdayMissed * 0.4) {
      results.push('You tended to miss doses on weekends this month — try setting a weekend reminder.');
    }

    // Streak insight
    const allDates = [...new Set(logged.map(l => l.date))].sort((a, b) => new Date(b) - new Date(a));
    let maxStreak = 0, cur = 0;
    for (let i = 0; i < allDates.length; i++) {
      const gap = i === 0 ? 0 : differenceInDays(new Date(allDates[i - 1]), new Date(allDates[i]));
      if (gap === 1 || i === 0) cur++;
      else cur = 1;
      maxStreak = Math.max(maxStreak, cur);
    }
    if (maxStreak >= 5) results.push(`Your longest consistency streak this month was ${maxStreak} days.`);

    if (results.length === 0) {
      results.push('Keep logging peptides and wellness check-ins — patterns will appear as your data grows.');
    }

    return results.slice(0, 5);
  }, [peptideLogs, wellnessLogs]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Monthly Insights</h2>
      <p className="text-sm text-slate-400 mb-5">Historical patterns from this month</p>

      <div className="space-y-3">
        {insights.map((insight, i) => (
          <div key={i} className="bg-slate-800 rounded-xl px-4 py-3 flex items-start gap-3">
            <Lightbulb className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-200 leading-relaxed">{insight}</p>
          </div>
        ))}
      </div>
    </div>
  );
}