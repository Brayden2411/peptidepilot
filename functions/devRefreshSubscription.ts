import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Find subscription record
    const [byEmail, byCreator] = await Promise.all([
      base44.asServiceRole.entities.Subscription.filter({ user_email: user.email }),
      base44.asServiceRole.entities.Subscription.filter({ created_by: user.email })
    ]);
    const all = [...byEmail, ...byCreator];
    const seen = new Set();
    const subs = all.filter(s => { if (seen.has(s.id)) return false; seen.add(s.id); return true; });
    const sub = subs[0];

    if (!sub) {
      return Response.json({ success: false, message: 'No subscription record found for this user.' });
    }

    if (!sub.stripe_subscription_id) {
      return Response.json({
        success: false,
        message: 'No stripe_subscription_id on record. Cannot refresh from Stripe.',
        local_record: sub
      });
    }

    // Fetch live data from Stripe
    const stripeSub = await stripe.subscriptions.retrieve(sub.stripe_subscription_id, {
      expand: ['items.data.price', 'customer']
    });

    const stripe_period_end = stripeSub.current_period_end;
    const plan_type = stripeSub.items?.data?.[0]?.price?.recurring?.interval || null;
    const status = stripeSub.status;

    // Update local record to match Stripe
    await base44.asServiceRole.entities.Subscription.update(sub.id, {
      stripe_period_end,
      end_date: new Date(stripe_period_end * 1000).toISOString().split('T')[0],
      status: status === 'active' ? 'active' : 'cancelled'
    });

    console.log(`Refreshed subscription for ${user.email}: status=${status}, interval=${plan_type}, period_end=${stripe_period_end}`);

    return Response.json({
      success: true,
      local_record: sub,
      stripe_data: {
        id: stripeSub.id,
        status: stripeSub.status,
        plan_type,
        current_period_end: stripe_period_end,
        current_period_end_date: new Date(stripe_period_end * 1000).toISOString(),
        cancel_at_period_end: stripeSub.cancel_at_period_end,
        price_id: stripeSub.items?.data?.[0]?.price?.id,
        amount: stripeSub.items?.data?.[0]?.price?.unit_amount,
        currency: stripeSub.items?.data?.[0]?.price?.currency,
      }
    });
  } catch (error) {
    console.error('devRefreshSubscription error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});