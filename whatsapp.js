import jwt from 'jsonwebtoken';
import db from '../db.js';

const SECRET = () => process.env.JWT_SECRET || 'dev_secret';

export function sign(user) {
  return jwt.sign({ id: user.id, tenant_id: user.tenant_id, role: user.role }, SECRET(), { expiresIn: '30d' });
}

export function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try {
    const payload = jwt.verify(token, SECRET());
    const user = db.prepare('SELECT id, tenant_id, name, email, role FROM users WHERE id = ?').get(payload.id);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    req.tenantId = user.tenant_id;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export function requireSuperadmin(req, res, next) {
  if (req.user?.role !== 'superadmin') return res.status(403).json({ error: 'Admin only' });
  next();
}
