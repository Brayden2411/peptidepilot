import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const CACHE_KEY = ['blendLibrary'];

export function useBlendLibrary() {
  const { data = [], isLoading, isError } = useQuery({
    queryKey: CACHE_KEY,
    queryFn: () => base44.entities.Blend.list('name', 200),
    staleTime: 30_000,
  });

  return { blends: data, isLoading, isError };
}

export function useInvalidateBlendLibrary() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: CACHE_KEY });
}