import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Pill } from 'lucide-react';
import { format, parseISO, subDays, differenceInDays } from 'date-fns';

const PEPTIDE_NOTES = {
  'BPC-157': 'Research peptide studied for gut and tissue support. Often used in recovery protocols.',
  'TB-500': 'Thymosin Beta-4 fragment studied for flexibility and recovery. Commonly cycled.',
  'Ipamorelin': 'Growth hormone secretagogue. Often paired with CJC-1295 in GH optimization protocols.',
  'CJC-1295': 'GHRH analogue with extended half-life. Studied for GH pulse enhancement.',
  'Sermorelin': 'GHRH analogue studied for natural GH stimulation, often used at night.',
  'Tesamorelin': 'FDA-approved GHRH analogue studied for body composition changes.',
  'GHK-Cu': 'Copper peptide studied for skin, hair, and anti-aging applications.',
  'Epithalon': 'Tetrapeptide studied for telomere support and longevity protocols.',
  'DSIP': 'Delta Sleep-Inducing Peptide studied for sleep quality and stress modulation.',
  'Selank': 'Anxiolytic peptide studied for stress response and nootropic effects.',
};

export default function PeptideUsageTable({ peptideLogs, reminders }) {
  const now = new Date();
  const thirtyDaysAgo = subDays(now, 30);

  const peptideStats = React.useMemo(() => {
    const map = {};
    peptideLogs.filter(l => l.status === 'logged').forEach(log => {
      if (!map[log.peptide_name]) {
        map[log.peptide_name] = { name: log.peptide_name, doses: [], totalDosage: 0, dates: [] };
      }
      map[log.peptide_name].doses.push(log);
      map[log.peptide_name].totalDosage += parseFloat(log.dosage) || 0;
      map[log.peptide_name].dates.push(log.date);
    });

    return Object.values(map).map(p => {
      const sortedDates = [...p.dates].sort((a, b) => new Date(b) - new Date(a));
      const recentDoses = p.doses.filter(d => new Date(d.date) >= thirtyDaysAgo);
      const unit = p.doses[0]?.unit || 'mcg';
      const weeksInRange = 30 / 7;
      const freqPerWeek = (recentDoses.length / weeksInRange).toFixed(1);
      const avgDosage = p.doses.length > 0 ? (p.totalDosage / p.doses.length).toFixed(1) : 0;
      const cycleReminder = reminders.find(r => r.peptide_name === p.name);

      return {
        name: p.name,
        totalMonthlyDosage: recentDoses.reduce((s, d) => s + (parseFloat(d.dosage) || 0), 0).toFixed(1),
        avgDosage,
        unit,
        freqPerWeek,
        lastUsed: sortedDates[0] || null,
        cycleAssociation: cycleReminder ? `${cycleReminder.time} · ${cycleReminder.days?.length ? cycleReminder.days.join(', ') : 'Daily'}` : null,
        totalDoses: p.doses.length,
        note: PEPTIDE_NOTES[p.name] || null,
      };
    }).sort((a, b) => b.totalDoses - a.totalDoses);
  }, [peptideLogs, reminders]);

  if (peptideStats.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-slate-400">
          <Pill className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p>No peptide logs yet. Start logging to see usage insights.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Pill className="w-5 h-5 text-violet-500" />
          Peptide Usage Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="text-left py-2 px-3 text-slate-500 font-medium">Peptide</th>
                <th className="text-right py-2 px-3 text-slate-500 font-medium">Monthly Total</th>
                <th className="text-right py-2 px-3 text-slate-500 font-medium">Avg/Dose</th>
                <th className="text-right py-2 px-3 text-slate-500 font-medium">Freq/Wk</th>
                <th className="text-right py-2 px-3 text-slate-500 font-medium">Last Used</th>
                <th className="text-left py-2 px-3 text-slate-500 font-medium hidden md:table-cell">Schedule</th>
              </tr>
            </thead>
            <tbody>
              {peptideStats.map((p, i) => (
                <React.Fragment key={p.name}>
                  <tr className={`border-b border-slate-800 ${i % 2 === 0 ? 'bg-transparent' : 'bg-slate-800/40'}`}>
                    <td className="py-3 px-3">
                      <span className="font-medium text-slate-200">{p.name}</span>
                      {i < 3 && <span className="ml-2 text-xs bg-teal-500/10 text-teal-400 px-1.5 py-0.5 rounded-full">Top {i + 1}</span>}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-300">{p.totalMonthlyDosage} {p.unit}</td>
                    <td className="py-3 px-3 text-right text-slate-300">{p.avgDosage} {p.unit}</td>
                    <td className="py-3 px-3 text-right text-slate-300">{p.freqPerWeek}x</td>
                    <td className="py-3 px-3 text-right text-slate-400">
                      {p.lastUsed ? format(parseISO(p.lastUsed), 'MMM d') : '—'}
                    </td>
                    <td className="py-3 px-3 hidden md:table-cell">
                      {p.cycleAssociation ? (
                        <span className="text-xs text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded-full">{p.cycleAssociation}</span>
                      ) : <span className="text-slate-600">—</span>}
                    </td>
                  </tr>
                  {p.note && (
                    <tr className={i % 2 === 0 ? 'bg-transparent' : 'bg-slate-800/40'}>
                      <td colSpan={6} className="pb-3 px-3">
                        <p className="text-xs text-slate-500 italic border-l-2 border-slate-700 pl-2">{p.note}</p>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}