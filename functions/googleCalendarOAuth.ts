import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';

const CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
const CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET');

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  let body = {};
  try {
    body = await req.json();
  } catch {}

  const action = body.action;

  // ── GET AUTH URL: return the Google OAuth URL for the frontend to navigate to ──
  if (action === 'get_auth_url') {
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const redirectUri = body.redirect_uri;
    const state = btoa(JSON.stringify({
      user_email: user.email,
      redirect: body.redirect || '/Schedule',
    }));

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'https://www.googleapis.com/auth/calendar.events');
    authUrl.searchParams.set('access_type', 'offline');
    authUrl.searchParams.set('prompt', 'consent');
    authUrl.searchParams.set('state', state);

    return Response.json({ auth_url: authUrl.toString() });
  }

  // ── EXCHANGE CODE: called after Google redirects back with a code ──
  if (action === 'exchange_code') {
    const { code, redirect_uri, state: stateParam } = body;
    if (!code || !redirect_uri) {
      return Response.json({ error: 'Missing code or redirect_uri' }, { status: 400 });
    }

    let stateData = {};
    try {
      stateData = JSON.parse(atob(stateParam || ''));
    } catch {}

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      console.error('Token exchange failed:', tokenData);
      return Response.json({ error: 'Token exchange failed', details: tokenData }, { status: 500 });
    }

    const user_email = stateData.user_email;
    if (!user_email) return Response.json({ error: 'Missing user email in state' }, { status: 400 });

    // Delete existing tokens for this user
    const existing = await base44.asServiceRole.entities.GoogleCalendarToken.filter({ user_email });
    for (const t of existing) {
      await base44.asServiceRole.entities.GoogleCalendarToken.delete(t.id);
    }

    await base44.asServiceRole.entities.GoogleCalendarToken.create({
      user_email,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || '',
      expires_at: Date.now() + (tokenData.expires_in || 3600) * 1000,
      calendar_id: 'primary',
    });

    return Response.json({ status: 'ok', redirect: stateData.redirect || '/Schedule' });
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 });
});