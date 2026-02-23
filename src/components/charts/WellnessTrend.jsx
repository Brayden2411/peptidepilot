import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, parseISO } from 'date-fns';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-slate-100 p-4">
        <p className="text-sm font-medium text-slate-900 mb-2">{label}</p>
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center gap-2 text-sm">
            <div 
              className="w-2 h-2 rounded-full" 
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-slate-600">{entry.name}:</span>
            <span className="font-medium">{entry.value}/10</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function WellnessTrend({ data }) {
  const chartData = (data || [])
    .slice(0, 14)
    .reverse()
    .map(log => ({
      date: format(parseISO(log.date), 'MMM d'),
      Sleep: log.sleep_quality || 0,
      Energy: log.energy_level || 0,
      Mood: log.mood || 0,
      Recovery: log.recovery || 0,
      Focus: log.focus || 0
    }));

  if (chartData.length < 2) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-100 text-center h-80 flex items-center justify-center">
        <div>
          <p className="text-slate-500 mb-2">Not enough data yet</p>
          <p className="text-sm text-slate-400">Log at least 2 wellness checks to see trends</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6">
      <h3 className="font-semibold text-slate-900 mb-6">Wellness Trends</h3>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis 
              dataKey="date" 
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94a3b8', fontSize: 12 }}
            />
            <YAxis 
              domain={[0, 10]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94a3b8', fontSize: 12 }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="Sleep" stroke="#6366f1" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Energy" stroke="#f59e0b" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Mood" stroke="#ec4899" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Recovery" stroke="#10b981" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Focus" stroke="#8b5cf6" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
        {[
          { label: 'Sleep', color: '#6366f1' },
          { label: 'Energy', color: '#f59e0b' },
          { label: 'Mood', color: '#ec4899' },
          { label: 'Recovery', color: '#10b981' },
          { label: 'Focus', color: '#8b5cf6' }
        ].map(item => (
          <div key={item.label} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="text-sm text-slate-600">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}