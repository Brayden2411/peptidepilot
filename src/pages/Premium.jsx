import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  ArrowLeft, Crown, Check, Brain, Calendar, BarChart3, 
  Zap, Shield, Sparkles, Star, Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/components/premium/useSubscription';
import PremiumBadge from '../components/premium/PremiumBadge';
import MedicalDisclaimer from '../components/legal/MedicalDisclaimer';
import LegalFooter from '../components/legal/LegalFooter';

const freeFeatures = [
  'Basic wellness tracking',
  'Daily score',
  'Manual logs',
  'Basic category cards',
];

const proFeatures = [
  { label: 'AI Assessment', sub: 'Personalized insights powered by your data' },
  { label: 'Cycle Builder', sub: 'Create intelligent peptide cycles' },
  { label: 'Cycle Schedule', sub: 'Automated reminders & tracking' },
  { label: 'Advanced Analytics', sub: 'Trends, patterns, and deep insights' },
  { label: 'Peptide Insights', sub: 'Personalized recommendations' },
  { label: 'Premium Dashboard', sub: 'Highlights & elevated views' },
  { label: 'Priority Updates', sub: 'First access to new features' },
];

const moduleCards = [
  {
    icon: Brain,
    title: 'AI Assessment',
    description: 'Unlock intelligent insights tailored to your wellness patterns.',
    highlight: 'Powered by your data.',
  },
  {
    icon: Zap,
    title: 'Cycle Builder',
    description: 'Build smart peptide cycles with personalized scheduling and guidance.',
    highlight: 'Optimize every dose.',
  },
  {
    icon: Calendar,
    title: 'Cycle Schedule',
    description: 'Automated dose reminders and full cycle tracking in one place.',
    highlight: 'Never miss a dose.',
  },
  {
    icon: BarChart3,
    title: 'Advanced Analytics',
    description: 'Dive deep into trends, patterns, and correlations across your data.',
    highlight: 'See the full picture.',
  },
  {
    icon: Activity,
    title: 'Premium Dashboard',
    description: 'Elevated dashboard views with highlighted metrics and actionable insights.',
    highlight: 'Your data, elevated.',
  },
  {
    icon: Star,
    title: 'Personalized Peptide Insights',
    description: 'Get AI-driven recommendations based on your unique logs and goals.',
    highlight: 'Tailored just for you.',
  },
];

function UpgradeButton({ children, onClick, disabled, className }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "bg-teal-500 text-slate-950 rounded-xl px-6 py-3 text-lg font-semibold shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors disabled:opacity-60",
        className
      )}
    >
      {children}
    </button>
  );
}

