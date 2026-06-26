import bcrypt from 'bcryptjs';
import db from './db.js';

// Inserts demo data. With wipe=true it clears everything first (npm run seed).
// With wipe=false it only seeds when the database is empty (auto-seed on boot).
export function seed({ wipe = false } = {}) {
  const userCount = db.prepare('SELECT COUNT(*) n FROM users').get().n;
  if (!wipe && userCount > 0) return false; // already has data

  if (wipe) {
    db.exec('DELETE FROM wa_messages; DELETE FROM payments; DELETE FROM leads; DELETE FROM customers; DELETE FROM users; DELETE FROM tenants;');
  }

  const t = db.prepare('INSERT INTO tenants (name, slug, area, phone, email, plan, subscription_status, billing_interval) VALUES (?,?,?,?,?,?,?,?)')
    .run('Tarang Wellness Spa', 'tarang-wellness', 'Bandra, Mumbai', '+91 98201 22456', 'hello@tarang.test', 'professional', 'active', 'monthly');
  const tenantId = t.lastInsertRowid;

  db.prepare('INSERT INTO users (tenant_id, name, email, password_hash, role) VALUES (?,?,?,?,?)')
    .run(tenantId, 'Spa Owner', 'owner@tarang.test', bcrypt.hashSync('password123', 10), 'owner');
  db.prepare('INSERT INTO users (tenant_id, name, email, password_hash, role) VALUES (?,?,?,?,?)')
    .run(null, 'Platform Admin', 'admin@tarang.test', bcrypt.hashSync('admin123', 10), 'superadmin');

  const customers = [
    ['Riya Singh', '+91 90000 00001', 20, 76800, 'Gold', '3 days ago'],
    ['Sneha Kapoor', '+91 90000 00002', 12, 48500, 'Gold', '2 days ago'],
    ['Vikram Rao', '+91 90000 00003', 5, 14200, 'Silver', 'Today'],
    ['Karan Joshi', '+91 90000 00004', 1, 1800, 'None', '1 week ago'],
    ['Anita Desai', '+91 90000 00005', 1, 2500, 'None', 'Today'],
  ];
  const insC = db.prepare('INSERT INTO customers (tenant_id, name, phone, visits, total_spend, membership, last_visit) VALUES (?,?,?,?,?,?,?)');
  customers.forEach((row) => insC.run(tenantId, ...row));

  const leads = [
    ['Priya Sharma', '+91 98765 43210', 'instagram', 'Couples Massage', 'New Lead', 'Asked about weekend slots', 'Today'],
    ['Rohit Mehta', '+91 91234 56789', 'facebook', 'Deep Tissue Massage', 'Contacted', 'Call back after 6pm', 'Today'],
    ['Anjali Verma', '+91 90909 12345', 'whatsapp', 'Steam Bath', 'Interested', 'Comparing package pricing', 'Tomorrow'],
    ['Vikram Rao', '+91 97123 88990', 'google', 'Couples Massage', 'Service Completed', 'Loved the session', '—'],
    ['Sneha Kapoor', '+91 98123 45670', 'manual', 'Dry Massage', 'Appointment Booked', 'Booked 10 AM', '—'],
  ];
  const insL = db.prepare('INSERT INTO leads (tenant_id, name, phone, source, service, stage, note, follow_up) VALUES (?,?,?,?,?,?,?,?)');
  leads.forEach((row) => insL.run(tenantId, ...row));
  return true;
}
