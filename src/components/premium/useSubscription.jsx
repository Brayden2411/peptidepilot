import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export function useSubscription() {
  const { data, isLoading } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => {
      // Always fetch from backend which pulls live current_period_end from Stripe
      const response = await base44.functions.invoke('getSubscriptionStatus', {});
      return response?.data || { subscription: null, stripe_period_end: null };
    },
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true
  });

  const subscription = data?.subscription;
  const stripe_period_end = data?.stripe_period_end;

  const isPremium = subscription?.status === 'active' &&
    (subscription?.plan === 'premium' || subscription?.plan === 'premium_annual');

  return {
    subscription,
    isPremium,
    isLoading,
    plan: subscription?.plan || 'free',
    // Unix timestamp from Stripe — the only source of truth for renewal date
    stripe_period_end
  };
}