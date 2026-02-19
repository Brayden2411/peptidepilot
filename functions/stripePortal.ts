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

    const { return_url } = await req.json();

    console.log('stripePortal called for user:', user.email);

    // List ALL subscriptions and filter in-memory to avoid field mapping issues
    const allSubs = await base44.asServiceRole.entities.Subscription.list();
    console.log('Total subscriptions in DB:', allSubs.length);

    const userSubs = allSubs.filter(s =>
      s.user_email === user.email ||
      s.created_by === user.email
    );
    console.log('User subscriptions found:', userSubs.length);
    userSubs.forEach(s => console.log('  Sub:', s.id, '| customer:', s.stripe_customer_id, '| status:', s.status, '| user_email:', s.user_email));

    const subscription = userSubs.find(s => s.stripe_customer_id && s.status === 'active')
      || userSubs.find(s => s.stripe_customer_id);

    if (!subscription?.stripe_customer_id) {
      console.error('No stripe_customer_id found for', user.email);
      return Response.json({ error: 'No Stripe customer found. Please contact support.' }, { status: 404 });
    }

    console.log('Creating portal session for customer:', subscription.stripe_customer_id);

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      return_url: return_url || `${req.headers.get('origin') || 'https://app.base44.com'}/`
    });

    console.log('Portal session created:', portalSession.id);
    return Response.json({ url: portalSession.url });
  } catch (error) {
    console.error('Stripe portal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});