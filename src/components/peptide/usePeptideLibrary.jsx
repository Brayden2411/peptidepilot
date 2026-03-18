import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const CACHE_KEY = ['peptideLibrary', 'v2'];
const STALE_TIME = 60 * 60 * 1000; // 1 hour (was 24h — reduced so stale empty caches expire)

/**
 * Single source of truth for all peptide selectors.
 * Fetches from the Peptide entity (peptides_library), sorted by name.
 * Cached for 24 hours. Returns only active peptides by default.
 */
export function usePeptideLibrary({ includeInactive = false } = {}) {
  const { data = [], isLoading, isError } = useQuery({
    queryKey: CACHE_KEY,
    queryFn: () => base44.entities.Peptide.list('name', 500),
    staleTime: STALE_TIME,
    gcTime: STALE_TIME,
    retry: 2,
  });

  // Base44 SDK returns entity records — data lives in the top-level fields
  // but isActive may be stored differently; treat missing isActive as active
  const rawList = includeInactive ? data : data.filter(p => p.isActive !== false);
  // Deduplicate by name — keep first occurrence (sorted by name from API)
  const peptides = Array.from(new Map(rawList.map(p => [p.name.toLowerCase(), p])).values());

  console.log('[PeptideLibrary] total fetched:', data?.length, '| active:', peptides.length, '| sample:', peptides[0]);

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