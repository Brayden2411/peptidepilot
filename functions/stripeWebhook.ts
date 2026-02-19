import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

async function upsertSubscription(base44, userEmail, subData) {
  // Look up by user_email field (not created_by, since webhook runs as service)
  const existing = await base44.asServiceRole.entities.Subscription.filter({ user_email: userEmail });
  if (existing.length > 0) {
    await base44.asServiceRole.entities.Subscription.update(existing[0].id, subData);
    console.log(`Subscription updated for ${userEmail}`);
  } else {
    await base44.asServiceRole.entities.Subscription.create({ ...subData, user_email: userEmail });
    console.log(`Subscription created for ${userEmail}`);
  }
}

async function getEmailFromCustomer(customerId) {
  try {
    const customer = await stripe.customers.retrieve(customerId);
    return customer.email;
  } catch (e) {
    console.error('Failed to retrieve customer:', e.message);
    return null;
  }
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
      const userEmail = sub.metadata?.user_email || await getEmailFromCustomer(sub.customer);
      const canceledStatuses = ['canceled', 'cancelled', 'incomplete_expired', 'unpaid', 'past_due'];
      const isActive = sub.status === 'active' || sub.status === 'trialing';
      const isCanceled = canceledStatuses.includes(sub.status);

      console.log('customer.subscription.updated — user:', userEmail, 'status:', sub.status);

      if (userEmail) {
        const updateData = isCanceled
          ? {
              plan: 'free',
              status: 'cancelled',
              stripe_customer_id: sub.customer,
              stripe_subscription_id: sub.id
            }
          : {
              plan: 'premium',
              status: 'active',
              end_date: new Date(sub.current_period_end * 1000).toISOString().split('T')[0],
              stripe_period_end: sub.current_period_end,
              stripe_customer_id: sub.customer,
              stripe_subscription_id: sub.id
            };

        await upsertSubscription(base44, userEmail, updateData);
        console.log(`Subscription ${isCanceled ? 'cancelled (plan → free)' : 'updated (active)'} for ${userEmail}`);
      }
    }

    if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object;
      const userEmail = sub.metadata?.user_email || await getEmailFromCustomer(sub.customer);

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
        console.log(`All subscriptions set to plan:free, status:cancelled for ${userEmail}`);
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});