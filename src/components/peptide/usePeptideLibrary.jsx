import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const CACHE_KEY = ['peptideLibrary'];
const STALE_TIME = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Single source of truth for all peptide selectors.
 * Fetches from the Peptide entity (peptides_library), sorted by name.
 * Cached for 24 hours. Returns only active peptides by default.
 */
export function usePeptideLibrary({ includeInactive = false } = {}) {
  const { data, isLoading, isError } = useQuery({
    queryKey: CACHE_KEY,
    queryFn: () => base44.entities.Peptide.list('name', 500),
    staleTime: STALE_TIME,
    gcTime: STALE_TIME,
    initialData: [],
    retry: 2,
  });

  const peptides = includeInactive
    ? data
    : data.filter(p => p.isActive !== false);

  const peptideNames = peptides.map(p => p.name);

  return { peptides, peptideNames, isLoading, isError };
}

/**
 * Invalidate the peptide library cache (call after admin updates).
 */
export function useInvalidatePeptideLibrary() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: CACHE_KEY });
}