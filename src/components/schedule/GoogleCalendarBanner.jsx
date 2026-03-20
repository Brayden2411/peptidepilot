import React, { useState } from 'react';
import { Calendar, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';

export default function GoogleCalendarBanner({ hasPendingItems, connected }) {
  const [connecting, setConnecting] = useState(false);

  // Only show if there are pending scheduled items AND not yet connected
  if (!hasPendingItems || connected) return null;

  const handleConnect = async () => {
    setConnecting(true);
    try {
      // The redirect URI must be registered in Google Cloud Console
      // It points to our callback page
      const redirectUri = window.location.origin + '/GoogleCalendarCallback';
      const currentPath = window.location.pathname;

      const res = await base44.functions.invoke('googleCalendarOAuth', {
        action: 'get_auth_url',
        redirect_uri: redirectUri,
        redirect: currentPath,
      });

      if (res.data?.auth_url) {
        window.location.href = res.data.auth_url;
      } else {
        setConnecting(false);
      }
    } catch (e) {
      console.error('Failed to start OAuth:', e);
      setConnecting(false);
    }
  };

  return (
    <div className="mb-5 rounded-2xl p-4 flex items-center gap-4 border bg-indigo-950/20 border-indigo-800/40">
      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
        <Calendar className="w-5 h-5 text-indigo-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-indigo-300 text-sm">Sync your schedule to Google Calendar</p>
        <p className="text-xs text-slate-400 mt-0.5">Keep your peptide reminders in one place.</p>
      </div>
      <Button
        size="sm"
        onClick={handleConnect}
        disabled={connecting}
        className="rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold shrink-0"
      >
        {connecting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Connect Calendar'}
      </Button>
    </div>
  );
}