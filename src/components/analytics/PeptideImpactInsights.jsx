import React from 'react';
import { subDays, parseISO, differenceInDays } from 'date-fns';
import { Lightbulb } from 'lucide-react';

function avg(arr) {
  if (!arr.length) return null;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

export default function PeptideImpactInsights({ peptideLogs, wellnessLogs }) {
  const insights = React.useMemo(() => {
    const results = [];
    const now = new Date();
    const logged = peptideLogs.filter(l => l.status === 'logged');

    // Get unique peptides
    const peptideNames = [...new Set(logged.map(l => l.peptide_name))];

    peptideNames.forEach(name => {
      // Find weeks where this peptide was taken 5+ times vs weeks with fewer
      const pepDoses = logged.filter(l => l.peptide_name === name);
      
      // Group wellness logs by week
      const weeksWithHighUsage = [];
      const weeksWithLowUsage = [];

      for (let w = 0; w < 8; w++) {
        const weekStart = subDays(now, (w + 1) * 7);
        const weekEnd = subDays(now, w * 7);
        const weekDoses = pepDoses.filter(l => {
          const d = new Date(l.date);
          return d >= weekStart && d <= weekEnd;
        });
        const weekWellness = wellnessLogs.filter(l => {
          const d = new Date(l.date);
          return d >= weekStart && d <= weekEnd;
        });
        if (weekWellness.length === 0) continue;
        if (weekDoses.length >= 4) weeksWithHighUsage.push(weekWellness);
        else if (weekDoses.length <= 1) weeksWithLowUsage.push(weekWellness);
      }

      if (weeksWithHighUsage.length >= 2 && weeksWithLowUsage.length >= 1) {
        const highRecovery = avg(weeksWithHighUsage.flat().map(l => l.recovery).filter(Boolean));
        const lowRecovery = avg(weeksWithLowUsage.flat().map(l => l.recovery).filter(Boolean));
        if (highRecovery && lowRecovery && highRecovery - lowRecovery > 0.5) {
          const pct = Math.round(((highRecovery - lowRecovery) / lowRecovery) * 100);
          results.push(`On weeks you took ${name} 4+ times, your recovery score averaged ${pct}% higher.`);
        }

        const highEnergy = avg(weeksWithHighUsage.flat().map(l => l.energy_level).filter(Boolean));
        const lowEnergy = avg(weeksWithLowUsage.flat().map(l => l.energy_level).filter(Boolean));
        if (highEnergy && lowEnergy && highEnergy - lowEnergy > 0.5) {
          results.push(`Your best energy days happened on weeks with consistent ${name} usage.`);
        }
      }
    });

    // Weekend miss pattern
    const weekendMissed = peptideLogs.filter(l => {
      const day = new Date(l.date).getDay();
      return l.status === 'missed' && (day === 0 || day === 6);
    }).length;
    const weekdayMissed = peptideLogs.filter(l => {
      const day = new Date(l.date).getDay();
      return l.status === 'missed' && day > 0 && day < 6;
    }).length;
    if (weekendMissed > weekdayMissed * 0.5 && weekendMissed >= 2) {
      results.push('You tend to miss peptide doses on weekends — consider setting a weekend reminder.');
    }

    // Morning vs evening dosing + metabolism
    const morningDoses = logged.filter(l => l.time && parseInt(l.time) < 10);
    if (morningDoses.length >= 5) {
      const morningDates = new Set(morningDoses.map(l => l.date));
      const morningWellness = wellnessLogs.filter(l => morningDates.has(l.date));
      const avgMetab = avg(morningWellness.map(l => l.metabolism).filter(Boolean));
      if (avgMetab && avgMetab >= 6.5) {
        results.push(`Your metabolism score improves on days when you take peptides before 10 AM (avg ${avgMetab.toFixed(1)}/10).`);
      }
    }

    // Consistency streak insight
    const allLogDates = [...new Set(logged.map(l => l.date))].sort((a, b) => new Date(b) - new Date(a));
    let maxStreak = 0, cur = 0;
    for (let i = 0; i < allLogDates.length; i++) {
      const daysDiff = i === 0 ? differenceInDays(new Date(), new Date(allLogDates[0])) : differenceInDays(new Date(allLogDates[i - 1]), new Date(allLogDates[i]));
      if (i === 0 && daysDiff <= 1) { cur = 1; }
      else if (daysDiff === 1) cur++;
      else cur = 1;
      maxStreak = Math.max(maxStreak, cur);
    }
    if (maxStreak >= 5) results.push(`Your longest peptide consistency streak is ${maxStreak} days — that's a strong habit.`);

    if (results.length === 0) {
      results.push('Keep logging your peptides and wellness check-ins — insights will appear as patterns emerge.');
    }

    return results.slice(0, 5);
  }, [peptideLogs, wellnessLogs]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Peptide Impact Insights</h2>
      <p className="text-sm text-slate-400 mb-5">Historical patterns from your data</p>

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