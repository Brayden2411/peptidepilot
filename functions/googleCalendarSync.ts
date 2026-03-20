import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';

// Helper: get a valid access token (refresh if expired)
async function getValidAccessToken(base44, tokenRecord) {
  const CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
  const CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET');

  if (Date.now() < tokenRecord.expires_at - 60000) {
    return tokenRecord.access_token;
  }

  // Refresh
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      refresh_token: tokenRecord.refresh_token,
      grant_type: 'refresh_token',
    }),
  });

  const data = await res.json();
  if (!data.access_token) {
    console.error('Token refresh failed:', data);
    throw new Error('Token refresh failed');
  }

  await base44.asServiceRole.entities.GoogleCalendarToken.update(tokenRecord.id, {
    access_token: data.access_token,
    expires_at: Date.now() + (data.expires_in || 3600) * 1000,
  });

  return data.access_token;
}

// Build a Google Calendar event body from a PeptideLog
function buildEventBody(log, cycleName) {
  const dateStr = log.date; // YYYY-MM-DD
  const time = log.time || '08:00';
  const [h, m] = time.split(':').map(Number);
  const startDt = new Date(`${dateStr}T${time}:00`);
  const endDt = new Date(startDt.getTime() + 30 * 60 * 1000); // 30 min duration

  const pad = (n) => String(n).padStart(2, '0');
  const toLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

  // Parse blend notes for display
  let description = '';
  const blendMatch = log.notes?.match(/^blend:([^|]+)\|(.+)$/);
  if (blendMatch) {
    const dosesPart = blendMatch[2];
    const entries = dosesPart.split(',').map(e => {
      const m = e.match(/^(.+):(\d+\.?\d*)(mcg|mg|IU)$/);
      return m ? `${m[1]}: ${m[2]}${m[3]}` : e;
    });
    description = `Blend doses:\n${entries.join('\n')}`;
  } else {
    description = `${log.dosage} ${log.unit || 'mcg'}`;
    if (log.notes) description += `\nNotes: ${log.notes}`;
  }

  return {
    summary: `💊 ${log.peptide_name}${cycleName ? ` (${cycleName})` : ''}`,
    description,
    start: { dateTime: toLocal(startDt), timeZone: 'UTC' },
    end: { dateTime: toLocal(endDt), timeZone: 'UTC' },
    colorId: '6', // sage green
    reminders: {
      useDefault: false,
      overrides: [{ method: 'popup', minutes: 30 }],
    },
  };
}

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { action, log_id, cycle_id, gcal_event_id } = body;

  // Get user token
  const tokens = await base44.asServiceRole.entities.GoogleCalendarToken.filter({ user_email: user.email });
  if (!tokens.length) return Response.json({ error: 'Not connected' }, { status: 400 });
  const tokenRecord = tokens[0];

  let accessToken;
  try {
    accessToken = await getValidAccessToken(base44, tokenRecord);
  } catch (e) {
    return Response.json({ error: 'Token refresh failed' }, { status: 401 });
  }

  const calendarId = tokenRecord.calendar_id || 'primary';
  const authHeader = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };

  // ── FULL SYNC: create events for all active scheduled logs ──
  if (action === 'full_sync') {
    const cycles = await base44.entities.PeptideCycle.filter({ created_by: user.email });
    const cycleMap = {};
    for (const c of cycles) cycleMap[c.id] = c;

    const logs = await base44.entities.PeptideLog.filter({ created_by: user.email, status: 'scheduled' });

    // Delete existing event map for this user
    const existingMaps = await base44.asServiceRole.entities.GCalEventMap.filter({ user_email: user.email });
    for (const m of existingMaps) {
      await base44.asServiceRole.entities.GCalEventMap.delete(m.id);
    }

    let created = 0;
    for (const log of logs) {
      const cycle = log.cycle_id ? cycleMap[log.cycle_id] : null;
      const eventBody = buildEventBody(log, cycle?.cycle_name || cycle?.peptide_name);

      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify(eventBody),
      });

      if (res.ok) {
        const event = await res.json();
        await base44.asServiceRole.entities.GCalEventMap.create({
          user_email: user.email,
          cycle_id: log.cycle_id || '',
          log_id: log.id,
          gcal_event_id: event.id,
        });
        created++;
      } else {
        const err = await res.json();
        console.error('Failed to create event:', err);
      }
    }

    return Response.json({ status: 'ok', created });
  }

  // ── CREATE: single log event ──
  if (action === 'create' && log_id) {
    const logs = await base44.entities.PeptideLog.filter({ id: log_id });
    const log = logs[0];
    if (!log) return Response.json({ error: 'Log not found' }, { status: 404 });

    const cycles = await base44.entities.PeptideCycle.filter({ id: log.cycle_id });
    const cycle = cycles[0];
    const eventBody = buildEventBody(log, cycle?.cycle_name || cycle?.peptide_name);

    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify(eventBody),
    });

    if (!res.ok) {
      const err = await res.json();
      console.error('Create event failed:', err);
      return Response.json({ error: 'Failed to create event' }, { status: 500 });
    }

    const event = await res.json();
    await base44.asServiceRole.entities.GCalEventMap.create({
      user_email: user.email,
      cycle_id: log.cycle_id || '',
      log_id: log.id,
      gcal_event_id: event.id,
    });

    return Response.json({ status: 'ok', gcal_event_id: event.id });
  }

  // ── UPDATE: update a single event ──
  if (action === 'update' && log_id && gcal_event_id) {
    const logs = await base44.entities.PeptideLog.filter({ id: log_id });
    const log = logs[0];
    if (!log) return Response.json({ error: 'Log not found' }, { status: 404 });

    const cycles = await base44.entities.PeptideCycle.filter({ id: log.cycle_id });
    const cycle = cycles[0];
    const eventBody = buildEventBody(log, cycle?.cycle_name || cycle?.peptide_name);

    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${gcal_event_id}`, {
      method: 'PUT',
      headers: authHeader,
      body: JSON.stringify(eventBody),
    });

    if (!res.ok) {
      const err = await res.json();
      console.error('Update event failed:', err);
      return Response.json({ error: 'Failed to update event' }, { status: 500 });
    }

    return Response.json({ status: 'ok' });
  }

  // ── DELETE: delete a single event ──
  if (action === 'delete' && gcal_event_id) {
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${gcal_event_id}`, {
      method: 'DELETE',
      headers: authHeader,
    });

    if (!res.ok && res.status !== 404 && res.status !== 410) {
      console.error('Delete event failed, status:', res.status);
      return Response.json({ error: 'Failed to delete event' }, { status: 500 });
    }

    // Remove from map
    if (log_id) {
      const maps = await base44.asServiceRole.entities.GCalEventMap.filter({ user_email: user.email, log_id });
      for (const m of maps) await base44.asServiceRole.entities.GCalEventMap.delete(m.id);
    }

    return Response.json({ status: 'ok' });
  }

  // ── DELETE BY CYCLE: delete all events for a cycle ──
  if (action === 'delete_cycle' && cycle_id) {
    const maps = await base44.asServiceRole.entities.GCalEventMap.filter({ user_email: user.email, cycle_id });
    for (const m of maps) {
      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${m.gcal_event_id}`, {
        method: 'DELETE',
        headers: authHeader,
      });
      if (res.ok || res.status === 404 || res.status === 410) {
        await base44.asServiceRole.entities.GCalEventMap.delete(m.id);
      }
    }
    return Response.json({ status: 'ok' });
  }

  // ── STATUS: check if user is connected ──
  if (action === 'status') {
    return Response.json({ connected: true, calendar_id: tokenRecord.calendar_id });
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 });
});