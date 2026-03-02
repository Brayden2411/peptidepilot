import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Activity, Target, Brain, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

const actions = [
  {
    title: "Log Peptide",
    description: "Record your dose",
    icon: Plus,
    page: "LogPeptide",
    gradient: "from-violet-500 to-purple-600"
  },
  {
    title: "Wellness Check",
    description: "Track how you feel",
    icon: Activity,
    page: "WellnessCheck",
    gradient: "from-emerald-500 to-teal-600"
  },
  {
    title: "AI Assessment",
    description: "Get personalized insights",
    icon: Brain,
    page: "Assessment",
    gradient: "from-amber-500 to-orange-600"
  },
  {
    title: "Cycle Schedule",
    description: "Add to Cycle Schedule",
    icon: Calendar,
    page: "Schedule",
    gradient: "from-rose-500 to-pink-600"
  }
];

export default function QuickActions() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {actions.map((action) => (
        <Link
          key={action.page}
          to={createPageUrl(action.page)}
          className="group"
        >
          <div className="bg-slate-900 rounded-2xl p-5 border border-slate-800 hover:border-slate-700 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
            <div className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-gradient-to-br",
              action.gradient
            )}>
              <action.icon className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-semibold text-slate-200 mb-1">{action.title}</h3>
            <p className="text-sm text-slate-400">{action.description}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}