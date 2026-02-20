import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';

const fieldMap = {
  sleep: 'sleep_quality',
  recovery: 'recovery',
  mood: 'mood',
  energy: 'energy_level',
  performance: 'focus',
};

const colorMap = {
  sleep: '#6366f1',
  recovery: '#10b981',
  mood: '#f43f5e',
  energy: '#f59e0b',
  performance: '#8b5cf6',
};

export default function CategoryTrendLine({ category, wellnessLogs }) {
  const field = fieldMap[category];
  const color = colorMap[category];

  const data = wellnessLogs
    .slice(0, 14)
    .reverse()
    .map((l, i) => ({ i, v: l[field] ?? null }))
    .filter(d => d.v != null);

  if (data.length < 2) {
    return <div className="h-10 flex items-center text-xs text-slate-300">Not enough data</div>;
  }

  return (
    <div className="h-10">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Tooltip
            content={({ active, payload }) =>
              active && payload?.length
                ? <div className="bg-white text-xs px-2 py-1 rounded shadow border border-slate-100">{payload[0].value}/10</div>
                : null
            }
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}