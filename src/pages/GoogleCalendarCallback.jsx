import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

export default function GoogleCalendarCallback() {
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [message, setMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const error = params.get('error');

    if (error) {
      setStatus('error');
      setMessage('Google authorization was denied.');
      return;
    }

    if (!code) {
      setStatus('error');
      setMessage('No authorization code received.');
      return;
    }

    const redirectUri = window.location.origin + window.location.pathname;

    const exchange = async () => {
      try {
        const res = await base44.functions.invoke('googleCalendarOAuth', {
          action: 'exchange_code',
          code,
          redirect_uri: redirectUri,
          state,
        });

        if (res.data?.status === 'ok') {
          // Now trigger full sync
          try {
            await base44.functions.invoke('googleCalendarSync', { action: 'full_sync' });
          } catch (e) {
            console.error('Full sync error:', e);
          }
          setStatus('success');
          setMessage('Google Calendar connected! Redirecting...');
          const redirect = res.data?.redirect || '/Schedule';
          setTimeout(() => {
            window.location.href = redirect + '?gcal_connected=1';
          }, 1500);
        } else {
          setStatus('error');
          setMessage(res.data?.error || 'Something went wrong.');
        }
      } catch (e) {
        console.error('Exchange error:', e);
        setStatus('error');
        setMessage('Failed to complete authorization.');
      }
    };

    exchange();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 flex flex-col items-center gap-4 max-w-sm w-full mx-4">
        {status === 'loading' && (
          <>
            <Loader2 className="w-10 h-10 text-indigo-400 animate-spin" />
            <p className="text-slate-300 font-medium text-center">Connecting Google Calendar...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle className="w-10 h-10 text-emerald-400" />
            <p className="text-slate-200 font-semibold text-center">{message}</p>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="w-10 h-10 text-red-400" />
            <p className="text-slate-200 font-semibold text-center">{message}</p>
            <a href="/Schedule" className="text-indigo-400 text-sm hover:text-indigo-300">
              Back to Schedule
            </a>
          </>
        )}
      </div>
    </div>
  );
}