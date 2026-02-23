import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, parseISO } from 'date-fns';

const LINES = [
  { key: 'Sleep',    color: '#818CF8' },
  { key: 'Energy',   color: '#F5C16C' },
  { key: 'Mood',     color: '#FB7185' },
  { key: 'Recovery', color: '#4DE2C1' },
  { key: 'Focus',    color: '#A78BFA' },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl p-3 shadow-xl text-xs"
      style={{ background: '#1A2030', border: '1px solid #1E2430' }}>
      <p className="font-semibold text-white mb-2">{label}</p>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center gap-2 mb-0.5">
          <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
          <span style={{ color: '#A7B0C0' }}>{entry.name}:</span>
          <span className="font-semibold text-white">{entry.value}/10</span>
        </div>
      ))}
    </div>
  );
};

export default function WellnessTrend({ data }) {
  const chartData = (data || [])
    .slice(0, 14)
    .reverse()
    .map(log => ({
      date:     format(parseISO(log.date), 'MMM d'),
      Sleep:    log.sleep_quality || 0,
      Energy:   log.energy_level  || 0,
      Mood:     log.mood          || 0,
      Recovery: log.recovery      || 0,
      Focus:    log.focus         || 0,
    }));

  if (chartData.length < 2) {
    return (
      <div className="rounded-2xl p-8 text-center flex items-center justify-center h-72"
        style={{ background: '#121722', border: '1px solid #1E2430' }}>
        <div>
          <p className="text-white font-semibold mb-1">Not enough data yet</p>
          <p className="text-sm" style={{ color: '#A7B0C0' }}>Log at least 2 wellness checks to see trends</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl p-6" style={{ background: '#121722', border: '1px solid #1E2430' }}>
      <h3 className="font-bold text-white mb-6" style={{ fontSize: 16 }}>Wellness Trends</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E2430" />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#A7B0C0', fontSize: 11 }}
            />
            <YAxis
              domain={[0, 10]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#A7B0C0', fontSize: 11 }}
            />
            <Tooltip content={<CustomTooltip />} />
            {LINES.map(l => (
              <Line key={l.key} type="monotone" dataKey={l.key}
                stroke={l.color} strokeWidth={2} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
        {LINES.map(l => (
          <div key={l.key} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: l.color }} />
            <span className="text-xs" style={{ color: '#A7B0C0' }}>{l.key}</span>
          </div>
        ))}
      </div>
    </div>
  );
}