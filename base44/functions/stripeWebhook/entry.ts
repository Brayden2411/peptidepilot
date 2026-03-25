import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

async function getEmailFromCustomer(customerId) {
  try {
    const customer = await stripe.customers.retrieve(customerId);
    return customer.email;
  } catch (e) {
    console.error('Failed to retrieve customer:', e.message);
    return null;
  }
}

async function upsertSubscription(base44, userEmail, subData) {
  // Look up by user_email field first, then by created_by
  const byEmail = await base44.asServiceRole.entities.Subscription.filter({ user_email: userEmail });
  const byCreator = await base44.asServiceRole.entities.Subscription.filter({ created_by: userEmail });

  const seen = new Set();
  const existing = [...byEmail, ...byCreator].filter(s => {
    if (seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });

  if (existing.length > 0) {
    await base44.asServiceRole.entities.Subscription.update(existing[0].id, subData);
    console.log(`Subscription updated for ${userEmail}:`, JSON.stringify(subData));
  } else {
    await base44.asServiceRole.entities.Subscription.create({ ...subData, user_email: userEmail });
    console.log(`Subscription created for ${userEmail}:`, JSON.stringify(subData));
  }
}

async function findEmailForSubscription(base44, stripeSubId, stripeCustomerId) {
  // 1. Try to find by stripe_subscription_id in DB
  if (stripeSubId) {
    const bySubId = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: stripeSubId });
    if (bySubId.length > 0 && bySubId[0].user_email) return bySubId[0].user_email;
    if (bySubId.length > 0 && bySubId[0].created_by) return bySubId[0].created_by;
  }

  // 2. Try to find by stripe_customer_id in DB
  if (stripeCustomerId) {
    const byCust = await base44.asServiceRole.entities.Subscription.filter({ stripe_customer_id: stripeCustomerId });
    if (byCust.length > 0 && byCust[0].user_email) return byCust[0].user_email;
    if (byCust.length > 0 && byCust[0].created_by) return byCust[0].created_by;
  }

  // 3. Fallback: fetch from Stripe customer object
  if (stripeCustomerId) {
    return await getEmailFromCustomer(stripeCustomerId);
  }

  return null;
}

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  const sig = req.headers.get('stripe-signature');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  const body = await req.text();

  if (!webhookSecret) {
    console.error('STRIPE_WEBHOOK_SECRET not set');
    return Response.json({ error: 'Webhook secret not configured' }, { status: 500 });
  }

  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return Response.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  console.log('Webhook event received:', event.type);

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;

      let userEmail = session.metadata?.user_email || session.customer_email;
      if (!userEmail && session.customer) {
        userEmail = await getEmailFromCustomer(session.customer);
      }

      console.log('checkout.session.completed — user:', userEmail, 'session:', session.id);

      if (!userEmail) {
        console.error('No user email found in session', session.id);
        return Response.json({ received: true });
      }

      const stripeCustomerId = session.customer;
      const stripeSubscriptionId = session.subscription;

      let periodEnd = null;
      let periodEndTs = null;
      if (stripeSubscriptionId) {
        const sub = await stripe.subscriptions.retrieve(stripeSubscriptionId);
        periodEndTs = sub.current_period_end;
        periodEnd = new Date(periodEndTs * 1000).toISOString().split('T')[0];
      }

      await upsertSubscription(base44, userEmail, {
        plan: 'premium',
        status: 'active',
        start_date: new Date().toISOString().split('T')[0],
        end_date: periodEnd,
        stripe_period_end: periodEndTs,
        stripe_customer_id: stripeCustomerId,
        stripe_subscription_id: stripeSubscriptionId,
        features: ['ai_insights', 'analytics', 'education', 'priority_updates', 'integrations']
      });
    }

    if (event.type === 'customer.subscription.updated') {
      const sub = event.data.object;
      const userEmail = await findEmailForSubscription(base44, sub.id, sub.customer);
      const canceledStatuses = ['canceled', 'cancelled', 'incomplete_expired', 'unpaid'];
      const isActive = sub.status === 'active' || sub.status === 'trialing';
      const isCanceled = canceledStatuses.includes(sub.status);

      console.log('customer.subscription.updated — user:', userEmail, 'status:', sub.status);

      if (userEmail) {
        if (isCanceled) {
          await upsertSubscription(base44, userEmail, {
            plan: 'free',
            status: 'cancelled',
            stripe_customer_id: sub.customer,
            stripe_subscription_id: sub.id
          });
          console.log(`Premium REMOVED for ${userEmail} — subscription status: ${sub.status}`);
        } else {
          await upsertSubscription(base44, userEmail, {
            plan: 'premium',
            status: 'active',
            end_date: new Date(sub.current_period_end * 1000).toISOString().split('T')[0],
            stripe_period_end: sub.current_period_end,
            stripe_customer_id: sub.customer,
            stripe_subscription_id: sub.id
          });
        }
      }
    }

    if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object;
      const userEmail = await findEmailForSubscription(base44, sub.id, sub.customer);

      console.log('customer.subscription.deleted — user:', userEmail);

      if (userEmail) {
        const cancelData = { plan: 'free', status: 'cancelled' };
        const byEmail = await base44.asServiceRole.entities.Subscription.filter({ user_email: userEmail });
        for (const s of byEmail) {
          await base44.asServiceRole.entities.Subscription.update(s.id, cancelData);
        }
        const byCreator = await base44.asServiceRole.entities.Subscription.filter({ created_by: userEmail });
        for (const s of byCreator) {
          if (s.status !== 'cancelled') {
            await base44.asServiceRole.entities.Subscription.update(s.id, cancelData);
          }
        }
        console.log(`Premium REMOVED (deleted event) for ${userEmail}`);
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});