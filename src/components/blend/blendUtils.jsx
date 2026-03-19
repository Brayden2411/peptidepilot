/**
 * Blend utilities.
 * FEATURE FLAG: blends are enabled. Set BLENDS_ENABLED = false to disable.
 */
export const BLENDS_ENABLED = true;

/** Returns "BPC-157 • TB-500" from a blend */
export function formatBlendPeptides(blend) {
  return (blend.peptides || []).join(' • ');
}

export const PRESET_BLENDS = [
  { name: 'Recovery Stack',      peptides: ['BPC-157', 'TB-500'],                   is_preset: true },
  { name: 'Sleep Stack',         peptides: ['CJC-1295', 'Epitalon'],                is_preset: true },
  { name: 'Fat Loss Stack',      peptides: ['AOD-9604', 'MOTS-C'],                  is_preset: true },
  { name: 'Longevity Stack',     peptides: ['Epitalon', 'FOXO4-DRI'],               is_preset: true },
  { name: 'Muscle Growth Stack', peptides: ['IGF-1 LR3', 'CJC-1295', 'Ipamorelin'], is_preset: true },
];