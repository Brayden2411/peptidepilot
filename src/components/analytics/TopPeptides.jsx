import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Award } from 'lucide-react';
import { subDays, parseISO } from 'date-fns';

const MEDAL_COLORS = ['text-amber-500', 'text-slate-400', 'text-orange-600'];
const MEDALS = ['🥇', '🥈', '🥉'];

export default function TopPeptides({ peptideLogs }) {
  const thirtyDaysAgo = subDays(new Date(), 30);

  const top = React.useMemo(() => {
    const map = {};
    peptideLogs
      .filter(l => new Date(l.date) >= thirtyDaysAgo && l.status === 'logged')
      .forEach(log => {
        if (!map[log.peptide_name]) map[log.peptide_name] = { name: log.peptide_name, count: 0, totalDosage: 0, unit: log.unit || 'mcg' };
        map[log.peptide_name].count++;
        map[log.peptide_name].totalDosage += parseFloat(log.dosage) || 0;
      });
    return Object.values(map).sort((a, b) => b.count - a.count).slice(0, 3);
  }, [peptideLogs]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500" />
          Top 3 Peptides (30 days)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {top.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-4">No peptide logs yet</p>
        )}
        {top.map((p, i) => (
          <div key={p.name} className="flex items-center gap-3">
            <span className="text-2xl">{MEDALS[i]}</span>
            <div className="flex-1">
              <p className="font-medium text-slate-900 text-sm">{p.name}</p>
              <p className="text-xs text-slate-400">{p.totalDosage.toFixed(1)} {p.unit} total · {p.count} doses</p>
            </div>
            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-400 rounded-full"
                style={{ width: `${Math.min(100, (p.count / (top[0]?.count || 1)) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}