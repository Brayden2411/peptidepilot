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

    console.log('Verify session:', session.id, 'payment_status:', session.payment_status, 'sub status:', session.subscription?.status);

    const paid = session.payment_status === 'paid';
    const subActive = session.subscription?.status === 'active' || session.subscription?.status === 'trialing';

    if (!paid && !subActive) {
      console.log('Session not paid/active, skipping subscription update');
      return Response.json({ active: false });
    }

    const sub = session.subscription;
    const subData = {
      user_email: user.email,
      plan: 'premium',
      status: 'active',
      start_date: new Date().toISOString().split('T')[0],
      end_date: sub ? new Date(sub.current_period_end * 1000).toISOString().split('T')[0] : null,
      stripe_period_end: sub ? sub.current_period_end : null,
      stripe_customer_id: session.customer,
      stripe_subscription_id: sub?.id || null,
      features: ['ai_insights', 'analytics', 'education', 'priority_updates', 'integrations']
    };

    // Look up by user_email field
    const existing = await base44.asServiceRole.entities.Subscription.filter({ user_email: user.email });
    if (existing.length > 0) {
      await base44.asServiceRole.entities.Subscription.update(existing[0].id, subData);
    } else {
      await base44.asServiceRole.entities.Subscription.create(subData);
    }

    console.log(`Session verified — subscription activated for ${user.email}`);
    return Response.json({ active: true });
  } catch (error) {
    console.error('Verify session error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});