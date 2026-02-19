import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export function useSubscription() {
  const { data: subscriptions, isLoading } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => {
      const user = await base44.auth.me();
      // Query by user_email field (set by webhook/verify) AND by created_by (legacy)
      const [byEmail, byCreator] = await Promise.all([
        base44.entities.Subscription.filter({ user_email: user.email }),
        base44.entities.Subscription.filter({ created_by: user.email })
      ]);
      // Merge and deduplicate by id
      const all = [...byEmail, ...byCreator];
      const seen = new Set();
      return all.filter(s => { if (seen.has(s.id)) return false; seen.add(s.id); return true; });
    },
    initialData: [],
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true
  });

  const subscription = subscriptions[0];
  const isPremium = subscription?.status === 'active' && 
    (subscription?.plan === 'premium' || subscription?.plan === 'premium_annual');

  return {
    subscription,
    isPremium,
    isLoading,
    plan: subscription?.plan || 'free'
  };
}