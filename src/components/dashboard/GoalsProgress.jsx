import { Target, TrendingUp } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const goalLabels = {
  sleep: "Better Sleep",
  recovery: "Faster Recovery",
  energy: "More Energy",
  mood: "Better Mood",
  focus: "Sharper Focus",
  performance: "Peak Performance",
  body_composition: "Body Composition"
};

const goalColors = {
  sleep: "bg-indigo-500",
  recovery: "bg-emerald-500",
  energy: "bg-amber-500",
  mood: "bg-rose-500",
  focus: "bg-violet-500",
  performance: "bg-cyan-500",
  body_composition: "bg-orange-500"
};

export default function GoalsProgress({ goals }) {
  const activeGoals = (goals || []).filter(g => g.status === 'active');

  if (activeGoals.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-100 text-center">
        <Target className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h3 className="font-medium text-slate-600 mb-2">No active goals</h3>
        <p className="text-sm text-slate-400">Set your wellness goals to track your progress.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">Your Goals</h3>
        <TrendingUp className="w-5 h-5 text-slate-400" />
      </div>
      <div className="p-5 space-y-5">
        {activeGoals.map((goal) => {
          const progress = goal.target_value > 0 
            ? Math.min(100, (goal.current_value / goal.target_value) * 100) 
            : 0;
          
          return (
            <div key={goal.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">
                  {goalLabels[goal.goal_type] || goal.goal_type}
                </span>
                <span className="text-sm text-slate-500">
                  {goal.current_value || 0}/{goal.target_value}
                </span>
              </div>
              <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className={cn("h-full rounded-full transition-all duration-500", goalColors[goal.goal_type] || "bg-slate-500")}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}