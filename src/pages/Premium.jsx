import React from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  ArrowLeft, Crown, Sparkles, Brain, BarChart3,
  BookOpen, Zap, Shield, Star, Check
} from 'lucide-react';
import { useSubscription } from '@/components/premium/useSubscription';
import PremiumBadge from '../components/premium/PremiumBadge';

const features = [
  { icon: Brain,    title: 'AI-Powered Performance Insights',   description: 'Get deeper, personalized analysis of your peptide protocols and wellness trends' },
  { icon: BarChart3,title: 'Weekly Wellness Reports',           description: 'Automated AI-generated weekly summaries with actionable recommendations' },
  { icon: Star,     title: 'Advanced Analytics Dashboard',      description: 'Comprehensive progress reports, correlation analysis, and trend predictions' },
  { icon: Shield,   title: 'Apple Health, Samsung & Garmin Sync',description: 'Sync biometric data from your wearables for deeper AI-powered insights' },
  { icon: BookOpen, title: 'Expanded Peptide Education',        description: 'Full research library with the latest studies, protocols, and stacking guides' },
  { icon: Zap,      title: 'Priority Feature Access',           description: 'Be first to access new features and improvements as they launch' },
];

const PRICING = [
  {
    id: 'monthly',
    label: 'Monthly',
    price: '$5.99',
    per: '/month',
    note: 'Cancel anytime',
    highlight: false,
  },
  {
    id: 'annual',
    label: 'Annual',
    price: '$3.99',
    per: '/month',
    note: 'Billed annually — save 33%',
    highlight: true,
    badge: 'Best Value',
  },
];

