import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  ArrowLeft, Crown, Check, Sparkles, Brain, BarChart3, 
  BookOpen, Zap, Shield, Star, Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSubscription } from '../components/premium/useSubscription';
import PremiumBadge from '../components/premium/PremiumBadge';

const features = [
  {
    icon: Brain,
    title: 'Advanced AI Insights',
    description: 'Get deeper, personalized analysis of your peptide protocols and wellness trends',
    free: false
  },
  {
    icon: BarChart3,
    title: 'Detailed Analytics',
    description: 'Access comprehensive progress reports, correlation analysis, and trend predictions',
    free: false
  },
  {
    icon: BookOpen,
    title: 'Expanded Education',
    description: 'Unlock full peptide research library with latest studies and protocols',
    free: false
  },
  {
    icon: Zap,
    title: 'Priority Updates',
    description: 'Be first to access new features and improvements',
    free: false
  },
  {
    icon: Shield,
    title: 'Goal Assessments',
    description: 'Personalized goal tracking with AI-powered recommendations',
    free: false
  },
  {
    icon: Clock,
    title: 'Historical Data',
    description: 'Unlimited data retention and historical trend analysis',
    free: false
  }
];

const plans = [
  {
    id: 'premium',
    name: 'Monthly',
    price: 14.99,
    period: 'month',
    popular: false
  },
  {
    id: 'premium_annual',
    name: 'Annual',
    price: 99.99,
    period: 'year',
    popular: true,
    savings: 'Save 44%'
  }
];

export default function Premium() {
  const queryClient = useQueryClient();
  const { subscription, isPremium, isLoading } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState('premium_annual');

  const subscribeMutation = useMutation({
    mutationFn: async (plan) => {
      const startDate = new Date().toISOString().split('T')[0];
      const endDate = new Date();
      endDate.setFullYear(endDate.getFullYear() + (plan === 'premium_annual' ? 1 : 0));
      endDate.setMonth(endDate.getMonth() + (plan === 'premium' ? 1 : 0));
      
      if (subscription) {
        return base44.entities.Subscription.update(subscription.id, {
          plan,
          status: 'active',
          start_date: startDate,
          end_date: endDate.toISOString().split('T')[0]
        });
      }
      
      return base44.entities.Subscription.create({
        plan,
        status: 'active',
        start_date: startDate,
        end_date: endDate.toISOString().split('T')[0],
        features: ['ai_insights', 'analytics', 'education', 'priority_updates']
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription'] });
    }
  });

  if (isPremium) {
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
            <h1 className="text-3xl font-semibold mb-2">You're a Premium Member!</h1>
            <p className="text-slate-400 mb-6">Thank you for supporting PeptideTrack</p>
            
            <div className="bg-white/10 rounded-xl p-4 inline-block">
              <p className="text-sm text-slate-300">
                Plan: <span className="font-medium text-white">{subscription?.plan === 'premium_annual' ? 'Annual' : 'Monthly'}</span>
              </p>
              {subscription?.end_date && (
                <p className="text-sm text-slate-400 mt-1">
                  Renews: {new Date(subscription.end_date).toLocaleDateString()}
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
            Upgrade Your Experience
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-4">
            Unlock Your Full Potential
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Get advanced AI insights, detailed analytics, and personalized recommendations to optimize your peptide journey.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {plans.map(plan => (
            <button
              key={plan.id}
              onClick={() => setSelectedPlan(plan.id)}
              className={cn(
                "relative bg-white rounded-2xl p-6 text-left transition-all border-2",
                selectedPlan === plan.id 
                  ? "border-amber-500 shadow-lg" 
                  : "border-slate-200 hover:border-slate-300"
              )}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-medium px-3 py-1 rounded-full">
                  Most Popular
                </div>
              )}
              
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                {plan.savings && (
                  <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                    {plan.savings}
                  </span>
                )}
              </div>
              
              <div className="flex items-baseline gap-1 mb-2">
                <span className="text-4xl font-bold text-slate-900">${plan.price}</span>
                <span className="text-slate-500">/{plan.period}</span>
              </div>
              
              {plan.id === 'premium_annual' && (
                <p className="text-sm text-slate-500">
                  Just ${(plan.price / 12).toFixed(2)}/month
                </p>
              )}

              <div className={cn(
                "absolute top-4 right-4 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                selectedPlan === plan.id 
                  ? "border-amber-500 bg-amber-500" 
                  : "border-slate-300"
              )}>
                {selectedPlan === plan.id && (
                  <Check className="w-4 h-4 text-white" />
                )}
              </div>
            </button>
          ))}
        </div>

        <Button
          onClick={() => subscribeMutation.mutate(selectedPlan)}
          disabled={subscribeMutation.isPending}
          className="w-full max-w-md mx-auto flex h-14 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-lg font-medium"
        >
          <Crown className="w-5 h-5 mr-2" />
          {subscribeMutation.isPending ? 'Processing...' : 'Upgrade to Premium'}
        </Button>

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