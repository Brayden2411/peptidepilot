import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Activity, Brain, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

const actions = [
  {
    title: "Log Peptide",
    description: "Record your dose",
    icon: Plus,
    page: "LogPeptide",
    pro: false,
    iconBg: "bg-violet-500/10 border border-violet-500/20",
    iconColor: "text-violet-400",
  },
  {
    title: "Wellness Check",
    description: "Track how you feel",
    icon: Activity,
    page: "WellnessCheck",
    pro: false,
    iconBg: "bg-emerald-500/10 border border-emerald-500/20",
    iconColor: "text-emerald-400",
  },
  {
    title: "AI Assessment",
    description: "Get personalized insights",
    icon: Brain,
    page: "Assessment",
    pro: true,
    iconBg: "bg-teal-500/10 border border-teal-500/20",
    iconColor: "text-teal-400",
  },
  {
    title: "Cycle Schedule",
    description: "Manage peptide cycles",
    icon: Calendar,
    page: "Schedule",
    pro: true,
    iconBg: "bg-teal-500/10 border border-teal-500/20",
    iconColor: "text-teal-400",
  }
];

export default function QuickActions() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {actions.map((action) => (
        <Link key={action.page} to={createPageUrl(action.page)} className="group">
          <div className={cn(
            "bg-slate-900 rounded-2xl p-5 border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
            action.pro ? "border-teal-700/40 hover:border-teal-500/60" : "border-slate-800 hover:border-slate-700"
          )}>
            <div className="flex items-start justify-between mb-4">
              <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", action.iconBg)}>
                <action.icon className={cn("w-6 h-6", action.iconColor)} />
              </div>
              {action.pro && (
                <span className="bg-teal-500 text-slate-950 px-2 py-1 rounded-md text-xs font-semibold">PRO</span>
              )}
            </div>
            <h3 className={cn("font-semibold mb-1", action.pro ? "text-teal-300" : "text-slate-200")}>{action.title}</h3>
            <p className="text-sm text-slate-400">{action.description}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}