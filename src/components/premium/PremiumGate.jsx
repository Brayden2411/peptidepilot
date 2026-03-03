import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Lock } from 'lucide-react';

export default function PremiumGate({
  title = "Premium Feature",
  description = "Upgrade to Pro to access this feature.",
  children,
  isPremium
}) {
  if (isPremium) return children;

  return (
    <div className="relative">
      {/* Blurred preview */}
      <div className="opacity-30 pointer-events-none select-none blur-sm">
        {children}
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-slate-950/70 backdrop-blur-sm">
        <div className="text-center px-6 py-8 max-w-xs w-full">
          {/* Lock icon */}
          <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto mb-4 shadow-[0_0_12px_rgba(45,212,191,0.35)]">
            <Lock className="w-6 h-6 text-teal-400" />
          </div>

          <h3 className="text-lg font-semibold text-slate-200 mb-1">{title}</h3>
          <p className="text-slate-400 text-sm mb-5">{description}</p>

          <Link to={createPageUrl('Premium')}>
            <button className="w-full bg-teal-500 text-slate-950 rounded-xl px-4 py-3 font-semibold text-sm shadow-[0_0_12px_rgba(45,212,191,0.35)] hover:bg-teal-400 transition-colors">
              Unlock with Pro
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}