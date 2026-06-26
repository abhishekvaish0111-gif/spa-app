import { Router } from 'express';
import db from '../db.js';
import { auth } from '../middleware/auth.js';
import { sendWhatsApp, whatsappConfigured } from '../services/whatsapp.js';

const r = Router();

r.get('/status', auth, (req, res) => res.json({ configured: whatsappConfigured() }));

r.get('/messages', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM wa_messages WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 100').all(req.tenantId));
});

r.post('/send', auth, async (req, res) => {
  const { to, body } = req.body || {};
  if (!to || !body) return res.status(400).json({ error: 'to and body required' });
  try {
    const result = await sendWhatsApp(to, body);
    db.prepare('INSERT INTO wa_messages (tenant_id, direction, wa_to, body, status) VALUES (?,?,?,?,?)')
      .run(req.tenantId, 'out', to, body, 'sent');
    res.json({ ok: true, result });
  } catch (e) {
    res.status(e.message.includes('not configured') ? 501 : 500).json({ error: e.message });
  }
});

// Meta webhook verification (GET) — Meta calls this when you set the webhook URL.
r.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === (process.env.WHATSAPP_VERIFY_TOKEN || 'tarang_verify')) return res.status(200).send(challenge);
  res.sendStatus(403);
});

// Inbound messages (POST) — store them so they appear in the inbox.
r.post('/webhook', (req, res) => {
  try {
    const entry = req.body?.entry?.[0]?.changes?.[0]?.value;
    const msg = entry?.messages?.[0];
    if (msg) {
      // Best-effort tenant match by business phone number id is omitted here for brevity;
      // store against tenant 1 in dev, or map by phone_number_id in production.
      db.prepare('INSERT INTO wa_messages (tenant_id, direction, wa_from, body, status) VALUES (?,?,?,?,?)')
        .run(1, 'in', msg.from, msg.text?.body || '[non-text message]', 'received');
    }
  } catch { /* ignore malformed payloads */ }
  res.sendStatus(200);
});

export default r;
