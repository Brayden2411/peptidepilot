import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Find subscription record for this user
    const [byEmail, byCreator] = await Promise.all([
      base44.entities.Subscription.filter({ user_email: user.email }),
      base44.entities.Subscription.filter({ created_by: user.email })
    ]);
    const all = [...byEmail, ...byCreator];
    const seen = new Set();
    const subs = all.filter(s => { if (seen.has(s.id)) return false; seen.add(s.id); return true; });

    const sub = subs[0];
    if (!sub) {
      return Response.json({ subscription: null, stripe_period_end: null });
    }
    if (!sub.stripe_subscription_id) {
      // Dev/manual subscription — trust the stored stripe_period_end directly
      return Response.json({ subscription: sub, stripe_period_end: sub.stripe_period_end || null, plan_type: 'month' });
    }

    // Fetch live data from Stripe
    let stripe_period_end = null;
    let plan_type = null;
    try {
      const stripeSub = await stripe.subscriptions.retrieve(sub.stripe_subscription_id, {
        expand: ['items.data.price']
      });
      stripe_period_end = stripeSub.current_period_end;
      plan_type = stripeSub.items?.data?.[0]?.price?.recurring?.interval || null;

      // Keep DB in sync if it diverges
      if (sub.stripe_period_end !== stripe_period_end) {
        await base44.asServiceRole.entities.Subscription.update(sub.id, {
          stripe_period_end,
          end_date: new Date(stripe_period_end * 1000).toISOString().split('T')[0]
        });
      }
    } catch (e) {
      console.error('Failed to fetch Stripe subscription:', e.message);
      stripe_period_end = sub.stripe_period_end || null;
    }

    return Response.json({ subscription: sub, stripe_period_end, plan_type });
  } catch (error) {
    console.error('getSubscriptionStatus error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});