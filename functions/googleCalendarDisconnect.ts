import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  // Delete token
  const tokens = await base44.asServiceRole.entities.GoogleCalendarToken.filter({ user_email: user.email });
  for (const t of tokens) {
    await base44.asServiceRole.entities.GoogleCalendarToken.delete(t.id);
  }

  // Delete event maps
  const maps = await base44.asServiceRole.entities.GCalEventMap.filter({ user_email: user.email });
  for (const m of maps) {
    await base44.asServiceRole.entities.GCalEventMap.delete(m.id);
  }

  return Response.json({ status: 'ok' });
});