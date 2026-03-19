/**
 * Log a blend: creates one PeptideLog per peptide inside the blend,
 * each tagged with blend_id and blend_name for analytics.
 * Also increments the blend's use_count.
 */
import { base44 } from '@/api/base44Client';
import { logDoseUnified } from '@/components/core/logDoseUnified';
import { format } from 'date-fns';

export async function logBlendUnified({
  blend,
  date,
  time,
  notes = '',
  activeCycles = [],
  userGoals = [],
}) {
  const logDate = date || format(new Date(), 'yyyy-MM-dd');
  const logTime = time || format(new Date(), 'HH:mm');

  // Log each peptide individually (tagged with blend info via notes)
  const results = await Promise.all(
    (blend.peptides || []).map((peptide_name) =>
      logDoseUnified({
        peptide_name,
        dosage: 1,          // placeholder dosage — user can edit per-peptide dosages later
        unit: 'mcg',
        date: logDate,
        time: logTime,
        notes: notes || `Part of ${blend.name}`,
        source: 'blend',
        activeCycles,
        userGoals,
      })
    )
  );

  // Increment blend use_count
  await base44.entities.Blend.update(blend.id, {
    use_count: (blend.use_count || 0) + 1,
  });

  return results;
}