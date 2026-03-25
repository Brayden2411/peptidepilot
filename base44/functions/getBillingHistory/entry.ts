import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Find stripe_customer_id from subscription records
    const [byEmail, byCreator] = await Promise.all([
      base44.asServiceRole.entities.Subscription.filter({ user_email: user.email }),
      base44.asServiceRole.entities.Subscription.filter({ created_by: user.email })
    ]);
    const seen = new Set();
    const subs = [...byEmail, ...byCreator].filter(s => {
      if (seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });

    const sub = subs.find(s => s.stripe_customer_id);
    if (!sub?.stripe_customer_id) {
      return Response.json({ invoices: [] });
    }

    const invoiceList = await stripe.invoices.list({
      customer: sub.stripe_customer_id,
      limit: 5
    });

    const invoices = invoiceList.data.map(inv => ({
      id: inv.id,
      date: inv.created,
      amount: inv.amount_paid / 100,
      currency: inv.currency,
      status: inv.status,
      pdf: inv.invoice_pdf
    }));

    return Response.json({ invoices });
  } catch (error) {
    console.error('getBillingHistory error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});