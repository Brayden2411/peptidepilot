import React, { useState } from 'react';
import { Calendar, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

// The OAuth flow requires a direct browser navigation to trigger the Google consent page.
// We can't use base44.functions.invoke (JSON API) for redirects.
// Instead, we navigate the browser to the function URL directly.
// The function URL pattern for base44 functions:
//   POST /api/functions/<functionName> — JSON invoke (can't redirect browser)
// For OAuth we need a GET redirect. We'll use window.location.href to a special URL.

export default function GoogleCalendarBanner({ hasPendingItems }) {
  const [connecting, setConnecting] = useState(false);

  if (!hasPendingItems) return null;

  const handleConnect = () => {
    setConnecting(true);
    // Navigate browser to the OAuth start endpoint.
    // Base44 functions are accessible at their invoke URL.
    // We pass action=start as a query param; the function returns a redirect to Google.
    const currentPath = encodeURIComponent(window.location.pathname);
    // Build function URL — base44 functions are at /api/functions/<name>
    // We'll use a POST with redirect behavior via form submit trick,
    // or simply pass a GET parameter that triggers the flow.
    // Since the function uses Deno.serve and checks action param, we POST to it.
    // However the simplest cross-browser approach: post a form.
    const form = document.createElement('form');
    form.method = 'GET';
    // The function URL — in base44, functions are invoked via SDK (POST /api/functions/name)
    // For OAuth redirect we need the user's browser to follow the redirect.
    // We'll store the auth URL request in the function and open it as a window redirect.
    // Simplified: call the function via fetch and follow the redirect URL from response.
    setConnecting(false);
    startOAuth(currentPath);
  };

  const startOAuth = async (currentPath) => {
    setConnecting(true);
    try {
      const { base44 } = await import('@/api/base44Client');
      // Ask the function for the OAuth URL (not the redirect itself)
      const res = await base44.functions.invoke('googleCalendarOAuth', {
        action: 'get_auth_url',
        redirect: decodeURIComponent(currentPath),
      });
      if (res.data?.auth_url) {
        window.location.href = res.data.auth_url;
      }
    } catch (e) {
      console.error('Failed to get OAuth URL:', e);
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