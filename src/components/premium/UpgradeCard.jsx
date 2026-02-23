import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Crown, Sparkles, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function UpgradeCard({ feature, compact = false }) {
  if (compact) {
    return (
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
            <Lock className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-slate-900">{feature || 'Premium Feature'}</p>
            <p className="text-sm text-slate-600">Upgrade for $5.99/month</p>
          </div>
          <Link to={createPageUrl('Premium')}>
            <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-lg">
              <Crown className="w-4 h-4 mr-1" />
              Upgrade
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-8 text-white overflow-hidden relative">
      <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-amber-500/20 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
            <Crown className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold">Unlock Your True Potential</h3>
            <p className="text-slate-400 text-sm">$5.99/month · Cancel anytime</p>
          </div>
        </div>

        <p className="text-slate-300 text-sm mb-4">Get the edge with deeper insights, smarter analytics, and seamless health integrations.</p>

        <ul className="space-y-2 mb-6">
          {[
            'AI-powered performance insights',
            'Weekly wellness reports',
            'Advanced analytics dashboard',
            'Apple Health, Samsung & Garmin sync',
            'Expanded peptide education',
            'Priority feature access'
          ].map((item, idx) => (
            <li key={idx} className="flex items-center gap-2 text-sm text-slate-300">
              <Sparkles className="w-4 h-4 text-amber-400" />
              {item}
            </li>
          ))}
        </ul>

        <Link to={createPageUrl('Premium')}>
          <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl h-12 text-base font-medium">
            <Crown className="w-5 h-5 mr-2" />
            Get the edge. Upgrade for $5.99/month.
          </Button>
        </Link>
      </div>
    </div>
  );
}