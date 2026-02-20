import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { toast } from 'sonner';

/**
 * Unified peptide logging hook — same pipeline used by QuickLogSection and Goals.
 * Creates a PeptideLog, invalidates + refetches peptideLogs so Goals/streaks/analytics update.
 */
export function useUnifiedPeptideLog({ onSuccess } = {}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ peptide_name, dosage, unit, notes }) => {
      const now = new Date();
      const entry = {
        peptide_name,
        dosage: parseFloat(dosage),
        unit: unit || 'mcg',
        date: format(now, 'yyyy-MM-dd'),
        time: format(now, 'HH:mm'),
        notes: notes || '',
      };
      await base44.entities.PeptideLog.create(entry);
      return entry;
    },
    onSuccess: (entry) => {
      // Same invalidation as QuickLogSection — ensures Goals, streaks, analytics all update
      queryClient.invalidateQueries({ queryKey: ['peptideLogs'] });
      queryClient.refetchQueries({ queryKey: ['peptideLogs'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast.success(`✅ ${entry.peptide_name} logged!`);
      onSuccess?.(entry);
    },
    onError: (err) => {
      toast.error('Failed to log: ' + err.message);
    }
  });

  return mutation;
}