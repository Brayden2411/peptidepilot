import React from 'react';
import { differenceInDays, subDays } from 'date-fns';
import { CheckCircle2, AlertCircle } from 'lucide-react';

function avg(logs, key) {
  const vals = logs.map(l => l[key]).filter(v => v != null && v > 0);
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export default function WeeklyWellnessReflection({ wellnessLogs, peptideLogs }) {
  const now = new Date();
  const last7 = subDays(now, 7);
  const prev7Start = subDays(now, 14);

  const recent = wellnessLogs.filter(l => new Date(l.date) >= last7);
  const previous = wellnessLogs.filter(l => new Date(l.date) >= prev7Start && new Date(l.date) < last7);

  const reflections = React.useMemo(() => {
    if (recent.length === 0) return [];
    const items = [];

    const curEnergy = avg(recent, 'energy_level');
    const prevEnergy = avg(previous, 'energy_level');
    if (curEnergy != null) {
      const improved = prevEnergy != null && curEnergy - prevEnergy > 0.3;
      items.push({
        positive: curEnergy >= 6 || improved,
        text: improved ? 'Felt more energized' : curEnergy >= 6 ? 'Maintained good energy' : 'Energy was lower than usual',
      });
    }

    const curRecovery = avg(recent, 'recovery');
    const prevRecovery = avg(previous, 'recovery');
    if (curRecovery != null) {
      const improved = prevRecovery != null && curRecovery - prevRecovery > 0.3;
      items.push({
        positive: curRecovery >= 6 || improved,
        text: improved ? 'Recovered better' : curRecovery >= 6 ? 'Recovery was solid' : 'Recovery needs more support',
      });
    }

    const curStress = avg(recent, 'stress');
    if (curStress != null) {
      items.push({
        positive: curStress < 6,
        text: curStress >= 7 ? 'Struggled with stress this week' : curStress >= 5 ? 'Stress was manageable' : 'Kept stress under control',
      });
    }

    const curHydration = avg(recent, 'hydration');
    if (curHydration != null) {
      items.push({
        positive: curHydration >= 6,
        text: curHydration >= 7 ? 'Stayed well hydrated' : curHydration >= 5 ? 'Hydration was okay' : 'Hydration could be better',
      });
    }

    // Peptide consistency
    const recentDoses = peptideLogs.filter(l => l.status === 'logged' && new Date(l.date) >= last7);
    const uniqueDays = new Set(recentDoses.map(l => l.date)).size;
    if (uniqueDays > 0) {
      items.push({
        positive: uniqueDays >= 5,
        text: uniqueDays >= 5 ? `Stayed consistent with peptides (${uniqueDays}/7 days)` : `Took peptides ${uniqueDays} day${uniqueDays > 1 ? 's' : ''} — keep building the habit`,
      });
    }

    return items;
  }, [recent, previous, peptideLogs]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-xl font-semibold text-slate-200 mb-1">This Week You…</h2>
      <p className="text-sm text-slate-400 mb-6">A gentle reflection on your week</p>

      {reflections.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-4">Log your wellness each day to get your weekly reflection.</p>
      ) : (
        <div className="space-y-3">
          {reflections.map((r, i) => (
            <div key={i} className={`flex items-center gap-3 px-4 py-3 rounded-xl ${r.positive ? 'bg-emerald-500/5 border border-emerald-500/10' : 'bg-slate-800'}`}>
              {r.positive
                ? <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                : <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
              }
              <p className={`text-sm font-medium ${r.positive ? 'text-emerald-300' : 'text-slate-400'}`}>{r.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}