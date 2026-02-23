import { format } from "date-fns";
import { Sparkles } from "lucide-react";

export default function WelcomeHeader({ user }) {
  const firstName = user?.full_name?.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="relative overflow-hidden rounded-2xl p-8 fade-in-up"
      style={{
        background: 'linear-gradient(135deg, #121722 0%, #0F1929 50%, #121722 100%)',
        border: '1px solid #1E2430',
      }}>
      {/* Teal glow top-right */}
      <div className="absolute top-0 right-0 w-80 h-80 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(0,194,168,0.12) 0%, transparent 70%)',
          transform: 'translate(30%, -30%)',
        }} />
      {/* Mint glow bottom-left */}
      <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(77,226,193,0.07) 0%, transparent 70%)',
          transform: 'translate(-30%, 30%)',
        }} />

      <div className="relative z-10">
        <div className="flex items-center gap-2 text-sm mb-3" style={{ color: '#00C2A8' }}>
          <Sparkles className="w-4 h-4" />
          <span>{format(new Date(), "EEEE, MMMM d, yyyy")}</span>
        </div>

        <h1 className="font-bold tracking-tight mb-2 text-white" style={{ fontSize: 32, lineHeight: 1.2 }}>
          {greeting}, {firstName}
        </h1>

        <p style={{ color: '#A7B0C0', maxWidth: 480, fontSize: 16 }}>
          Track your peptide journey, monitor your wellness metrics, and optimize your protocol.
        </p>
      </div>
    </div>
  );
}