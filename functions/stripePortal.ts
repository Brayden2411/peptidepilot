import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let return_url;
    try {
      const body = await req.json();
      return_url = body.return_url;
    } catch (_) {
      return_url = null;
    }

    // Find the subscription using service role to ensure full access
    const [byEmail, byCreator] = await Promise.all([
      base44.asServiceRole.entities.Subscription.filter({ user_email: user.email }),
      base44.asServiceRole.entities.Subscription.filter({ created_by: user.email })
    ]);
    const all = [...byEmail, ...byCreator];
    const seen = new Set();
    const subs = all.filter(s => { if (seen.has(s.id)) return false; seen.add(s.id); return true; });

    console.log('Found subscriptions for', user.email, ':', JSON.stringify(subs.map(s => ({ id: s.id, stripe_customer_id: s.stripe_customer_id, status: s.status }))));

    const subscription = subs.find(s => s.stripe_customer_id);
    if (!subscription?.stripe_customer_id) {
      console.error('No stripe_customer_id found for user:', user.email, 'Total subs found:', subs.length);
      return Response.json({ error: 'No Stripe customer found. Please contact support.' }, { status: 404 });
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      return_url: return_url || `${req.headers.get('origin')}/`
    });

    console.log('Portal session created for:', user.email);
    return Response.json({ url: portalSession.url });
  } catch (error) {
    console.error('Stripe portal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});