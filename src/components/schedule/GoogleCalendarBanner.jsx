import React, { useState } from 'react';
import { Calendar, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';

export default function GoogleCalendarBanner({ onConnected }) {
  const [connecting, setConnecting] = useState(false);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      // Get the OAuth function URL and redirect
      // We invoke the function with action=start which will redirect to Google
      const functionBaseUrl = await getFunctionUrl();
      window.location.href = functionBaseUrl;
    } catch (e) {
      console.error('Failed to start OAuth:', e);
      setConnecting(false);
    }
  };

  const getFunctionUrl = async () => {
    // Invoke the function to get a redirect URL
    // Since the function redirects, we need to open it directly
    // We build the URL using the SDK's function endpoint
    const appId = import.meta.env.VITE_APP_ID || window.__BASE44_APP_ID__;
    // Use the base44 functions invoke URL pattern
    const res = await fetch(`/api/functions/googleCalendarOAuth?action=start`, {
      headers: { Authorization: `Bearer ${await getToken()}` }
    });
    return res.url;
  };

  const handleDirectConnect = async () => {
    setConnecting(true);
    try {
      // Build the OAuth start URL - we need to navigate the user there
      // The function handles the redirect, so we open it in same tab
      const currentPath = window.location.pathname + window.location.search;
      const redirectParam = encodeURIComponent(window.location.origin + currentPath);

      // Use base44 functions URL — navigate directly to trigger OAuth redirect
      // Get function URL via a HEAD request or use the invoke pattern
      const response = await base44.functions.invoke('googleCalendarOAuth', { action: 'get_url', redirect: currentPath });
      if (response.data?.auth_url) {
        window.location.href = response.data.auth_url;
      }
    } catch (e) {
      console.error('OAuth start failed:', e);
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
        onClick={handleDirectConnect}
        disabled={connecting}
        className="rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold shrink-0"
      >
        {connecting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Connect Calendar'}
      </Button>
    </div>
  );
}