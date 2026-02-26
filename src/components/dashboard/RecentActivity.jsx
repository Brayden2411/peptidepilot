import { format } from "date-fns";
import { Pill, Activity, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function RecentActivity({ peptideLogs, wellnessLogs }) {
  const allActivity = [
    ...(peptideLogs || []).filter(l => l.status === 'logged').slice(0, 5).map(log => ({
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
      <div className="bg-white rounded-2xl p-8 border border-slate-100 text-center">
        <Activity className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h3 className="font-medium text-slate-600 mb-2">No activity yet</h3>
        <p className="text-sm text-slate-400">Start logging your peptides and wellness to see your activity here.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="p-5 border-b border-slate-100">
        <h3 className="font-semibold text-slate-900">Recent Activity</h3>
      </div>
      <div className="divide-y divide-slate-50">
        {allActivity.map((item, idx) => (
          <div key={idx} className="p-4 hover:bg-slate-50 transition-colors">
            <div className="flex items-center gap-4">
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center",
                item.type === 'peptide' ? "bg-violet-50" : "bg-emerald-50"
              )}>
                {item.type === 'peptide' ? (
                  <Pill className="w-5 h-5 text-violet-500" />
                ) : (
                  <Activity className="w-5 h-5 text-emerald-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-900 truncate">{item.title}</p>
                <p className="text-sm text-slate-500">{item.subtitle}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">
                  {format(new Date(item.date), "MMM d")}
                </p>
                {item.time && (
                  <p className="text-xs text-slate-400">{item.time}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}