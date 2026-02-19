import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  ArrowLeft, Crown, Check, Sparkles, Brain, BarChart3, 
  BookOpen, Zap, Shield, Star
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/components/premium/useSubscription';
import PremiumBadge from '../components/premium/PremiumBadge';

const features = [
  {
    icon: Brain,
    title: 'AI-Powered Performance Insights',
    description: 'Get deeper, personalized analysis of your peptide protocols and wellness trends'
  },
  {
    icon: BarChart3,
    title: 'Weekly Wellness Reports',
    description: 'Automated AI-generated weekly summaries with actionable recommendations'
  },
  {
    icon: Star,
    title: 'Advanced Analytics Dashboard',
    description: 'Comprehensive progress reports, correlation analysis, and trend predictions'
  },
  {
    icon: Shield,
    title: 'Apple Health, Samsung & Garmin Sync',
    description: 'Sync biometric data from your wearables for deeper AI-powered insights'
  },
  {
    icon: BookOpen,
    title: 'Expanded Peptide Education',
    description: 'Full research library with the latest studies, protocols, and stacking guides'
  },
  {
    icon: Zap,
    title: 'Priority Feature Access',
    description: 'Be first to access new features and improvements as they launch'
  }
];

export default function Premium() {
  const queryClient = useQueryClient();
  const { subscription, isPremium, isLoading, stripe_period_end } = useSubscription();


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

  // Verify session and activate subscription if coming back from Stripe
  React.useEffect(() => {
    if (!sessionId) return;
    base44.functions.invoke('stripeVerifySession', { session_id: sessionId })
      .then(() => {
        // Force full refetch — don't rely on cache
        queryClient.invalidateQueries({ queryKey: ['subscription'] });
        queryClient.refetchQueries({ queryKey: ['subscription'] });
      })
      .catch(console.error);
  }, [sessionId]);

  if (isPremium || justSubscribed) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-8 text-white text-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center mx-auto mb-6">
              <Crown className="w-10 h-10 text-white" />
            </div>
            <PremiumBadge className="mb-4" />
            <h1 className="text-3xl font-semibold mb-2">You're Unlocked.</h1>
            <p className="text-slate-400 mb-6">You have the edge. Make the most of your Premium membership.</p>
            
            <div className="bg-white/10 rounded-xl p-4 inline-block">
              <p className="text-sm text-slate-300">
                Plan: <span className="font-medium text-white">Premium · $5.99/month</span>
              </p>
              {(subscription?.stripe_period_end || subscription?.end_date) && (
                <p className="text-sm text-slate-400 mt-1">
                  Renews: {subscription?.stripe_period_end
                    ? new Date(subscription.stripe_period_end * 1000).toLocaleDateString()
                    : new Date(subscription.end_date).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          <div className="mt-8 grid sm:grid-cols-2 gap-4">
            {features.map((feature, idx) => (
              <div key={idx} className="bg-white rounded-xl p-5 border border-slate-100 flex items-start gap-4">
                <div className="p-2 bg-amber-50 rounded-lg">
                  <feature.icon className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="font-medium text-slate-900">{feature.title}</h3>
                  <p className="text-sm text-slate-500">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-700 px-4 py-2 rounded-full text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            Premium Membership
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-4">
            Unlock Your True Potential
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Get the edge with deeper insights, smarter analytics, and seamless health integrations.
          </p>
        </div>

        <div className="max-w-sm mx-auto mb-10">
          <div className="relative bg-white rounded-2xl p-8 text-center border-2 border-amber-500 shadow-lg">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-medium px-4 py-1 rounded-full">
              Simple Pricing
            </div>
            <div className="flex items-baseline gap-1 justify-center mb-1">
              <span className="text-5xl font-bold text-slate-900">$5.99</span>
              <span className="text-slate-500">/month</span>
            </div>
            <p className="text-sm text-slate-500 mb-6">Cancel anytime. No questions asked.</p>
            <Button
              onClick={() => subscribeMutation.mutate()}
              disabled={subscribeMutation.isPending}
              className="w-full h-14 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-lg font-medium"
            >
              <Crown className="w-5 h-5 mr-2" />
              {subscribeMutation.isPending ? 'Processing...' : 'Upgrade to Premium'}
            </Button>
          </div>
        </div>

        <div className="mt-16">
          <h2 className="text-2xl font-semibold text-slate-900 text-center mb-8">
            Everything in Premium
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature, idx) => (
              <div key={idx} className="bg-white rounded-xl p-5 border border-slate-100">
                <div className="p-2 bg-slate-50 rounded-lg w-fit mb-3">
                  <feature.icon className="w-5 h-5 text-slate-600" />
                </div>
                <h3 className="font-medium text-slate-900 mb-1">{feature.title}</h3>
                <p className="text-sm text-slate-500">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 text-center text-sm text-slate-500">
          <p>Cancel anytime. No questions asked.</p>
        </div>
      </div>
    </div>
  );
}