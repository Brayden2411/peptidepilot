export const SMART_CATEGORIES = {
  Recovery: {
    id: 'Recovery',
    label: 'Recovery',
    icon: '💪',
    color: 'from-emerald-500 to-teal-500',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-200',
    peptides: ['BPC-157', 'TB-500', 'GHK-Cu', 'Thymosin Alpha-1', 'Sermorelin', 'Ipamorelin'],
    description: 'Accelerate tissue repair, reduce inflammation, bounce back faster'
  },
  Performance: {
    id: 'Performance',
    label: 'Performance',
    icon: '🏃',
    color: 'from-blue-500 to-violet-500',
    bgColor: 'bg-blue-50',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-200',
    peptides: ['CJC-1295', 'Ipamorelin', 'TB-500', 'Tesamorelin', 'GHRP-6', 'IGF-1'],
    description: 'Improve strength, endurance, and athletic output'
  },
  Cognitive: {
    id: 'Cognitive',
    label: 'Cognitive',
    icon: '🧠',
    color: 'from-violet-500 to-purple-500',
    bgColor: 'bg-violet-50',
    textColor: 'text-violet-700',
    borderColor: 'border-violet-200',
    peptides: ['Semax', 'Selank', 'Dihexa', 'Cerebrolysin', 'NAD+', 'Epithalon'],
    description: 'Sharpen focus, memory, mood and stress resilience'
  },
  Longevity: {
    id: 'Longevity',
    label: 'Longevity',
    icon: '⏳',
    color: 'from-amber-500 to-orange-500',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-700',
    borderColor: 'border-amber-200',
    peptides: ['Epithalon', 'GHK-Cu', 'Thymosin Alpha-1', 'LL-37', 'Sermorelin', 'DSIP'],
    description: 'Support cellular health, sleep depth, and healthspan'
  }
};

export const GOAL_CATEGORIES = [
  { id: 'recovery', label: 'Faster Recovery', icon: '💪', category: 'Recovery', smartCategory: 'Recovery' },
  { id: 'performance', label: 'Peak Performance', icon: '🏃', category: 'Performance', smartCategory: 'Performance' },
  { id: 'sleep', label: 'Better Sleep', icon: '🌙', category: 'Sleep', smartCategory: 'Longevity' },
  { id: 'mood', label: 'Better Mood', icon: '😊', category: 'Mood', smartCategory: 'Cognitive' },
  { id: 'energy', label: 'More Energy', icon: '⚡', category: 'Performance', smartCategory: 'Performance' },
  { id: 'focus', label: 'Sharper Focus', icon: '🎯', category: 'Performance', smartCategory: 'Cognitive' },
  { id: 'body_composition', label: 'Body Composition', icon: '📊', category: 'Weight', smartCategory: 'Performance' },
  { id: 'weight', label: 'Weight Goal', icon: '⚖️', category: 'Weight', smartCategory: 'Performance' },
  { id: 'consistency', label: 'Dosing Consistency', icon: '📅', category: 'Consistency', smartCategory: 'Recovery' },
  { id: 'cycle_completion', label: 'Complete a Cycle', icon: '🔄', category: 'Cycle Completion', smartCategory: 'Recovery' },
  { id: 'education', label: 'Learn About Peptides', icon: '📚', category: 'Education', smartCategory: 'Cognitive' }
];

// Maps goal types to supporting peptides
export const GOAL_PEPTIDE_MAP = {
  recovery: ['BPC-157', 'TB-500', 'GHK-Cu', 'Thymosin Alpha-1'],
  performance: ['CJC-1295', 'Ipamorelin', 'TB-500', 'Tesamorelin', 'GHRP-6'],
  sleep: ['DSIP', 'Epithalon', 'Selank', 'Sermorelin'],
  mood: ['Selank', 'Semax', 'DSIP', 'GHK-Cu'],
  energy: ['Ipamorelin', 'CJC-1295', 'Tesamorelin', 'Sermorelin'],
  focus: ['Semax', 'Selank', 'Dihexa', 'NAD+'],
  body_composition: ['CJC-1295', 'Ipamorelin', 'Tesamorelin', 'Semaglutide'],
  weight: ['Semaglutide', 'Tesamorelin', 'CJC-1295'],
  consistency: ['BPC-157', 'TB-500', 'Ipamorelin'],
  cycle_completion: ['BPC-157', 'TB-500', 'Ipamorelin', 'CJC-1295'],
  education: []
};

// Behavior-based suggestions: poor metrics → goal suggestions
export const BEHAVIOR_SUGGESTIONS = [
  {
    condition: (wl) => wl?.sleep_quality && wl.sleep_quality < 5,
    goalType: 'sleep',
    message: 'Your recent sleep quality is low. A sleep goal with DSIP or Epithalon may help.',
    peptides: ['DSIP', 'Epithalon', 'Selank']
  },
  {
    condition: (wl) => wl?.recovery && wl.recovery < 5,
    goalType: 'recovery',
    message: 'Recovery scores are below average. BPC-157 or TB-500 protocols are commonly studied.',
    peptides: ['BPC-157', 'TB-500', 'GHK-Cu']
  },
  {
    condition: (wl) => wl?.mood && wl.mood < 5,
    goalType: 'mood',
    message: 'Mood has been low recently. Selank and Semax are studied for stress resilience.',
    peptides: ['Selank', 'Semax', 'DSIP']
  },
  {
    condition: (wl) => wl?.energy_level && wl.energy_level < 5,
    goalType: 'energy',
    message: 'Energy levels look depleted. Growth hormone peptides like Ipamorelin are commonly researched.',
    peptides: ['Ipamorelin', 'Sermorelin', 'CJC-1295']
  },
  {
    condition: (wl) => wl?.focus && wl.focus < 5,
    goalType: 'focus',
    message: 'Focus scores are below baseline. Semax and Selank are studied for cognitive enhancement.',
    peptides: ['Semax', 'Selank', 'Dihexa']
  }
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
  },
  {
    title: 'Cognitive Enhancement — Semax',
    goal_type: 'focus',
    category: 'Cognitive',
    target_value: 21,
    unit_label: 'doses',
    priority: 'medium',
    linked_peptide: 'Semax',
    notes: 'Track Semax nasal doses for a 3-week cognitive protocol',
    milestones: [
      { label: '1 week', value: 7, completed: false },
      { label: '2 weeks', value: 14, completed: false },
      { label: '3 weeks', value: 21, completed: false }
    ]
  },
  {
    title: 'Longevity: 30-Day Epithalon',
    goal_type: 'sleep',
    category: 'Longevity',
    target_value: 30,
    unit_label: 'doses',
    priority: 'high',
    linked_peptide: 'Epithalon',
    notes: 'Epithalon protocol for telomere support and sleep depth',
    milestones: [
      { label: '10 days', value: 10, completed: false },
      { label: '20 days', value: 20, completed: false },
      { label: 'Complete', value: 30, completed: false }
    ]
  }
];