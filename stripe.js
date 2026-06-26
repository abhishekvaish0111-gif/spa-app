import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// DB_FILE lets Docker/hosting point the database at a persistent volume.
const dbFile = process.env.DB_FILE || path.join(__dirname, '..', 'tarang.db');
const db = new Database(dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  area TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  brand_primary TEXT DEFAULT '#2F4A3C',
  brand_accent TEXT DEFAULT '#C97B5C',
  plan TEXT DEFAULT 'free',
  billing_interval TEXT DEFAULT '',
  subscription_status TEXT DEFAULT 'inactive',
  subscription_provider TEXT DEFAULT '',
  subscription_ref TEXT DEFAULT '',
  current_period_end TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'owner',              -- owner | staff | superadmin
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  visits INTEGER DEFAULT 0,
  total_spend INTEGER DEFAULT 0,
  membership TEXT DEFAULT 'None',
  last_visit TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  source TEXT DEFAULT 'manual',
  service TEXT DEFAULT '',
  stage TEXT DEFAULT 'New Lead',
  note TEXT DEFAULT '',
  follow_up TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  provider TEXT,
  amount INTEGER,
  currency TEXT DEFAULT 'INR',
  billing_interval TEXT,
  status TEXT,
  provider_ref TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS wa_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  direction TEXT,                          -- in | out
  wa_from TEXT,
  wa_to TEXT,
  body TEXT,
  status TEXT DEFAULT 'sent',
  created_at TEXT DEFAULT (datetime('now'))
);
`);

export default db;