export default function Premium() {
  const queryClient = useQueryClient();
  const { subscription, isPremium, isLoading, stripe_period_end, planLabel } = useSubscription();
  const [selectedInterval, setSelectedInterval] = React.useState('yearly');

  // Pick up referral code from URL (?ref=CODE) or sessionStorage
  const initialCode = React.useMemo(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const fromUrl = urlParams.get('ref');
    if (fromUrl) { sessionStorage.setItem('referral_code', fromUrl); return fromUrl; }
    return sessionStorage.getItem('referral_code') || '';
  }, []);

  const [refCode, setRefCode] = React.useState(initialCode);
  const [refInput, setRefInput] = React.useState(initialCode);
  const [refStatus, setRefStatus] = React.useState(initialCode ? 'valid' : null); // null | 'valid' | 'invalid' | 'used' | 'checking'

  const validateCode = async () => {
    const code = refInput.trim().toUpperCase();
    if (!code) return;
    setRefStatus('checking');
    const records = await base44.entities.Referral.filter({ referral_code: code });
    // Find the "own code" record (no referred_email = it's the referrer's own code record)
    const ownerRecord = records.find(r => !r.referred_email);
    if (!ownerRecord) {
      setRefStatus('invalid');
      setRefCode('');
      sessionStorage.removeItem('referral_code');
      return;
    }
    // Check if already used by the current user
    const me = await base44.auth.me().catch(() => null);
    if (me) {
      const alreadyUsed = records.find(r => r.referred_email === me.email);
      if (alreadyUsed) { setRefStatus('used'); setRefCode(''); sessionStorage.removeItem('referral_code'); return; }
      // Can't use your own code
      if (ownerRecord.referrer_email === me.email) { setRefStatus('invalid'); setRefCode(''); return; }
    }
    setRefCode(code);
    sessionStorage.setItem('referral_code', code);
    setRefStatus('valid');
  };

  const subscribeMutation = useMutation({
    mutationFn: async (interval) => {
      const isInIframe = window.self !== window.top;
      if (isInIframe) {
        alert('Checkout is only available from the published app. Please open the app in a new tab.');
        return;
      }
      const response = await base44.functions.invoke('stripeCheckout', {
        success_url: `${window.location.origin}${createPageUrl('Premium')}?success=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${window.location.origin}${createPageUrl('Premium')}`,
        interval: interval || selectedInterval,
        referral_code: refCode || ''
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

  // Active subscriber view
  if (isPremium || justSubscribed) {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-200 mb-6 text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>

          <div className="bg-slate-900 border border-teal-500 rounded-2xl p-8 text-center shadow-[0_0_20px_rgba(45,212,191,0.35)]">
            <div className="w-20 h-20 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center mx-auto mb-6">
              <Crown className="w-10 h-10 text-teal-400" />
            </div>
            <PremiumBadge className="mb-4" />
            <h1 className="text-3xl font-semibold text-slate-200 mb-2">You're Unlocked.</h1>
            <p className="text-slate-400 mb-6">You have the edge. Make the most of your Pro membership.</p>
            <div className="bg-slate-800 rounded-xl p-4 inline-block">
              <p className="text-sm text-slate-300">
                Plan: <span className="font-medium text-white">Pro{planLabel ? ` · ${planLabel}` : ''}</span>
              </p>
              {stripe_period_end && (
                <p className="text-sm text-slate-400 mt-1">
                  Renews: {new Date(stripe_period_end * 1000).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          <div className="mt-8 grid sm:grid-cols-2 gap-4">
            {moduleCards.map((card, idx) => (
              <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-teal-500/10 rounded-lg">
                    <card.icon className="w-5 h-5 text-teal-400" />
                  </div>
                  <h3 className="text-slate-200 font-semibold">{card.title}</h3>
                </div>
                <p className="text-sm text-slate-400">{card.description}</p>
                <p className="text-sm text-teal-400 mt-1 font-medium">{card.highlight}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">

        <Link to={createPageUrl('Home')} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-200 text-sm">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        {/* Hero */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-[0_0_20px_rgba(45,212,191,0.35)]">
          <div className="inline-flex items-center gap-2 bg-teal-500/10 border border-teal-500/30 text-teal-400 px-4 py-1.5 rounded-full text-sm font-medium mb-5">
            <Sparkles className="w-4 h-4" />
            Pro Membership
          </div>
          <h1 className="text-4xl font-bold text-slate-200 mb-3">Unlock Your Full Potential</h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto mb-8">
            Upgrade to Pro and access intelligent insights, personalized cycles, and advanced analytics designed to elevate your wellness.
          </p>
          {refStatus === 'valid' && (
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-2 rounded-full text-sm font-medium mb-6">
              🎁 Referral code applied — you'll get your first month free!
            </div>
          )}
          <UpgradeButton
            onClick={() => subscribeMutation.mutate('yearly')}
            disabled={subscribeMutation.isPending}
            className="inline-flex items-center gap-2"
          >
            <Crown className="w-5 h-5" />
            {subscribeMutation.isPending ? 'Processing...' : 'Upgrade to Pro'}
          </UpgradeButton>
        </div>

        {/* Feature Comparison */}
        <div>
          <h2 className="text-xl font-semibold text-slate-200 mb-4 text-center">What's Included</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {/* Free */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 opacity-60">
              <h3 className="text-slate-300 font-semibold text-base mb-4">Free</h3>
              <ul className="space-y-3">
                {freeFeatures.map((f, i) => (
                  <li key={i} className="flex items-center gap-3 text-slate-400 text-sm">
                    <Check className="w-4 h-4 text-slate-500 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            {/* Pro */}
            <div className="bg-slate-900 border border-teal-500 rounded-xl p-5 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
              <div className="flex items-center gap-2 mb-4">
                <h3 className="text-teal-400 font-semibold text-base">Pro</h3>
                <span className="bg-teal-500 text-slate-950 px-2 py-0.5 rounded-md text-xs font-semibold shadow-[0_0_8px_rgba(45,212,191,0.35)]">PRO</span>
              </div>
              <ul className="space-y-3">
                {proFeatures.map((f, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <Check className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-200 font-medium">{f.label}</span>
                      <span className="text-slate-400"> — {f.sub}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Module Cards */}
        <div>
          <h2 className="text-xl font-semibold text-slate-200 mb-4 text-center">Premium Modules</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {moduleCards.map((card, idx) => (
              <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-teal-500/10 rounded-lg">
                    <card.icon className="w-5 h-5 text-teal-400" />
                  </div>
                  <h3 className="text-slate-200 text-base font-semibold">{card.title}</h3>
                </div>
                <p className="text-sm text-slate-400">{card.description}</p>
                <p className="text-sm text-teal-400 mt-2 font-medium">{card.highlight}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Emotional / Motivational */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center shadow-[0_0_12px_rgba(45,212,191,0.35)]">
          <h2 className="text-xl font-semibold text-slate-200 mb-2">Designed to Give You the Edge</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Pro gives you the tools to optimize your performance, recovery, mood, and long-term wellness with intelligent guidance.
          </p>
        </div>

        {/* Referral Code Entry */}
        <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-slate-200 font-semibold mb-1">Have a referral code?</h3>
          <p className="text-slate-500 text-xs mb-3">Enter it below to get your first month free.</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={refInput}
              onChange={e => { setRefInput(e.target.value.toUpperCase()); setRefStatus(null); }}
              placeholder="e.g. PP-JOHN-XY12"
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm font-mono focus:outline-none focus:border-teal-500 transition uppercase"
            />
            <button
              onClick={validateCode}
              disabled={refStatus === 'checking' || !refInput.trim()}
              className="px-5 py-2.5 bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold rounded-xl text-sm transition"
            >
              {refStatus === 'checking' ? '...' : 'Apply'}
            </button>
          </div>
          {refStatus === 'valid' && (
            <p className="mt-2 text-emerald-400 text-sm font-medium flex items-center gap-1.5">✅ Code applied! You'll receive 1 free month when you subscribe.</p>
          )}
          {refStatus === 'invalid' && (
            <p className="mt-2 text-red-400 text-sm flex items-center gap-1.5">❌ Invalid code. Please check and try again.</p>
          )}
          {refStatus === 'used' && (
            <p className="mt-2 text-amber-400 text-sm flex items-center gap-1.5">⚠️ This code has already been used by your account.</p>
          )}
        </div>

        {/* Pricing */}
        <div id="pricing" className="max-w-2xl mx-auto">
          <h2 className="text-xl font-semibold text-slate-200 mb-4 text-center">Choose Your Plan</h2>
          <div className="grid sm:grid-cols-2 gap-4">

            {/* Yearly — highlighted */}
            <div className="bg-slate-900 border border-teal-500 rounded-2xl p-6 shadow-[0_0_20px_rgba(45,212,191,0.35)] relative flex flex-col">
              <span className="bg-teal-500 text-slate-950 px-3 py-1 rounded-md text-xs font-semibold absolute top-3 right-3">SAVE 25%</span>
              <h3 className="text-slate-200 font-semibold text-base mb-3">Yearly Plan</h3>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-4xl font-bold text-slate-100">$53.91</span>
                <span className="text-slate-400 text-sm">/ year</span>
              </div>
              <p className="text-xs text-slate-400 mb-1">Equivalent to $4.49/month</p>
              <p className="text-xs text-teal-400 font-medium mb-4">Save 25% compared to monthly</p>
              <button
                onClick={() => subscribeMutation.mutate('yearly')}
                disabled={subscribeMutation.isPending}
                className="mt-auto bg-teal-500 text-slate-950 rounded-xl px-4 py-3 font-semibold shadow-[0_0_12px_rgba(45,212,191,0.35)] w-full text-center disabled:opacity-60"
              >
                {subscribeMutation.isPending ? 'Processing...' : 'Choose Yearly'}
              </button>
            </div>

            {/* Monthly */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 opacity-90 flex flex-col">
              <h3 className="text-slate-200 font-semibold text-base mb-3">Monthly Plan</h3>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-4xl font-bold text-slate-100">$5.99</span>
                <span className="text-slate-400 text-sm">/ month</span>
              </div>
              <p className="text-xs text-slate-400 mb-4">Cancel anytime. No questions asked.</p>
              <button
                onClick={() => subscribeMutation.mutate('monthly')}
                disabled={subscribeMutation.isPending}
                className="mt-auto bg-teal-500 text-slate-950 rounded-xl px-4 py-3 font-semibold shadow-[0_0_12px_rgba(45,212,191,0.35)] w-full text-center disabled:opacity-60"
              >
                {subscribeMutation.isPending ? 'Processing...' : 'Choose Monthly'}
              </button>
            </div>

          </div>
        </div>

        {/* Guarantee */}
        <p className="text-center text-slate-400 text-sm">
          Cancel anytime. No commitment. Your data stays yours.
        </p>
        <MedicalDisclaimer compact />

        <LegalFooter />

        {/* Footer CTA */}
        <div className="pb-4">
          <UpgradeButton
            onClick={() => subscribeMutation.mutate('yearly')}
            disabled={subscribeMutation.isPending}
            className="w-full flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            {subscribeMutation.isPending ? 'Processing...' : 'Start Your Pro Journey'}
          </UpgradeButton>
        </div>

      </div>
    </div>
  );
}