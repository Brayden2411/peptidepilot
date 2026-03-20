import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';

const CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
const CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET');

// The redirect URI must match what you registered in Google Cloud Console.
// It should be the URL of this function endpoint.
const getRedirectUri = (req) => {
  const url = new URL(req.url);
  return `${url.origin}${url.pathname}`;
};

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const action = url.searchParams.get('action');

  if (action === 'start') {
    // Step 1: Redirect user to Google OAuth consent screen
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const redirectUri = getRedirectUri(req);
    const state = btoa(JSON.stringify({ user_email: user.email, redirect: url.searchParams.get('redirect') || '/' }));

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'https://www.googleapis.com/auth/calendar.events');
    authUrl.searchParams.set('access_type', 'offline');
    authUrl.searchParams.set('prompt', 'consent');
    authUrl.searchParams.set('state', state);

    return Response.redirect(authUrl.toString(), 302);
  }

  if (action === 'callback' || url.searchParams.get('code')) {
    // Step 2: Exchange code for tokens
    const code = url.searchParams.get('code');
    const stateParam = url.searchParams.get('state');
    if (!code || !stateParam) {
      return new Response('Missing code or state', { status: 400 });
    }

    let stateData;
    try {
      stateData = JSON.parse(atob(stateParam));
    } catch {
      return new Response('Invalid state', { status: 400 });
    }

    const redirectUri = getRedirectUri(req);

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      console.error('Token exchange failed:', tokenData);
      return new Response('Token exchange failed', { status: 500 });
    }

    // Save tokens using service role
    const base44 = createClientFromRequest(req);

    // Delete any existing token for this user
    const existing = await base44.asServiceRole.entities.GoogleCalendarToken.filter({ user_email: stateData.user_email });
    for (const t of existing) {
      await base44.asServiceRole.entities.GoogleCalendarToken.delete(t.id);
    }

    await base44.asServiceRole.entities.GoogleCalendarToken.create({
      user_email: stateData.user_email,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || '',
      expires_at: Date.now() + (tokenData.expires_in || 3600) * 1000,
      calendar_id: 'primary',
    });

    // Redirect back to app and trigger initial sync
    const appUrl = stateData.redirect || '/';
    return Response.redirect(`${appUrl}?gcal_connected=1`, 302);
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 });
});