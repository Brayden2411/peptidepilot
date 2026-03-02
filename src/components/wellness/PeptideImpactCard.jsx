import React from 'react';
import { cn } from '@/lib/utils';
import { Pill, AlertCircle, CheckCircle2, Zap } from 'lucide-react';

const ImpactBadge = ({ level }) => {
  const styles = {
    High:     'bg-emerald-50 text-emerald-700 border-emerald-100',
    Moderate: 'bg-amber-50 text-amber-700 border-amber-100',
    Low:      'bg-slate-50 text-slate-500 border-slate-100',
  };
  return (
    <span className={cn('text-xs px-2 py-0.5 rounded-full border font-medium', styles[level] ?? styles.Low)}>
      {level}
    </span>
  );
};

export default function PeptideImpactCard({ peptideImpact }) {
  const { takenToday, missedToday, weeklyAdherence, activeCycles } = peptideImpact;
  const adherencePct = Math.round((weeklyAdherence / 7) * 100);

  return (
    <div className="bg-white rounded-2xl border border-violet-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-50 to-purple-50 px-5 py-4 border-b border-violet-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Pill className="w-4 h-4 text-violet-600" />
          <span className="text-sm font-semibold text-violet-800">Peptide Impact Layer</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-violet-600 font-medium">
          <span>{weeklyAdherence}/7</span>
          <span className="text-violet-300">·</span>
          <span>{adherencePct}% adherence</span>
        </div>
      </div>

      <div className="px-5 py-4 space-y-4">
        {/* Taken today */}
        {takenToday.length > 0 ? (
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Taken Today
            </p>
            <div className="space-y-3">
              {takenToday.map((p, i) => (
                <div key={i} className="bg-slate-50 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-slate-800">{p.name}</span>
                    <span className="text-xs text-slate-400">{p.dosage} {p.unit}</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <span>Recovery:</span>
                      <ImpactBadge level={p.impact.recovery} />
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <span>Energy:</span>
                      <ImpactBadge level={p.impact.energy} />
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <span>Metabolism:</span>
                      <ImpactBadge level={p.impact.metabolism} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-400 flex items-center gap-2">
            <Pill className="w-4 h-4" /> No peptide doses logged today
          </p>
        )}

        {/* Missed doses */}
        {missedToday.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-red-500 mb-2 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> Missed Today
            </p>
            <div className="flex flex-wrap gap-2">
              {missedToday.map((p, i) => (
                <span key={i} className="text-xs bg-red-50 text-red-600 border border-red-100 px-2 py-1 rounded-lg">
                  {p.peptide_name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Active cycles */}
        {activeCycles.length > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-400 mb-1.5">Active Cycles</p>
            <div className="flex flex-wrap gap-2">
              {activeCycles.map((c, i) => (
                <span key={i} className="text-xs bg-violet-50 text-violet-700 border border-violet-100 px-2 py-1 rounded-lg font-medium">
                  {c.cycle_name || c.peptide_name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Expected benefits */}
        {takenToday.length > 0 && (
          <div className="pt-2 border-t border-slate-100 flex items-start gap-2">
            <Zap className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            <p className="text-xs text-slate-500 leading-relaxed">
              <span className="font-semibold text-slate-700">Expected benefits today: </span>
              Based on your current peptides, enhanced recovery and tissue repair are likely over the next 4–8 hours. Maintain hydration for best results.
            </p>
          </div>
        )}

        {/* Cycle adherence bar */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-slate-400">Cycle adherence this week</p>
            <p className="text-xs font-bold text-violet-600">{adherencePct}%</p>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all', adherencePct >= 70 ? 'bg-emerald-500' : adherencePct >= 40 ? 'bg-amber-400' : 'bg-red-400')}
              style={{ width: `${adherencePct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}