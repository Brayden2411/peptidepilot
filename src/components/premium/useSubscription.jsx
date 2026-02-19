import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export function useSubscription() {
  const { data: subscriptions, isLoading } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => {
      const user = await base44.auth.me();
      return base44.entities.Subscription.filter({ created_by: user.email });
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