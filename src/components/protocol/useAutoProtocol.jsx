/**
 * Auto-generates a protocol template from an active peptide cycle or a focus area.
 * Returns a protocol-shaped object (not persisted until saved).
 */

const FOCUS_TEMPLATES = {
  recovery: {
    name: 'Recovery Protocol',
    actions: [
      { id: 'r1', label: 'Log peptide dose',   category: 'peptide',   auto_track_from: 'peptide_log' },
      { id: 'r2', label: 'Log recovery score', category: 'recovery',  auto_track_from: 'wellness_recovery' },
      { id: 'r3', label: 'Log sleep quality',  category: 'sleep',     auto_track_from: 'wellness_sleep' },
      { id: 'r4', label: 'Log energy level',   category: 'other',     auto_track_from: 'wellness_energy' },
    ],
  },
  sleep: {
    name: 'Sleep Optimization Protocol',
    actions: [
      { id: 's1', label: 'Log peptide dose',   category: 'peptide',   auto_track_from: 'peptide_log' },
      { id: 's2', label: 'Log sleep quality',  category: 'sleep',     auto_track_from: 'wellness_sleep' },
      { id: 's3', label: 'Log mood',           category: 'mindset',   auto_track_from: 'wellness_mood' },
    ],
  },
  performance: {
    name: 'Performance Protocol',
    actions: [
      { id: 'p1', label: 'Log peptide dose',   category: 'peptide',   auto_track_from: 'peptide_log' },
      { id: 'p2', label: 'Log energy level',   category: 'other',     auto_track_from: 'wellness_energy' },
      { id: 'p3', label: 'Log focus',          category: 'mindset',   auto_track_from: 'wellness_focus' },
      { id: 'p4', label: 'Log recovery score', category: 'recovery',  auto_track_from: 'wellness_recovery' },
    ],
  },
  cognition: {
    name: 'Cognition Protocol',
    actions: [
      { id: 'c1', label: 'Log peptide dose',   category: 'peptide',   auto_track_from: 'peptide_log' },
      { id: 'c2', label: 'Log focus',          category: 'mindset',   auto_track_from: 'wellness_focus' },
      { id: 'c3', label: 'Log mood',           category: 'mindset',   auto_track_from: 'wellness_mood' },
    ],
  },
  general: {
    name: 'General Wellness Protocol',
    actions: [
      { id: 'g1', label: 'Log peptide dose',   category: 'peptide',   auto_track_from: 'peptide_log' },
      { id: 'g2', label: 'Log recovery score', category: 'recovery',  auto_track_from: 'wellness_recovery' },
      { id: 'g3', label: 'Log sleep quality',  category: 'sleep',     auto_track_from: 'wellness_sleep' },
      { id: 'g4', label: 'Log mood',           category: 'mindset',   auto_track_from: 'wellness_mood' },
    ],
  },
};

// Infer focus area from peptide name
function inferFocusFromPeptide(peptideName = '') {
  const name = peptideName.toLowerCase();
  if (name.includes('dsip') || name.includes('selank') || name.includes('epithalon')) return 'sleep';
  if (name.includes('semax') || name.includes('selank') || name.includes('ss-31')) return 'cognition';
  if (name.includes('ipamorelin') || name.includes('cjc') || name.includes('sermorelin') || name.includes('tesamorelin')) return 'performance';
  if (name.includes('bpc') || name.includes('tb-500') || name.includes('ghk')) return 'recovery';
  return 'general';
}

/**
 * Generates a protocol template from a cycle or focus area.
 * @param {object} cycle - Active PeptideCycle (optional)
 * @param {string} focusArea - One of: recovery|sleep|performance|cognition|general
 * @returns {object} Protocol-shaped template (not persisted)
 */
export function generateProtocolTemplate(cycle, focusArea) {
  const peptideName = cycle?.peptide_name || '';
  const focus = focusArea || inferFocusFromPeptide(peptideName) || 'general';
  const template = FOCUS_TEMPLATES[focus] || FOCUS_TEMPLATES.general;

  return {
    name: cycle
      ? `${peptideName} ${template.name.replace(' Protocol', '')} Protocol`
      : template.name,
    peptide_anchor: peptideName,
    actions: template.actions.map(a => ({ ...a })),
    status: 'active',
    cycle_id: cycle?.id || null,
    _focus: focus,
  };
}

export const FOCUS_AREAS = [
  { value: 'recovery',    label: 'Recovery',    emoji: '❤️' },
  { value: 'sleep',       label: 'Sleep',        emoji: '🌙' },
  { value: 'performance', label: 'Performance',  emoji: '⚡' },
  { value: 'cognition',   label: 'Cognition',    emoji: '🧠' },
  { value: 'general',     label: 'General',      emoji: '✦' },
];