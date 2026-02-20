import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Find all subscription records for this user
    const [byEmail, byCreator] = await Promise.all([
      base44.asServiceRole.entities.Subscription.filter({ user_email: user.email }),
      base44.asServiceRole.entities.Subscription.filter({ created_by: user.email })
    ]);
    const all = [...byEmail, ...byCreator];
    const seen = new Set();
    const subs = all.filter(s => { if (seen.has(s.id)) return false; seen.add(s.id); return true; });

    const stripeActions = [];

    for (const sub of subs) {
      // Cancel the Stripe subscription if it exists
      if (sub.stripe_subscription_id) {
        try {
          await stripe.subscriptions.cancel(sub.stripe_subscription_id);
          console.log('Cancelled Stripe subscription:', sub.stripe_subscription_id);
        } catch (e) {
          console.warn('Could not cancel Stripe subscription (may already be gone):', e.message);
        }
        stripeActions.push(sub.stripe_subscription_id);
      }

      // Delete the local subscription record entirely
      try {
        await base44.asServiceRole.entities.Subscription.delete(sub.id);
        console.log('Deleted local subscription record:', sub.id);
      } catch (e) {
        console.warn('Could not delete local subscription:', e.message);
      }
    }

    console.log(`Reset complete for user: ${user.email}. Stripe subs cancelled: ${stripeActions.length}`);

    return Response.json({
      success: true,
      message: `Subscription reset complete. Cancelled ${stripeActions.length} Stripe subscription(s) and removed ${subs.length} local record(s).`,
      user: user.email
    });
  } catch (error) {
    console.error('devResetSubscription error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});