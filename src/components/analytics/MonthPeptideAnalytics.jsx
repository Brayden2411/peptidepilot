import React from 'react';

function avg(arr) {
  if (!arr.length) return null;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="bg-slate-800 rounded-xl p-4">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className={`text-base font-bold ${accent ? 'text-teal-400' : 'text-slate-200'}`}>{value ?? '—'}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function MonthPeptideAnalytics({ peptideLogs }) {
  const logged = peptideLogs.filter(l => l.status === 'logged');

  const stats = React.useMemo(() => {
    const countMap = {};
    logged.forEach(l => { countMap[l.peptide_name] = (countMap[l.peptide_name] || 0) + 1; });
    const sorted = Object.entries(countMap).sort((a, b) => b[1] - a[1]);
    const topPeptide = sorted[0];

    const dayMap = {};
    logged.forEach(l => {
      if (!dayMap[l.peptide_name]) dayMap[l.peptide_name] = new Set();
      dayMap[l.peptide_name].add(l.date);
    });
    const mostConsistent = Object.entries(dayMap).sort((a, b) => b[1].size - a[1].size)[0];

    const missedMap = {};
    peptideLogs.filter(l => l.status === 'missed').forEach(l => { missedMap[l.peptide_name] = (missedMap[l.peptide_name] || 0) + 1; });
    const mostMissed = Object.entries(missedMap).sort((a, b) => b[1] - a[1])[0];

    const dosageMap = {};
    logged.forEach(l => {
      if (!dosageMap[l.peptide_name]) dosageMap[l.peptide_name] = [];
      dosageMap[l.peptide_name].push(parseFloat(l.dosage) || 0);
    });

    const timeSlots = { morning: 0, afternoon: 0, evening: 0 };
    logged.forEach(l => {
      if (!l.time) return;
      const h = parseInt(l.time.split(':')[0]);
      if (h < 12) timeSlots.morning++;
      else if (h < 17) timeSlots.afternoon++;
      else timeSlots.evening++;
    });
    const peakTime = Object.entries(timeSlots).sort((a, b) => b[1] - a[1])[0];

    const scheduled = peptideLogs.filter(l => ['logged', 'missed'].includes(l.status));
    const adherence = scheduled.length > 0 ? Math.round((logged.length / scheduled.length) * 100) : null;

    return { topPeptide, mostConsistent, mostMissed, peakTime, adherence, dosageMap };
  }, [peptideLogs]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Monthly Peptide Analytics</h2>
      <p className="text-sm text-slate-400 mb-5">Patterns for this month</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        <StatCard label="Top Peptide" value={stats.topPeptide?.[0]} sub={stats.topPeptide ? `${stats.topPeptide[1]} doses` : null} accent />
        <StatCard label="Most Consistent" value={stats.mostConsistent?.[0]} sub={stats.mostConsistent ? `${stats.mostConsistent[1].size} days` : null} accent />
        <StatCard label="Most Missed" value={stats.mostMissed?.[0] ?? 'None'} sub={stats.mostMissed ? `${stats.mostMissed[1]} missed` : 'Great job!'} />
        <StatCard label="Peak Dosing Time" value={stats.peakTime ? stats.peakTime[0].charAt(0).toUpperCase() + stats.peakTime[0].slice(1) : null} sub={stats.peakTime ? `${stats.peakTime[1]} doses` : null} />
        <StatCard label="Cycle Adherence" value={stats.adherence != null ? `${stats.adherence}%` : null} sub="logged vs scheduled" accent={stats.adherence >= 70} />
        <StatCard label="Total Logged" value={logged.length} sub="doses this month" />
      </div>

      {Object.keys(stats.dosageMap).length > 0 && (
        <>
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-2">Avg Dosage Per Peptide</p>
          <div className="space-y-2">
            {Object.entries(stats.dosageMap).map(([name, doses]) => {
              const a = (doses.reduce((x, y) => x + y, 0) / doses.length).toFixed(1);
              const unit = peptideLogs.find(l => l.peptide_name === name)?.unit || 'mcg';
              return (
                <div key={name} className="flex items-center justify-between bg-slate-800 rounded-lg px-3 py-2">
                  <span className="text-sm text-teal-400">{name}</span>
                  <span className="text-sm text-slate-200 font-medium">{a} {unit}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}