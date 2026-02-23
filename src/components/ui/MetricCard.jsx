import { cn } from "@/lib/utils";

export default function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendUp,
  className,
  accentColor = '#00C2A8',
}) {
  return (
    <div
      className={cn("rounded-2xl p-5 hover-glow transition-all duration-200 fade-in-up", className)}
      style={{ background: '#121722', border: '1px solid #1E2430' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide" style={{ color: '#A7B0C0' }}>{title}</p>
          <p className="font-bold text-white" style={{ fontSize: 26, lineHeight: 1.1 }}>{value}</p>
          {subtitle && <p className="text-xs" style={{ color: '#A7B0C0' }}>{subtitle}</p>}
          {trend && (
            <div
              className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
              style={{
                background: trendUp ? 'rgba(77,226,193,0.12)' : 'rgba(255,107,107,0.12)',
                color: trendUp ? '#4DE2C1' : '#FF6B6B',
              }}
            >
              {trendUp ? '↑' : '↓'} {trend}
            </div>
          )}
        </div>
        {Icon && (
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: `${accentColor}15`, border: `1px solid ${accentColor}25` }}
          >
            <Icon style={{ width: 18, height: 18, color: accentColor }} />
          </div>
        )}
      </div>
    </div>
  );
}