import { format } from "date-fns";
import { Pill, Activity } from "lucide-react";

export default function RecentActivity({ peptideLogs, wellnessLogs }) {
  const allActivity = [
    ...(peptideLogs || []).slice(0, 5).map(log => ({
      type: 'peptide',
      title: log.peptide_name,
      subtitle: `${log.dosage} ${log.unit}`,
      date: log.date,
      time: log.time
    })),
    ...(wellnessLogs || []).slice(0, 5).map(log => ({
      type: 'wellness',
      title: 'Wellness Check',
      subtitle: `Energy: ${log.energy_level}/10 • Mood: ${log.mood}/10`,
      date: log.date
    }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);

  if (allActivity.length === 0) {
    return (
      <div className="rounded-2xl p-8 text-center" style={{ background: '#121722', border: '1px solid #1E2430' }}>
        <Activity className="w-10 h-10 mx-auto mb-3" style={{ color: '#1E2430' }} />
        <h3 className="font-semibold text-white mb-1">No activity yet</h3>
        <p className="text-sm" style={{ color: '#A7B0C0' }}>
          Start logging your peptides and wellness to see your activity here.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: '#121722', border: '1px solid #1E2430' }}>
      <div className="px-5 py-4" style={{ borderBottom: '1px solid #1E2430' }}>
        <h3 className="font-bold text-white" style={{ fontSize: 16 }}>Recent Activity</h3>
      </div>
      <div>
        {allActivity.map((item, idx) => (
          <div key={idx} className="px-5 py-3.5 flex items-center gap-4 transition-colors hover:bg-white/5"
            style={{ borderBottom: idx < allActivity.length - 1 ? '1px solid #1E2430' : 'none' }}>
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: item.type === 'peptide' ? 'rgba(0,194,168,0.1)' : 'rgba(77,226,193,0.1)',
                border: `1px solid ${item.type === 'peptide' ? 'rgba(0,194,168,0.2)' : 'rgba(77,226,193,0.2)'}`,
              }}>
              {item.type === 'peptide'
                ? <Pill style={{ width: 16, height: 16, color: '#00C2A8' }} />
                : <Activity style={{ width: 16, height: 16, color: '#4DE2C1' }} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-white text-sm truncate">{item.title}</p>
              <p className="text-xs" style={{ color: '#A7B0C0' }}>{item.subtitle}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs font-medium" style={{ color: '#A7B0C0' }}>
                {format(new Date(item.date), "MMM d")}
              </p>
              {item.time && (
                <p className="text-xs" style={{ color: '#A7B0C0' }}>{item.time}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}