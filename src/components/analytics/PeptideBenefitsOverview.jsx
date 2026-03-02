import React from 'react';
import { differenceInDays, parseISO, format, subDays } from 'date-fns';
import { Pill, CheckCircle2, AlertCircle, Clock } from 'lucide-react';

const BENEFIT_MAP = {
  'BPC-157': ['Helping with recovery', 'Supporting gut health', 'Aiding tissue repair'],
  'TB-500': ['Supporting flexibility', 'Helping with recovery', 'Reducing inflammation'],
  'Ipamorelin': ['Supporting daily energy', 'Promoting restful sleep', 'Aiding growth hormone balance'],
  'CJC-1295': ['Supporting GH optimization', 'Helping with fat metabolism', 'Promoting muscle recovery'],
  'Sermorelin': ['Promoting natural GH release', 'Supporting sleep quality', 'Aiding recovery overnight'],
  'Tesamorelin': ['Supporting body composition', 'Helping with metabolism', 'Aiding energy levels'],
  'GHK-Cu': ['Supporting skin health', 'Promoting cellular repair', 'Aiding anti-aging routines'],
  'Epithalon': ['Supporting longevity goals', 'Promoting cellular health', 'Aiding sleep cycles'],
  'DSIP': ['Helping with sleep quality', 'Supporting stress recovery', 'Aiding relaxation'],
  'Selank': ['Easing stress response', 'Supporting mental clarity', 'Promoting calm focus'],
};

const DEFAULT_BENEFITS = ['Supporting your wellness goals', 'Contributing to your protocol', 'Part of your daily routine'];

function getBenefits(name) {
  return BENEFIT_MAP[name] || DEFAULT_BENEFITS;
}

export default function PeptideBenefitsOverview({ peptideLogs, cycles }) {
  const now = new Date();
  const last7 = subDays(now, 7);

  const peptideMap = React.useMemo(() => {
    const map = {};
    peptideLogs.filter(l => l.status === 'logged').forEach(log => {
      if (!map[log.peptide_name]) map[log.peptide_name] = { name: log.peptide_name, doses: [] };
      map[log.peptide_name].doses.push(log);
    });
    return Object.values(map);
  }, [peptideLogs]);

  if (peptideMap.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-200 mb-1">Peptide Benefits Overview</h2>
        <p className="text-sm text-slate-500 mt-4 text-center py-4">Start logging peptides to see their benefits here.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Peptide Benefits Overview</h2>
      <p className="text-sm text-slate-400 mb-5">What your peptides are doing for you</p>

      <div className="space-y-4">
        {peptideMap.map(p => {
          const benefits = getBenefits(p.name);
          const last7Doses = p.doses.filter(d => new Date(d.date) >= last7);
          const daysThisWeek = new Set(last7Doses.map(d => d.date)).size;
          const sortedDoses = [...p.doses].sort((a, b) => new Date(b.date) - new Date(a.date));
          const lastDate = sortedDoses[0]?.date;
          const daysSinceLast = lastDate ? differenceInDays(now, new Date(lastDate)) : null;

          const activeCycle = cycles?.find(c => c.peptide_name === p.name && c.status === 'active');
          const cycleStatus = activeCycle ? 'on cycle' : 'off cycle';

          let statusIcon = <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />;
          let statusText = 'On cycle';
          let statusColor = 'text-teal-400';
          if (!activeCycle) {
            statusIcon = <Clock className="w-3.5 h-3.5 text-slate-500" />;
            statusText = 'Off cycle';
            statusColor = 'text-slate-500';
          }
          if (daysSinceLast != null && daysSinceLast > 3 && activeCycle) {
            statusIcon = <AlertCircle className="w-3.5 h-3.5 text-yellow-400" />;
            statusText = 'Missed doses';
            statusColor = 'text-yellow-400';
          }

          return (
            <div key={p.name} className="bg-slate-800 rounded-xl p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-teal-500/10 flex items-center justify-center">
                    <Pill className="w-4 h-4 text-teal-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-200 text-sm">{p.name}</p>
                    <div className={`flex items-center gap-1 text-xs ${statusColor}`}>
                      {statusIcon}
                      <span>{statusText}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-teal-400">{daysThisWeek}/7</p>
                  <p className="text-xs text-slate-500">days this week</p>
                </div>
              </div>

              <div className="space-y-1 mb-3">
                {benefits.slice(0, 2).map((b, i) => (
                  <p key={i} className="text-xs text-slate-400 flex items-center gap-1.5">
                    <span className="text-emerald-400">·</span> {b}
                  </p>
                ))}
              </div>

              {lastDate && (
                <p className="text-xs text-slate-500">
                  Last taken: {daysSinceLast === 0 ? 'Today' : daysSinceLast === 1 ? 'Yesterday' : `${daysSinceLast} days ago`}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}