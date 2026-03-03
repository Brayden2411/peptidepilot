import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Lock, Sparkles } from 'lucide-react';

export default function UpgradeCard({ feature, compact = false }) {
  if (compact) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-[0_0_12px_rgba(45,212,191,0.35)] flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5 text-teal-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-200 truncate">{feature || 'Premium Feature'}</p>
          <p className="text-sm text-slate-400">Unlock with Pro</p>
        </div>
        <Link to={createPageUrl('Premium')}>
          <button className="shrink-0 bg-teal-500 text-slate-950 rounded-lg px-3 py-1.5 text-xs font-semibold shadow-[0_0_8px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors">
            Upgrade
          </button>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative shadow-[0_0_12px_rgba(45,212,191,0.35)]">
      {/* PRO badge */}
      <span className="absolute top-3 right-3 bg-teal-500 text-slate-950 px-2 py-1 rounded-md text-xs font-semibold">
        PRO
      </span>

      <div className="flex items-center gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
          <Lock className="w-5 h-5 text-teal-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-slate-200">Unlock Your True Potential</h3>
          <p className="text-slate-400 text-sm">$5.99/month · Cancel anytime</p>
        </div>
      </div>

      <p className="text-slate-400 text-sm mb-4">Get deeper insights, smarter analytics, and seamless health integrations.</p>

      <ul className="space-y-2 mb-5">
        {[
          'AI-powered performance insights',
          'Weekly wellness reports',
          'Advanced analytics dashboard',
          'Apple Health, Samsung & Garmin sync',
          'Expanded peptide education',
          'Priority feature access'
        ].map((item, idx) => (
          <li key={idx} className="flex items-center gap-2 text-sm text-slate-300">
            <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
            {item}
          </li>
        ))}
      </ul>

      <Link to={createPageUrl('Premium')}>
        <button className="w-full bg-teal-500 text-slate-950 rounded-xl px-4 py-3 font-semibold text-sm shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors text-center">
          Unlock with Pro
        </button>
      </Link>
    </div>
  );
}