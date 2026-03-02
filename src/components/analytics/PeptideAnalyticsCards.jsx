import React from 'react';
import { subDays, format, parseISO } from 'date-fns';
import { Pill, Clock, TrendingUp, AlertCircle } from 'lucide-react';

function StatCard({ label, value, sub, accent = false }) {
  return (
    <div className="bg-slate-800 rounded-xl p-4">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className={`text-lg font-bold ${accent ? 'text-teal-400' : 'text-slate-200'}`}>{value ?? '—'}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function PeptideAnalyticsCards({ peptideLogs }) {
  const now = new Date();
  const thirtyDaysAgo = subDays(now, 30);
  const logged = peptideLogs.filter(l => l.status === 'logged');

  const stats = React.useMemo(() => {
    const monthly = logged.filter(l => new Date(l.date) >= thirtyDaysAgo);

    // Usage counts
    const countMap = {};
    monthly.forEach(l => { countMap[l.peptide_name] = (countMap[l.peptide_name] || 0) + 1; });
    const sorted = Object.entries(countMap).sort((a, b) => b[1] - a[1]);
    const topPeptide = sorted[0];

    // Most consistent (most unique days)
    const dayMap = {};
    monthly.forEach(l => {
      if (!dayMap[l.peptide_name]) dayMap[l.peptide_name] = new Set();
      dayMap[l.peptide_name].add(l.date);
    });
    const mostConsistent = Object.entries(dayMap).sort((a, b) => b[1].size - a[1].size)[0];

    // Most missed
    const missedMap = {};
    peptideLogs.filter(l => l.status === 'missed' && new Date(l.date) >= thirtyDaysAgo)
      .forEach(l => { missedMap[l.peptide_name] = (missedMap[l.peptide_name] || 0) + 1; });
    const mostMissed = Object.entries(missedMap).sort((a, b) => b[1] - a[1])[0];

    // Avg dosage per top peptide
    const dosageMap = {};
    monthly.forEach(l => {
      if (!dosageMap[l.peptide_name]) dosageMap[l.peptide_name] = [];
      dosageMap[l.peptide_name].push(parseFloat(l.dosage) || 0);
    });

    // Time-of-day breakdown
    const timeSlots = { morning: 0, afternoon: 0, evening: 0 };
    monthly.forEach(l => {
      if (!l.time) return;
      const h = parseInt(l.time.split(':')[0]);
      if (h < 12) timeSlots.morning++;
      else if (h < 17) timeSlots.afternoon++;
      else timeSlots.evening++;
    });
    const peakTime = Object.entries(timeSlots).sort((a, b) => b[1] - a[1])[0];

    // Avg doses/week
    const avgPerWeek = monthly.length > 0 ? (monthly.length / 4.3).toFixed(1) : null;

    // Cycle adherence
    const scheduled = peptideLogs.filter(l => ['logged', 'missed'].includes(l.status) && new Date(l.date) >= thirtyDaysAgo);
    const adherence = scheduled.length > 0
      ? Math.round((monthly.length / scheduled.length) * 100)
      : null;

    return { topPeptide, mostConsistent, mostMissed, peakTime, avgPerWeek, adherence, dosageMap };
  }, [peptideLogs]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Peptide Analytics</h2>
      <p className="text-sm text-slate-400 mb-5">Long-term patterns from the last 30 days</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        <StatCard
          label="Top Peptide This Month"
          value={stats.topPeptide?.[0]}
          sub={stats.topPeptide ? `${stats.topPeptide[1]} doses` : null}
          accent
        />
        <StatCard
          label="Most Consistent"
          value={stats.mostConsistent?.[0]}
          sub={stats.mostConsistent ? `${stats.mostConsistent[1].size} unique days` : null}
          accent
        />
        <StatCard
          label="Most Missed"
          value={stats.mostMissed?.[0] ?? 'None'}
          sub={stats.mostMissed ? `${stats.mostMissed[1]} missed doses` : 'Great job!'}
        />
        <StatCard
          label="Avg Doses / Week"
          value={stats.avgPerWeek ? `${stats.avgPerWeek}x` : null}
          sub="over last 30 days"
        />
        <StatCard
          label="Peak Dosing Time"
          value={stats.peakTime ? stats.peakTime[0].charAt(0).toUpperCase() + stats.peakTime[0].slice(1) : null}
          sub={stats.peakTime ? `${stats.peakTime[1]} doses` : null}
        />
        <StatCard
          label="Cycle Adherence"
          value={stats.adherence != null ? `${stats.adherence}%` : null}
          sub="logged vs scheduled"
          accent={stats.adherence >= 70}
        />
      </div>

      {/* Avg dosage table */}
      {Object.keys(stats.dosageMap).length > 0 && (
        <div>
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-2">Avg Dosage Per Peptide</p>
          <div className="space-y-2">
            {Object.entries(stats.dosageMap).map(([name, doses]) => {
              const avg = (doses.reduce((a, b) => a + b, 0) / doses.length).toFixed(1);
              const unit = peptideLogs.find(l => l.peptide_name === name)?.unit || 'mcg';
              return (
                <div key={name} className="flex items-center justify-between bg-slate-800 rounded-lg px-3 py-2">
                  <span className="text-sm text-teal-400">{name}</span>
                  <span className="text-sm text-slate-200 font-medium">{avg} {unit}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}