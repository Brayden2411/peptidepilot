import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { session_id } = await req.json();
    if (!session_id) return Response.json({ error: 'Missing session_id' }, { status: 400 });

    const session = await stripe.checkout.sessions.retrieve(session_id, {
      expand: ['subscription']
    });

    if (session.payment_status !== 'paid' && session.subscription?.status !== 'active' && session.subscription?.status !== 'trialing') {
      return Response.json({ active: false });
    }

    const sub = session.subscription;
    const subData = {
      plan: 'premium',
      status: 'active',
      start_date: new Date().toISOString().split('T')[0],
      end_date: sub ? new Date(sub.current_period_end * 1000).toISOString().split('T')[0] : null,
      stripe_customer_id: session.customer,
      stripe_subscription_id: sub?.id || null,
      features: ['ai_insights', 'analytics', 'education', 'priority_updates', 'integrations']
    };

    const existingSubs = await base44.asServiceRole.entities.Subscription.filter({ created_by: user.email });
    if (existingSubs.length > 0) {
      await base44.asServiceRole.entities.Subscription.update(existingSubs[0].id, subData);
    } else {
      await base44.asServiceRole.entities.Subscription.create({ ...subData, created_by: user.email });
    }

    console.log(`Session verified and subscription activated for ${user.email}`);
    return Response.json({ active: true });
  } catch (error) {
    console.error('Verify session error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});