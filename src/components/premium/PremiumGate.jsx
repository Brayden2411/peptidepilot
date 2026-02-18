import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Crown, Lock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PremiumGate({ 
  title = "Premium Feature", 
  description = "Upgrade to access this feature",
  children,
  isPremium 
}) {
  if (isPremium) {
    return children;
  }

  return (
    <div className="relative">
      <div className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-2xl z-10 flex items-center justify-center">
        <div className="text-center p-8 max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-xl font-semibold text-slate-900 mb-2">{title}</h3>
          <p className="text-slate-600 mb-1">{description}</p>
          <p className="text-sm text-slate-400 mb-6">Get the edge that most people never access.</p>
          <Link to={createPageUrl('Premium')}>
            <Button className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl">
              <Crown className="w-4 h-4 mr-2" />
              Unlock Your True Potential
            </Button>
          </Link>
        </div>
      </div>
      <div className="opacity-30 pointer-events-none">
        {children}
      </div>
    </div>
  );
}