import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Activity, Brain, Calendar } from "lucide-react";

const actions = [
  {
    title: "Log Peptide",
    description: "Record your dose",
    icon: Plus,
    page: "LogPeptide",
    color: "#00C2A8",
    glow: "rgba(0,194,168,0.15)",
  },
  {
    title: "Wellness Check",
    description: "Track how you feel",
    icon: Activity,
    page: "WellnessCheck",
    color: "#4DE2C1",
    glow: "rgba(77,226,193,0.12)",
  },
  {
    title: "AI Assessment",
    description: "Get personalized insights",
    icon: Brain,
    page: "Assessment",
    color: "#F5C16C",
    glow: "rgba(245,193,108,0.12)",
  },
  {
    title: "Cycle Schedule",
    description: "Manage your protocol",
    icon: Calendar,
    page: "Schedule",
    color: "#A78BFA",
    glow: "rgba(167,139,250,0.12)",
  },
];

export default function QuickActions() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {actions.map((action) => (
        <Link key={action.page} to={createPageUrl(action.page)} className="block hover-glow">
          <div
            className="rounded-2xl p-5 transition-all duration-200"
            style={{
              background: '#121722',
              border: '1px solid #1E2430',
            }}
          >
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
              style={{ background: action.glow, border: `1px solid ${action.color}30` }}
            >
              <action.icon style={{ width: 20, height: 20, color: action.color }} />
            </div>
            <h3 className="font-semibold text-white mb-0.5" style={{ fontSize: 15 }}>{action.title}</h3>
            <p style={{ color: '#A7B0C0', fontSize: 13 }}>{action.description}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}