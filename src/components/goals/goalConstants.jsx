export const GOAL_CATEGORIES = [
  { id: 'recovery', label: 'Faster Recovery', icon: '💪', category: 'Recovery' },
  { id: 'performance', label: 'Peak Performance', icon: '🏃', category: 'Performance' },
  { id: 'sleep', label: 'Better Sleep', icon: '🌙', category: 'Sleep' },
  { id: 'mood', label: 'Better Mood', icon: '😊', category: 'Mood' },
  { id: 'energy', label: 'More Energy', icon: '⚡', category: 'Performance' },
  { id: 'focus', label: 'Sharper Focus', icon: '🎯', category: 'Performance' },
  { id: 'body_composition', label: 'Body Composition', icon: '📊', category: 'Weight' },
  { id: 'weight', label: 'Weight Goal', icon: '⚖️', category: 'Weight' },
  { id: 'consistency', label: 'Dosing Consistency', icon: '📅', category: 'Consistency' },
  { id: 'cycle_completion', label: 'Complete a Cycle', icon: '🔄', category: 'Cycle Completion' },
  { id: 'education', label: 'Learn About Peptides', icon: '📚', category: 'Education' }
];

export const GOAL_TEMPLATES = [
  {
    title: '30-Day BPC-157 Recovery Cycle',
    goal_type: 'recovery',
    category: 'Recovery',
    target_value: 30,
    unit_label: 'doses',
    priority: 'high',
    linked_peptide: 'BPC-157',
    notes: 'Auto-tracks daily BPC-157 injections toward a 30-day recovery protocol',
    milestones: [
      { label: 'First week', value: 7, completed: false },
      { label: 'Halfway', value: 15, completed: false },
      { label: 'Complete', value: 30, completed: false }
    ]
  },
  {
    title: '30-Night Sleep Improvement',
    goal_type: 'sleep',
    category: 'Sleep',
    target_value: 30,
    unit_label: 'days',
    priority: 'high',
    notes: 'Log sleep quality for 30 consecutive nights',
    milestones: [
      { label: '1 week', value: 7, completed: false },
      { label: '2 weeks', value: 14, completed: false },
      { label: '1 month', value: 30, completed: false }
    ]
  },
  {
    title: 'Consistent Dosing — 21 Days',
    goal_type: 'consistency',
    category: 'Consistency',
    target_value: 21,
    unit_label: 'days',
    priority: 'medium',
    notes: 'Stay consistent with daily logging for 21 days straight',
    milestones: [
      { label: '7 days', value: 7, completed: false },
      { label: '14 days', value: 14, completed: false },
      { label: '21 days', value: 21, completed: false }
    ]
  },
  {
    title: 'Complete Ipamorelin Cycle',
    goal_type: 'cycle_completion',
    category: 'Cycle Completion',
    target_value: 90,
    unit_label: 'doses',
    priority: 'high',
    linked_peptide: 'Ipamorelin',
    notes: 'Auto-tracks Ipamorelin injections toward a 90-dose growth hormone cycle',
    milestones: [
      { label: 'Month 1', value: 30, completed: false },
      { label: 'Month 2', value: 60, completed: false },
      { label: 'Month 3', value: 90, completed: false }
    ]
  },
  {
    title: 'Performance: 14 Days TB-500',
    goal_type: 'performance',
    category: 'Performance',
    target_value: 14,
    unit_label: 'doses',
    priority: 'medium',
    linked_peptide: 'TB-500',
    notes: 'Track TB-500 injections for a focused performance protocol',
    milestones: [
      { label: 'First shot', value: 1, completed: false },
      { label: 'Halfway', value: 7, completed: false },
      { label: 'Complete', value: 14, completed: false }
    ]
  }
];