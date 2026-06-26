# Tarang Spa — Full-Stack SaaS

A multi-tenant spa-management SaaS for salon/spa owners.

**Features**
- User signup/login (JWT auth, passwords hashed with bcrypt)
- Multi-tenant: every spa owner gets their own isolated workspace
- Subscription plans (monthly / yearly)
- Online payments via **Stripe** and **Razorpay** (real, server-side)
- Admin panel (super-admin sees every tenant + subscription)
- Customer management (CRUD)
- Lead pipeline
- WhatsApp integration (WhatsApp Business Cloud API — send + inbound webhook)
- Analytics dashboard
- White-label branding (each spa sets its own name, logo, colours)

**Stack:** Node + Express + SQLite (better-sqlite3) backend · React (Vite) frontend.

---

## 1. Prerequisites
- Node.js 18+ and npm
- (Optional, for real payments/WhatsApp) free test accounts: Stripe, Razorpay, Meta WhatsApp Cloud API

## 2. Run it

### Fastest — Docker (one command)
```bash
docker compose up --build
```
Frontend → http://localhost:5173 · Backend → http://localhost:4000. Demo data is auto-seeded on first boot. See `DEPLOYMENT.md` for hosting (Render/Railway + Vercel).

### Or run the two parts manually (two terminals)

### Backend
```bash
cd server
cp .env.example .env        # fill in keys later; it boots fine without them
npm install
npm run seed                # creates the database + demo data
npm run dev                 # http://localhost:4000
```

### Frontend
```bash
cd web
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Open http://localhost:5173 and sign up, or log in with the seeded demo account:
- **Owner:** owner@tarang.test / password123
- **Super admin:** admin@tarang.test / admin123

The app runs fully **without** any payment/WhatsApp keys — those buttons just return a friendly "add your keys" message until you fill in `.env`.

## 3. Turn on real payments / WhatsApp
See `server/.env.example` — each key has a comment explaining where to get it.
Quick pointers:
- **Stripe:** dashboard.stripe.com → Developers → API keys (test mode). Create two recurring Prices and paste their IDs.
- **Razorpay:** dashboard.razorpay.com → Settings → API Keys (test mode).
- **WhatsApp:** developers.facebook.com → create a WhatsApp app → get a temporary access token + phone number ID.

## 4. Project layout
```
server/  Express API, SQLite DB, Stripe/Razorpay/WhatsApp services
web/     Vite + React client (Tarang design system)
```
Full details inside each folder.
