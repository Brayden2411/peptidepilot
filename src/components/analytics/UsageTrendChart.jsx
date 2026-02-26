import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, subDays, eachWeekOfInterval, startOfWeek, endOfWeek, parseISO, eachMonthOfInterval, startOfMonth, endOfMonth } from 'date-fns';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white rounded-xl shadow border border-slate-100 p-3 text-sm">
        <p className="font-medium text-slate-700 mb-1">{label}</p>
        {payload.map((e, i) => (
          <div key={i} className="flex items-center gap-2 text-slate-600">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: e.color }} />
            <span>{e.name}: <span className="font-medium">{e.value}</span></span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function UsageTrendChart({ peptideLogs, view = 'weekly' }) {
  const data = React.useMemo(() => {
    if (view === 'weekly') {
      const weeks = eachWeekOfInterval({ start: subDays(new Date(), 56), end: new Date() }, { weekStartsOn: 1 });
      return weeks.map(weekStart => {
        const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
        const count = peptideLogs.filter(l => {
          const d = new Date(l.date);
          return d >= weekStart && d <= weekEnd && l.status === 'logged';
        }).length;
        return { label: format(weekStart, 'MMM d'), doses: count };
      });
    } else {
      const months = eachMonthOfInterval({ start: subDays(new Date(), 180), end: new Date() });
      return months.map(monthStart => {
        const monthEnd = endOfMonth(monthStart);
        const count = peptideLogs.filter(l => {
          const d = new Date(l.date);
          return d >= monthStart && d <= monthEnd && l.status === 'logged';
        }).length;
        return { label: format(monthStart, 'MMM yyyy'), doses: count };
      });
    }
  }, [peptideLogs, view]);

  return (
    <div className="h-56">
      {data.some(d => d.doses > 0) ? (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="doseGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="doses" name="Doses" stroke="#8b5cf6" fill="url(#doseGrad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-full flex items-center justify-center text-slate-400 text-sm">
          No dose data in this range
        </div>
      )}
    </div>
  );
}