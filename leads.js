import { Router } from 'express';
import db from '../db.js';
import { auth } from '../middleware/auth.js';
import { PLANS, PLAN_LIST } from '../plans.js';
import { getStripe, stripeConfigured, priceIdFor } from '../services/stripe.js';
import { getRazorpay, razorpayConfigured, verifyRazorpaySignature } from '../services/razorpay.js';

const r = Router();

// Public: list plans + which providers are live
r.get('/plans', (req, res) => {
  res.json({
    plans: PLAN_LIST,
    providers: { stripe: stripeConfigured(), razorpay: razorpayConfigured() },
  });
});

function activate(tenantId, { provider, interval, ref, amount }) {
  const end = new Date();
  if (interval === 'yearly') end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);
  db.prepare(`UPDATE tenants SET plan='professional', billing_interval=?, subscription_status='active',
    subscription_provider=?, subscription_ref=?, current_period_end=? WHERE id=?`)
    .run(interval, provider, ref, end.toISOString(), tenantId);
  db.prepare('INSERT INTO payments (tenant_id, provider, amount, billing_interval, status, provider_ref) VALUES (?,?,?,?,?,?)')
    .run(tenantId, provider, amount || 0, interval, 'paid', ref);
}

// ---- Stripe: hosted Checkout (redirect) ----
r.post('/stripe/checkout', auth, async (req, res) => {
  const stripe = getStripe();
  if (!stripe || !stripeConfigured()) return res.status(501).json({ error: 'Stripe not configured. Add STRIPE_SECRET_KEY and price IDs to server/.env' });
  const interval = req.body?.interval === 'yearly' ? 'yearly' : 'monthly';
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceIdFor(interval), quantity: 1 }],
      success_url: `${process.env.CLIENT_URL}/billing?status=success&interval=${interval}`,
      cancel_url: `${process.env.CLIENT_URL}/billing?status=cancelled`,
      client_reference_id: String(req.tenantId),
      metadata: { tenant_id: String(req.tenantId), interval },
    });
    res.json({ url: session.url });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---- Razorpay: create order (browser completes with Razorpay Checkout) ----
r.post('/razorpay/order', auth, async (req, res) => {
  const rzp = getRazorpay();
  if (!rzp) return res.status(501).json({ error: 'Razorpay not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to server/.env' });
  const interval = req.body?.interval === 'yearly' ? 'yearly' : 'monthly';
  const amount = PLANS.professional[interval].amount;
  try {
    const order = await rzp.orders.create({ amount, currency: 'INR', receipt: `t${req.tenantId}_${Date.now()}`, notes: { tenant_id: String(req.tenantId), interval } });
    res.json({ order, keyId: process.env.RAZORPAY_KEY_ID, amount, interval });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---- Razorpay: verify signature from the browser, then activate ----
r.post('/razorpay/verify', auth, (req, res) => {
  const { order_id, payment_id, signature, interval } = req.body || {};
  if (!verifyRazorpaySignature({ order_id, payment_id, signature })) return res.status(400).json({ error: 'Signature verification failed' });
  const amount = PLANS.professional[interval === 'yearly' ? 'yearly' : 'monthly'].amount;
  activate(req.tenantId, { provider: 'razorpay', interval, ref: payment_id, amount });
  res.json({ ok: true, tenant: db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.tenantId) });
});

export { activate };
export default r;
