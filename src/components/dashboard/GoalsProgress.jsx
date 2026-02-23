import { Target, TrendingUp } from "lucide-react";

const goalLabels = {
  sleep:            'Better Sleep',
  recovery:         'Faster Recovery',
  energy:           'More Energy',
  mood:             'Better Mood',
  focus:            'Sharper Focus',
  performance:      'Peak Performance',
  body_composition: 'Body Composition',
};

const goalColors = {
  sleep:            '#818CF8',
  recovery:         '#4DE2C1',
  energy:           '#F5C16C',
  mood:             '#FB7185',
  focus:            '#A78BFA',
  performance:      '#00C2A8',
  body_composition: '#F97316',
};

export default function GoalsProgress({ goals }) {
  const activeGoals = (goals || []).filter(g => g.status === 'active');

  if (activeGoals.length === 0) {
    return (
      <div className="rounded-2xl p-8 text-center h-full flex flex-col items-center justify-center"
        style={{ background: '#121722', border: '1px solid #1E2430' }}>
        <Target className="w-10 h-10 mx-auto mb-3" style={{ color: '#1E2430' }} />
        <h3 className="font-semibold text-white mb-1">No active goals</h3>
        <p className="text-sm" style={{ color: '#A7B0C0' }}>Set your wellness goals to track your progress.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden h-full" style={{ background: '#121722', border: '1px solid #1E2430' }}>
      <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid #1E2430' }}>
        <h3 className="font-bold text-white" style={{ fontSize: 16 }}>Your Goals</h3>
        <TrendingUp className="w-4 h-4" style={{ color: '#A7B0C0' }} />
      </div>
      <div className="p-5 space-y-4">
        {activeGoals.map((goal) => {
          const progress = goal.target_value > 0
            ? Math.min(100, (goal.current_value / goal.target_value) * 100)
            : 0;
          const color = goalColors[goal.goal_type] || '#00C2A8';
          return (
            <div key={goal.id} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-white">
                  {goalLabels[goal.goal_type] || goal.goal_type}
                </span>
                <span className="text-xs" style={{ color: '#A7B0C0' }}>
                  {goal.current_value || 0}/{goal.target_value}
                </span>
              </div>
              <div className="h-1.5 rounded-full" style={{ background: '#1E2430' }}>
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${progress}%`, background: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}