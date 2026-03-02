import React from 'react';
import { differenceInDays, subDays, format, eachDayOfInterval } from 'date-fns';
import { Pill } from 'lucide-react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function PeptideConsistencyTracker({ peptideLogs }) {
  const now = new Date();
  const last7Start = subDays(now, 6);

  const peptideData = React.useMemo(() => {
    const loggedOnly = peptideLogs.filter(l => l.status === 'logged');
    const map = {};
    loggedOnly.forEach(log => {
      if (!map[log.peptide_name]) map[log.peptide_name] = { name: log.peptide_name, dates: new Set() };
      map[log.peptide_name].dates.add(log.date);
    });

    const weekDays = eachDayOfInterval({ start: last7Start, end: now });

    return Object.values(map).map(p => {
      const weekDots = weekDays.map(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        return { dateStr, taken: p.dates.has(dateStr), label: DAYS[(day.getDay() + 6) % 7] };
      });

      // Streak: count consecutive days from today backwards
      let streak = 0;
      const sortedDates = [...p.dates].sort((a, b) => new Date(b) - new Date(a));
      for (let i = 0; i < sortedDates.length; i++) {
        const daysDiff = differenceInDays(now, new Date(sortedDates[i]));
        if (daysDiff === i) streak++;
        else break;
      }

      const weeklyTaken = weekDots.filter(d => d.taken).length;
      const missed = weekDots.filter(d => !d.taken).length;

      return { name: p.name, weekDots, streak, weeklyTaken, missed };
    }).sort((a, b) => b.weeklyTaken - a.weeklyTaken);
  }, [peptideLogs]);

  if (peptideData.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-200 mb-1">Peptide Consistency</h2>
        <p className="text-sm text-slate-500 text-center py-4">No peptide logs yet.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Peptide Consistency</h2>
      <p className="text-sm text-slate-400 mb-5">How consistent you've been this week</p>

      <div className="space-y-4">
        {peptideData.map(p => (
          <div key={p.name} className="bg-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Pill className="w-4 h-4 text-teal-400" />
                <span className="text-sm font-semibold text-slate-200">{p.name}</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                {p.streak >= 2 && (
                  <span className="text-emerald-300 font-medium">🔥 {p.streak}-day streak</span>
                )}
                <span>{p.weeklyTaken}/7 days</span>
              </div>
            </div>

            {/* Day dots */}
            <div className="flex gap-1.5">
              {p.weekDots.map((dot, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className={`w-full h-6 rounded-md ${dot.taken ? 'bg-teal-500' : 'bg-slate-700'}`} />
                  <span className="text-[10px] text-slate-500">{dot.label[0]}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}