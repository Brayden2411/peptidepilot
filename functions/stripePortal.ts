import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let return_url = null;
    try {
      const body = await req.json();
      return_url = body?.return_url || null;
    } catch (_) {}

    console.log('stripePortal called for user:', user.email);

    // Use asServiceRole to bypass entity-level permission filters
    const byEmail = await base44.asServiceRole.entities.Subscription.filter({ user_email: user.email });
    const byCreator = await base44.asServiceRole.entities.Subscription.filter({ created_by: user.email });

    // Deduplicate
    const seen = new Set();
    const userSubs = [...byEmail, ...byCreator].filter(s => {
      if (seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });

    console.log('User subscriptions found:', userSubs.length);

    // Pick best subscription: active with customer ID first
    const subscription =
      userSubs.find(s => s.stripe_customer_id && s.status === 'active') ||
      userSubs.find(s => s.stripe_customer_id);

    if (!subscription?.stripe_customer_id) {
      console.error('No stripe_customer_id found for', user.email, '| subs found:', userSubs.length);
      return Response.json({ error: 'No active subscription found. Please upgrade to Premium first.' }, { status: 404 });
    }

    console.log('Creating billing portal for customer:', subscription.stripe_customer_id);

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      return_url: return_url || `${req.headers.get('origin') || ''}/`
    });

    return Response.json({ url: portalSession.url });
  } catch (error) {
    console.error('Stripe portal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});