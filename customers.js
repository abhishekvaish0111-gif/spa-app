import { Router } from 'express';
import db from '../db.js';
import { auth } from '../middleware/auth.js';

const r = Router();

r.get('/', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.tenantId));
});

// White-label branding + business profile update
r.put('/', auth, (req, res) => {
  const fields = ['name', 'area', 'phone', 'email', 'logo_url', 'brand_primary', 'brand_accent'];
  const updates = fields.filter((f) => f in (req.body || {}));
  if (!updates.length) return res.status(400).json({ error: 'No updatable fields' });
  const set = updates.map((f) => `${f} = ?`).join(', ');
  const values = updates.map((f) => req.body[f]);
  db.prepare(`UPDATE tenants SET ${set} WHERE id = ?`).run(...values, req.tenantId);
  res.json(db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.tenantId));
});

export default r;
