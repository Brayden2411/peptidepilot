import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Crown, Sparkles, Lock } from 'lucide-react';

export default function UpgradeCard({ feature, compact = false }) {
  if (compact) {
    return (
      <div className="rounded-xl p-4 flex items-center gap-3"
        style={{ background: 'rgba(245,193,108,0.08)', border: '1px solid rgba(245,193,108,0.2)' }}>
        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: 'linear-gradient(135deg, #F5C16C, #F59E0B)' }}>
          <Lock className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-white text-sm">{feature || 'Premium Feature'}</p>
          <p className="text-xs" style={{ color: '#A7B0C0' }}>Upgrade for $5.99/month</p>
        </div>
        <Link to={createPageUrl('Premium')}>
          <button className="text-xs font-semibold px-3 py-1.5 rounded-lg transition-opacity hover:opacity-80"
            style={{ background: 'linear-gradient(135deg, #F5C16C, #F59E0B)', color: '#0B0F19' }}>
            <Crown className="w-3 h-3 inline mr-1" />
            Upgrade
          </button>
        </Link>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl p-8 overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #121722 0%, #0F1929 100%)', border: '1px solid #1E2430' }}>
      {/* Glow */}
      <div className="absolute top-0 right-0 w-64 h-64 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(245,193,108,0.1) 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />

      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #F5C16C, #F59E0B)' }}>
            <Crown className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Unlock Your True Potential</h3>
            <p className="text-sm" style={{ color: '#A7B0C0' }}>$5.99/month · Cancel anytime</p>
          </div>
        </div>

        <p className="text-sm mb-5" style={{ color: '#A7B0C0' }}>
          Get the edge with deeper insights, smarter analytics, and seamless health integrations.
        </p>

        <ul className="space-y-2 mb-6">
          {[
            'AI-powered performance insights',
            'Weekly wellness reports',
            'Advanced analytics dashboard',
            'Apple Health, Samsung & Garmin sync',
            'Expanded peptide education',
            'Priority feature access',
          ].map((item, idx) => (
            <li key={idx} className="flex items-center gap-2 text-sm" style={{ color: '#A7B0C0' }}>
              <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: '#F5C16C' }} />
              {item}
            </li>
          ))}
        </ul>

        <Link to={createPageUrl('Premium')}>
          <button className="w-full h-12 rounded-xl text-base font-semibold transition-opacity hover:opacity-90 flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)', color: '#0B0F19' }}>
            <Crown className="w-5 h-5" />
            Get the edge — Upgrade for $5.99/month
          </button>
        </Link>
      </div>
    </div>
  );
}