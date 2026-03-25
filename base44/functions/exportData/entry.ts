import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Fetch all user-owned data in parallel
    const [
      peptideLogsRaw,
      remindersRaw,
      subscriptionsRaw,
      subscriptionsByCreator
    ] = await Promise.all([
      base44.entities.PeptideLog.filter({ created_by: user.email }),
      base44.entities.Reminder.filter({ created_by: user.email }),
      base44.entities.Subscription.filter({ user_email: user.email }),
      base44.entities.Subscription.filter({ created_by: user.email })
    ]);

    // Deduplicate subscriptions
    const seen = new Set();
    const allSubs = [...subscriptionsRaw, ...subscriptionsByCreator].filter(s => {
      if (seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });
    const sub = allSubs[0] || null;

    // Fetch plan type from Stripe (no sensitive data returned)
    let planType = null;
    let renewalDate = null;
    if (sub?.stripe_subscription_id) {
      try {
        const stripeSub = await stripe.subscriptions.retrieve(sub.stripe_subscription_id, {
          expand: ['items.data.price']
        });
        const interval = stripeSub.items?.data?.[0]?.price?.recurring?.interval;
        planType = interval === 'month' ? 'Monthly' : interval === 'year' ? 'Annually' : null;
        renewalDate = stripeSub.current_period_end
          ? new Date(stripeSub.current_period_end * 1000).toISOString()
          : null;
      } catch (e) {
        console.warn('Could not fetch Stripe data for export:', e.message);
      }
    }

    const isPremium = sub?.status === 'active' &&
      (sub?.plan === 'premium' || sub?.plan === 'premium_annual');

    // Build export object — NO Stripe IDs, payment data, or sensitive fields
    const exportData = {
      userProfile: {
        id: user.id,
        name: user.full_name || '',
        email: user.email,
        accountCreatedAt: user.created_date ? new Date(user.created_date).toISOString() : null,
        premiumStatus: isPremium,
        subscription: sub ? {
          startDate: sub.start_date ? new Date(sub.start_date).toISOString() : null,
          renewalDate: renewalDate,
          cancellationDate: sub.end_date && !isPremium ? new Date(sub.end_date).toISOString() : null,
          planType: planType
        } : {
          startDate: null,
          renewalDate: null,
          cancellationDate: null,
          planType: null
        }
      },

      peptideLogs: peptideLogsRaw.map(log => ({
        id: log.id,
        peptideName: log.peptide_name || '',
        dosage: log.dosage != null ? String(log.dosage) : '',
        unit: log.unit || 'mcg',
        timestamp: log.date ? new Date(log.date).toISOString() : new Date(log.created_date).toISOString(),
        notes: log.notes || null,
        cycleId: log.cycle_id || null
      })),

      cycles: remindersRaw.map(r => ({
        id: r.id,
        cycleName: r.peptide_name || '',
        startDate: r.created_date ? new Date(r.created_date).toISOString() : null,
        endDate: null,
        completed: false,
        remindersEnabled: r.is_active === true
      })),

      notificationPreferences: {
        dailyReminders: true,
        peptideReminders: true,
        cycleReminders: isPremium
      },

      appearanceSettings: {
        theme: 'light',
        accentColor: null
      },

      appMetadata: {
        exportGeneratedAt: new Date().toISOString(),
        appVersion: '1.0.0'
      }
    };

    const filename = `user-export-${user.id}.json`;
    const json = JSON.stringify(exportData, null, 2);

    return new Response(json, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(new TextEncoder().encode(json).length)
      }
    });
  } catch (error) {
    console.error('exportData error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});