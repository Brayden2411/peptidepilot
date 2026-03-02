import React, { useState } from 'react';
import { Pill, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { format, parseISO, differenceInDays } from 'date-fns';

function groupByDate(logs) {
  const map = {};
  logs.forEach(log => {
    if (!map[log.date]) map[log.date] = [];
    map[log.date].push(log);
  });
  return Object.entries(map).sort((a, b) => new Date(b[0]) - new Date(a[0]));
}

function calcStreak(logs, peptideName) {
  const dates = [...new Set(
    logs.filter(l => l.peptide_name === peptideName && l.status === 'logged').map(l => l.date)
  )].sort((a, b) => new Date(b) - new Date(a));
  let streak = 0;
  const now = new Date();
  for (let i = 0; i < dates.length; i++) {
    if (differenceInDays(now, new Date(dates[i])) === i) streak++;
    else break;
  }
  return streak;
}

const STATUS_STYLE = {
  logged: 'text-teal-400 bg-teal-500/10',
  missed: 'text-red-400 bg-red-500/10',
  scheduled: 'text-slate-400 bg-slate-700',
  canceled: 'text-slate-500 bg-slate-800',
  paused: 'text-yellow-400 bg-yellow-500/10',
};

export default function PeptideHistoryLog({ peptideLogs }) {
  const [expanded, setExpanded] = useState(false);
  const grouped = groupByDate(peptideLogs);
  const visible = expanded ? grouped : grouped.slice(0, 7);

  if (peptideLogs.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-200 mb-1">Peptide History</h2>
        <p className="text-sm text-slate-500 text-center py-6">No peptide logs yet.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-slate-200 mb-1">Peptide History</h2>
      <p className="text-sm text-slate-400 mb-5">Your full peptide timeline</p>

      <div className="space-y-5">
        {visible.map(([date, logs]) => {
          const dateLabel = (() => {
            const d = differenceInDays(new Date(), new Date(date));
            if (d === 0) return 'Today';
            if (d === 1) return 'Yesterday';
            return format(parseISO(date), 'MMM d, yyyy');
          })();

          return (
            <div key={date}>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{dateLabel}</p>
              <div className="space-y-2">
                {logs.map((log, i) => {
                  const streak = calcStreak(peptideLogs, log.peptide_name);
                  const statusStyle = STATUS_STYLE[log.status] || STATUS_STYLE.scheduled;
                  return (
                    <div key={i} className="bg-slate-800 rounded-xl p-4 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-teal-500/10 flex items-center justify-center shrink-0 mt-0.5">
                          <Pill className="w-4 h-4 text-teal-400" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-teal-400">{log.peptide_name}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {log.dosage} {log.unit || 'mcg'}
                            {log.injection_site && ` · ${log.injection_site}`}
                            {log.time && <span className="ml-1 inline-flex items-center gap-1"><Clock className="w-3 h-3 inline" /> {log.time}</span>}
                          </p>
                          {log.notes && <p className="text-xs text-slate-500 mt-1 italic">"{log.notes}"</p>}
                          {streak >= 2 && log.status === 'logged' && (
                            <p className="text-xs text-emerald-300 mt-1">🔥 {streak}-day streak</p>
                          )}
                        </div>
                      </div>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize shrink-0 ${statusStyle}`}>
                        {log.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {grouped.length > 7 && (
        <button
          onClick={() => setExpanded(e => !e)}
          className="mt-4 w-full flex items-center justify-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors py-2"
        >
          {expanded ? <><ChevronUp className="w-3.5 h-3.5" /> Show less</> : <><ChevronDown className="w-3.5 h-3.5" /> Show {grouped.length - 7} more days</>}
        </button>
      )}
    </div>
  );
}