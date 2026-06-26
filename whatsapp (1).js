import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import db from './db.js';
import { getStripe } from './services/stripe.js';
import { activate } from './routes/subscriptions.js';

import authRoutes from './routes/auth.js';
import tenantRoutes from './routes/tenant.js';
import customerRoutes from './routes/customers.js';
import leadRoutes from './routes/leads.js';
import analyticsRoutes from './routes/analytics.js';
import subscriptionRoutes from './routes/subscriptions.js';
import whatsappRoutes from './routes/whatsapp.js';
import adminRoutes from './routes/admin.js';
import { seed } from './seedData.js';

// One-command Docker / first-deploy convenience: seed demo data if the DB is empty.
if (process.env.AUTO_SEED === 'true') {
  const created = seed({ wipe: false });
  if (created) console.log('AUTO_SEED: inserted demo data (owner@tarang.test / password123).');
}

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || true }));

// Stripe webhook must receive the RAW body, so mount it before express.json().
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), (req, res) => {
  const stripe = getStripe();
  if (!stripe) return res.sendStatus(200);
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  if (event.type === 'checkout.session.completed') {
    const s = event.data.object;
    const tenantId = Number(s.metadata?.tenant_id || s.client_reference_id);
    const interval = s.metadata?.interval || 'monthly';
    if (tenantId) activate(tenantId, { provider: 'stripe', interval, ref: s.subscription || s.id, amount: s.amount_total });
  }
  res.json({ received: true });
});

app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api/tenant', tenantRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Tarang API running on http://localhost:${PORT}`));
