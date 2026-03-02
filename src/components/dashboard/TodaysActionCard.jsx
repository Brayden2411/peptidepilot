import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { CheckCircle2, Circle, Pill, AlertCircle, ChevronRight, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function TodaysActionCard({ peptideLogs = [] }) {
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayLogs = peptideLogs.filter(l => l.date?.slice(0, 10) === todayStr);

  const logged = todayLogs.filter(l => l.status === 'logged');
  const scheduled = todayLogs.filter(l => l.status === 'scheduled');
  const missed = todayLogs.filter(l => l.status === 'missed');

  const total = logged.length + scheduled.length + missed.length;
  const allDone = total > 0 && scheduled.length === 0 && missed.length === 0;

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-slate-200">Today's Doses</h2>
          <p className="text-xs text-slate-500 mt-0.5">{format(new Date(), 'EEEE, MMMM d')}</p>
        </div>
        {allDone && (
          <span className="text-xs bg-teal-500/10 text-teal-400 font-medium px-2.5 py-1 rounded-full border border-teal-500/30">
            All done ✓
          </span>
        )}
      </div>

      {total === 0 ? (
        <div className="px-5 pb-5">
          <Link to={createPageUrl('LogPeptide')} className="flex items-center justify-between p-3 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 transition-colors group">
            <div className="flex items-center gap-2.5">
              <Pill className="w-4 h-4 text-violet-400" />
              <span className="text-sm text-violet-300 font-medium">Log your first dose today</span>
            </div>
            <ChevronRight className="w-4 h-4 text-violet-400 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      ) : (
        <div className="px-5 pb-5 space-y-2">
          {/* Logged entries */}
          {logged.map((log, i) => (
            <div key={`logged-${i}`} className="flex items-center gap-3 p-3 rounded-xl bg-teal-500/10 border border-teal-500/20">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-teal-300 truncate">{log.peptide_name}</p>
                <p className="text-xs text-teal-500">{log.dosage} {log.unit}{log.time ? ` · ${log.time}` : ''}</p>
              </div>
              <span className="text-xs text-teal-400 font-medium shrink-0">Logged</span>
            </div>
          ))}

          {/* Scheduled (pending) — clickable to log */}
          {scheduled.map((log, i) => (
            <Link key={`sched-${i}`} to={createPageUrl('LogPeptide')} className="flex items-center gap-3 p-3 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 transition-colors group">
              <Circle className="w-4 h-4 text-violet-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-violet-300 truncate">{log.peptide_name}</p>
                <p className="text-xs text-violet-400">{log.dosage} {log.unit}{log.time ? ` · ${log.time}` : ''}</p>
              </div>
              <span className="text-xs text-violet-400 font-medium shrink-0 flex items-center gap-1">
                Log <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          ))}

          {/* Missed */}
          {missed.map((log, i) => (
            <div key={`missed-${i}`} className="flex items-center gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-red-300 truncate">{log.peptide_name}</p>
                <p className="text-xs text-red-500">{log.dosage} {log.unit}</p>
              </div>
              <span className="text-xs text-red-400 font-medium shrink-0">Missed</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}