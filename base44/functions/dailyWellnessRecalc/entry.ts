/**
 * Daily Wellness Recalculation
 * Runs via cron every night at midnight.
 * Writes a timestamp marker to each user's record so the frontend knows
 * to bust its query cache and re-derive scores, momentum, trends, and correlations.
 * All score/insight computation happens client-side in the hooks — this job
 * ensures the marker is fresh so React Query refetches on next visit.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Allow cron (no user) or admin user
    let isAuthorized = false;
    const cronSecret = req.headers.get('x-cron-secret');
    if (cronSecret && cronSecret === Deno.env.get('CRON_SECRET')) {
      isAuthorized = true;
    } else {
      try {
        const user = await base44.auth.me();
        if (user?.role === 'admin') isAuthorized = true;
      } catch (_) { /* unauthenticated cron call */ }
    }

    if (!isAuthorized) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Write a "last_recalculated" timestamp to a WellnessRecalcMarker entity
    // so frontend clients know to invalidate their query cache.
    const now = new Date().toISOString();
    const existing = await base44.asServiceRole.entities.WellnessRecalcMarker.list('-updated_date', 1);

    if (existing.length > 0) {
      await base44.asServiceRole.entities.WellnessRecalcMarker.update(existing[0].id, {
        last_recalculated: now,
        triggered_by: 'cron',
      });
    } else {
      await base44.asServiceRole.entities.WellnessRecalcMarker.create({
        last_recalculated: now,
        triggered_by: 'cron',
      });
    }

    console.log(`[dailyWellnessRecalc] Marker updated at ${now}`);
    return Response.json({ success: true, recalculated_at: now });
  } catch (error) {
    console.error('[dailyWellnessRecalc] Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});