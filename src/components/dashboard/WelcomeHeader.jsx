import { format } from "date-fns";
import { Sparkles } from "lucide-react";

export default function WelcomeHeader({ user }) {
  const firstName = user?.firstName || user?.full_name?.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-8 text-white">
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-violet-500/20 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-emerald-500/10 to-transparent rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" />
      
      <div className="relative z-10">
        <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
          <Sparkles className="w-4 h-4" />
          <span>{format(new Date(), "EEEE, MMMM d, yyyy")}</span>
        </div>
        
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight mb-2">
          {greeting}, {firstName}
        </h1>
        
        <p className="text-slate-400 max-w-xl">
          Track your peptide journey, monitor your wellness metrics, and optimize your protocol for better results.
        </p>
      </div>
    </div>
  );
}