import { Crown } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function PremiumBadge({ className, size = 'default' }) {
  return (
    <div className={cn(
      "inline-flex items-center gap-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium rounded-full",
      size === 'sm' ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
      className
    )}>
      <Crown className={size === 'sm' ? "w-3 h-3" : "w-4 h-4"} />
      <span>Premium</span>
    </div>
  );
}