export default function Premium() {
  const queryClient = useQueryClient();
  const { subscription, isPremium, isLoading, stripe_period_end, planLabel } = useSubscription();

  const subscribeMutation = useMutation({
    mutationFn: async () => {
      const isInIframe = window.self !== window.top;
      if (isInIframe) {
        alert('Checkout is only available from the published app. Please open the app in a new tab.');
        return;
      }
      const response = await base44.functions.invoke('stripeCheckout', {
        success_url: `${window.location.origin}${createPageUrl('Premium')}?success=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${window.location.origin}${createPageUrl('Premium')}`
      });
      const url = response?.data?.url;
      if (!url) throw new Error('No checkout URL returned from Stripe');
      window.location.href = url;
    }
  });

  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('session_id');
  const justSubscribed = urlParams.get('success') === 'true' || !!sessionId;

  React.useEffect(() => {
    if (!sessionId) return;
    base44.functions.invoke('stripeVerifySession', { session_id: sessionId })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['subscription'] });
        queryClient.refetchQueries({ queryKey: ['subscription'] });
      })
      .catch(console.error);
  }, [sessionId]);

  if (isPremium || justSubscribed) {
    return (
      <div className="min-h-screen" style={{ background: '#0B0F19' }}>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Link to={createPageUrl('Home')}
            className="inline-flex items-center gap-2 text-sm mb-6 transition-colors hover:text-white"
            style={{ color: '#A7B0C0' }}>
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>

          <div className="rounded-2xl p-10 text-center mb-8 relative overflow-hidden fade-in-up"
            style={{ background: 'linear-gradient(135deg, #0F2A24 0%, #0B1F1C 100%)', border: '1px solid #1E2430' }}>
            <div className="absolute top-0 right-0 w-64 h-64 pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(0,194,168,0.12) 0%, transparent 70%)', transform: 'translate(30%,-30%)' }} />

            <div className="relative z-10">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-5"
                style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', boxShadow: '0 8px 32px rgba(0,194,168,0.3)' }}>
                <Crown className="w-10 h-10 text-white" />
              </div>
              <PremiumBadge className="mb-3 mx-auto" />
              <h1 className="font-bold text-white mb-2" style={{ fontSize: 28 }}>You're Unlocked.</h1>
              <p className="mb-6" style={{ color: '#A7B0C0' }}>You have the edge. Make the most of your Premium membership.</p>

              <div className="inline-block rounded-xl px-5 py-3" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid #1E2430' }}>
                <p className="text-sm" style={{ color: '#A7B0C0' }}>
                  Plan: <span className="font-semibold text-white">Premium{planLabel ? ` · ${planLabel}` : ''}</span>
                </p>
                {stripe_period_end && (
                  <p className="text-sm mt-1" style={{ color: '#A7B0C0' }}>
                    Renews: {new Date(stripe_period_end * 1000).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {features.map((feature, idx) => (
              <div key={idx} className="rounded-xl p-5 flex items-start gap-4 fade-in-up"
                style={{ background: '#121722', border: '1px solid #1E2430', animationDelay: `${idx * 60}ms` }}>
                <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: 'rgba(0,194,168,0.1)', border: '1px solid rgba(0,194,168,0.2)' }}>
                  <feature.icon style={{ width: 18, height: 18, color: '#00C2A8' }} />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm">{feature.title}</h3>
                  <p className="text-xs mt-0.5" style={{ color: '#A7B0C0' }}>{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#0B0F19' }}>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')}
          className="inline-flex items-center gap-2 text-sm mb-6 transition-colors hover:text-white"
          style={{ color: '#A7B0C0' }}>
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        {/* Hero */}
        <div className="text-center mb-12 fade-in-up">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium mb-5"
            style={{ background: 'rgba(245,193,108,0.1)', color: '#F5C16C', border: '1px solid rgba(245,193,108,0.2)' }}>
            <Sparkles className="w-4 h-4" /> Premium Membership
          </div>
          <h1 className="font-bold text-white mb-4" style={{ fontSize: 36, lineHeight: 1.15 }}>
            Unlock Your True Potential
          </h1>
          <p className="max-w-xl mx-auto" style={{ color: '#A7B0C0', fontSize: 18 }}>
            Get the edge with deeper insights, smarter analytics, and seamless health integrations.
          </p>
        </div>

        {/* Pricing cards */}
        <div className="grid sm:grid-cols-2 gap-5 max-w-xl mx-auto mb-14">
          {PRICING.map((plan) => (
            <div key={plan.id} className="relative rounded-2xl p-7 text-center fade-in-up"
              style={{
                background: plan.highlight ? 'linear-gradient(135deg, #0F2A24, #0B1F1C)' : '#121722',
                border: `2px solid ${plan.highlight ? '#00C2A8' : '#1E2430'}`,
                boxShadow: plan.highlight ? '0 0 40px rgba(0,194,168,0.15)' : undefined,
              }}>
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-bold"
                  style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}>
                  {plan.badge}
                </div>
              )}
              <p className="font-semibold mb-2" style={{ color: plan.highlight ? '#4DE2C1' : '#A7B0C0' }}>{plan.label}</p>
              <div className="flex items-baseline justify-center gap-1 mb-1">
                <span className="font-bold text-white" style={{ fontSize: 40 }}>{plan.price}</span>
                <span style={{ color: '#A7B0C0' }}>{plan.per}</span>
              </div>
              <p className="text-xs mb-5" style={{ color: '#A7B0C0' }}>{plan.note}</p>
              <button
                onClick={() => subscribeMutation.mutate()}
                disabled={subscribeMutation.isPending}
                className="w-full h-12 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                style={{
                  background: plan.highlight ? 'linear-gradient(135deg, #00C2A8, #4DE2C1)' : 'transparent',
                  color: plan.highlight ? '#0B0F19' : '#00C2A8',
                  border: plan.highlight ? 'none' : '2px solid #00C2A8',
                }}
              >
                <Crown className="w-4 h-4" />
                {subscribeMutation.isPending ? 'Processing...' : 'Upgrade to Premium'}
              </button>
            </div>
          ))}
        </div>

        {/* Features */}
        <div>
          <h2 className="font-bold text-white text-center mb-8" style={{ fontSize: 24 }}>Everything in Premium</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature, idx) => (
              <div key={idx} className="rounded-xl p-5 flex items-start gap-3 fade-in-up"
                style={{ background: '#121722', border: '1px solid #1E2430', animationDelay: `${idx * 60}ms` }}>
                <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: '#0B0F19', border: '1px solid #1E2430' }}>
                  <feature.icon style={{ width: 16, height: 16, color: '#A7B0C0' }} />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm mb-0.5">{feature.title}</h3>
                  <p className="text-xs" style={{ color: '#A7B0C0' }}>{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-sm mt-10" style={{ color: '#A7B0C0' }}>Cancel anytime. No questions asked.</p>
      </div>
    </div>
  );
}