import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    // Read body first before SDK consumes the request stream
    let return_url = null;
    let bodyText = '';
    try {
      bodyText = await req.text();
      if (bodyText) {
        const body = JSON.parse(bodyText);
        return_url = body.return_url || null;
      }
    } catch (_) {}

    // Create a new Request with the same body for the SDK
    const clonedReq = new Request(req.url, {
      method: req.method,
      headers: req.headers,
      body: bodyText || null
    });

    const base44 = createClientFromRequest(clonedReq);
    const user = await base44.auth.me();
    if (!user) {
      console.error('Unauthorized - no user');
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('stripePortal called for user:', user.email);

    // Find subscription by user_email (set by webhook) or created_by (legacy)
    const [byEmail, byCreator] = await Promise.all([
      base44.asServiceRole.entities.Subscription.filter({ user_email: user.email }),
      base44.asServiceRole.entities.Subscription.filter({ created_by: user.email })
    ]);

    const all = [...byEmail, ...byCreator];
    const seen = new Set();
    const subs = all.filter(s => { if (seen.has(s.id)) return false; seen.add(s.id); return true; });

    console.log('Found', subs.length, 'subscription(s) for', user.email);
    subs.forEach(s => console.log('  Sub:', s.id, '| customer:', s.stripe_customer_id, '| status:', s.status));

    // Prefer active subscription with stripe_customer_id
    const subscription = subs.find(s => s.stripe_customer_id && s.status === 'active')
      || subs.find(s => s.stripe_customer_id);

    if (!subscription?.stripe_customer_id) {
      console.error('No stripe_customer_id found. Total subs:', subs.length);
      return Response.json({ error: 'No Stripe customer found. Please contact support.' }, { status: 404 });
    }

    console.log('Creating portal for customer:', subscription.stripe_customer_id);

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      return_url: return_url || 'https://app.base44.com'
    });

    console.log('Portal session created for:', user.email);
    return Response.json({ url: portalSession.url });
  } catch (error) {
    console.error('Stripe portal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});