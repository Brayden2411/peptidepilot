import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Moon, Zap, Heart } from 'lucide-react';
import { cn } from '@/lib/utils';

const metrics = [
{ key: 'sleep_quality', label: 'Sleep', icon: Moon, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
{ key: 'recovery',      label: 'Recovery', icon: Heart, color: 'text-teal-400', bg: 'bg-teal-500/10' },
{ key: 'energy_level',  label: 'Energy', icon: Zap, color: 'text-amber-400', bg: 'bg-amber-500/10' },
];

export default function QuickMetrics({ wellnessLogs = [] }) {
  const recent = wellnessLogs.slice(0, 7);

  const avg = (key) => {
    const vals = recent.map(l => l[key]).filter(Boolean);
    if (!vals.length) return null;
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  };

  return (
    <div className="grid grid-cols-3 gap-3">
      {metrics.map(({ key, label, icon: Icon, color, bg }) => {
        const value = avg(key);
        return (
          <Link key={key} to={createPageUrl('WellnessCheck')} className="group">
            <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-sm p-4 hover:border-slate-700 transition-all hover:-translate-y-0.5">
              <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center mb-3', bg)}>
                <Icon className={cn('w-4.5 h-4.5', color)} />
              </div>
              <p className="text-xs text-slate-400 font-medium mb-0.5">{label}</p>
              {value ? (
                <>
                  <p className="text-xl font-bold text-slate-100">{value}</p>
                  <p className="text-xs text-slate-500">/ 10 · 7d avg</p>
                </>
              ) : (
                <p className="text-sm text-slate-500 font-medium">No data</p>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}