import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const sig = req.headers.get('stripe-signature');
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    const body = await req.text();

    let event;
    if (webhookSecret) {
      event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
    } else {
      event = JSON.parse(body);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const userEmail = session.metadata?.user_email;
      const plan = session.metadata?.plan;

      if (userEmail && plan) {
        const existingSubs = await base44.asServiceRole.entities.Subscription.filter({ created_by: userEmail });

        const startDate = new Date().toISOString().split('T')[0];
        const endDate = new Date();
        if (plan === 'premium_annual') {
          endDate.setFullYear(endDate.getFullYear() + 1);
        } else {
          endDate.setMonth(endDate.getMonth() + 1);
        }

        const subData = {
          plan,
          status: 'active',
          start_date: startDate,
          end_date: endDate.toISOString().split('T')[0],
          features: ['ai_insights', 'analytics', 'education', 'priority_updates', 'integrations']
        };

        if (existingSubs.length > 0) {
          await base44.asServiceRole.entities.Subscription.update(existingSubs[0].id, subData);
        } else {
          await base44.asServiceRole.entities.Subscription.create({ ...subData, created_by: userEmail });
        }
        console.log(`Subscription activated for ${userEmail} - plan: ${plan}`);
      }
    }

    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object;
      const customerEmail = subscription.customer_email;
      if (customerEmail) {
        const subs = await base44.asServiceRole.entities.Subscription.filter({ created_by: customerEmail });
        if (subs.length > 0) {
          await base44.asServiceRole.entities.Subscription.update(subs[0].id, { status: 'cancelled' });
          console.log(`Subscription cancelled for ${customerEmail}`);
        }
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
});