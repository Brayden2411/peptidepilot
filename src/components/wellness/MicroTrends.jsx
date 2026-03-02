import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

function TrendStatement({ text }) {
  const isUp = text.toLowerCase().includes('up') || text.toLowerCase().includes('improv') || text.toLowerCase().includes('good') || text.toLowerCase().includes('consistent');
  const isDown = text.toLowerCase().includes('down') || text.toLowerCase().includes('declin') || text.toLowerCase().includes('dipping') || text.toLowerCase().includes('high for') || text.toLowerCase().includes('high stress');

  const Icon = isDown ? TrendingDown : isUp ? TrendingUp : Minus;
  const color = isDown ? 'text-red-500' : isUp ? 'text-emerald-600' : 'text-slate-400';
  const bg    = isDown ? 'bg-red-50 border-red-100' : isUp ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100';

  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 ${bg}`}>
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${color}`} />
      <p className="text-sm text-slate-700">{text}</p>
    </div>
  );
}

export default function MicroTrends({ statements }) {
  return (
    <div className="space-y-2">
      {statements.map((s, i) => (
        <TrendStatement key={i} text={s} />
      ))}
    </div>
  );
}