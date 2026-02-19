import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const sig = req.headers.get('stripe-signature');
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    const body = await req.text();

    if (!webhookSecret) {
      console.error('STRIPE_WEBHOOK_SECRET is not set');
      return Response.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    const event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);

    if (event.type === 'checkout.session.completed' || event.type === 'customer.subscription.created') {
      // For subscription.created we resolve the email via customer
      if (event.type === 'customer.subscription.created') {
        const stripeSubscription = event.data.object;
        const customer = await stripe.customers.retrieve(stripeSubscription.customer);
        const userEmail = customer.email;
        if (userEmail) {
          const existingSubs = await base44.asServiceRole.entities.Subscription.filter({ created_by: userEmail });
          const subData = {
            plan: 'premium',
            status: stripeSubscription.status === 'active' ? 'active' : 'trial',
            start_date: new Date().toISOString().split('T')[0],
            end_date: new Date(stripeSubscription.current_period_end * 1000).toISOString().split('T')[0],
            stripe_customer_id: stripeSubscription.customer,
            stripe_subscription_id: stripeSubscription.id,
            features: ['ai_insights', 'analytics', 'education', 'priority_updates', 'integrations']
          };
          if (existingSubs.length > 0) {
            await base44.asServiceRole.entities.Subscription.update(existingSubs[0].id, subData);
          } else {
            await base44.asServiceRole.entities.Subscription.create({ ...subData, created_by: userEmail });
          }
          console.log(`Subscription created for ${userEmail}`);
        }
        return Response.json({ received: true });
      }
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const userEmail = session.metadata?.user_email;
      const plan = session.metadata?.plan || 'premium';
      const stripeCustomerId = session.customer;
      const stripeSubscriptionId = session.subscription;

      if (userEmail) {
        const existingSubs = await base44.asServiceRole.entities.Subscription.filter({ created_by: userEmail });

        const startDate = new Date().toISOString().split('T')[0];
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 1);

        const subData = {
          plan,
          status: 'active',
          start_date: startDate,
          end_date: endDate.toISOString().split('T')[0],
          stripe_customer_id: stripeCustomerId,
          stripe_subscription_id: stripeSubscriptionId,
          features: ['ai_insights', 'analytics', 'education', 'priority_updates', 'integrations']
        };

        if (existingSubs.length > 0) {
          await base44.asServiceRole.entities.Subscription.update(existingSubs[0].id, subData);
        } else {
          await base44.asServiceRole.entities.Subscription.create({ ...subData, created_by: userEmail });
        }
        console.log(`Subscription activated for ${userEmail} - plan: ${plan}, customer: ${stripeCustomerId}`);
      }
    }

    if (event.type === 'customer.subscription.updated') {
      const stripeSubscription = event.data.object;
      const stripeSubscriptionId = stripeSubscription.id;
      const currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000).toISOString().split('T')[0];
      const newStatus = stripeSubscription.status === 'active' ? 'active' : 'cancelled';

      // Find sub by stripe_subscription_id
      const allSubs = await base44.asServiceRole.entities.Subscription.list();
      const matchingSub = allSubs.find(s => s.stripe_subscription_id === stripeSubscriptionId);
      if (matchingSub) {
        await base44.asServiceRole.entities.Subscription.update(matchingSub.id, {
          status: newStatus,
          end_date: currentPeriodEnd
        });
        console.log(`Subscription updated: ${stripeSubscriptionId} -> ${newStatus}`);
      }
    }

    if (event.type === 'customer.subscription.deleted') {
      const stripeSubscription = event.data.object;
      const stripeSubscriptionId = stripeSubscription.id;

      const allSubs = await base44.asServiceRole.entities.Subscription.list();
      const matchingSub = allSubs.find(s => s.stripe_subscription_id === stripeSubscriptionId);
      if (matchingSub) {
        await base44.asServiceRole.entities.Subscription.update(matchingSub.id, { status: 'cancelled' });
        console.log(`Subscription cancelled: ${stripeSubscriptionId}`);
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
});