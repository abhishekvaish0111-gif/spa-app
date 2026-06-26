# Deployment

Three ways to run Tarang Spa: locally with Docker, or hosted (backend on Render/Railway, frontend on Vercel).

---

## A. One command (Docker)

From the project root:

```bash
docker compose up --build
```

- Frontend → http://localhost:5173
- Backend  → http://localhost:4000
- Demo data is auto-seeded on first boot (owner@tarang.test / password123).
- The SQLite database persists in the `spa-data` volume across restarts.

To enable real payments / WhatsApp, uncomment and fill the keys in `docker-compose.yml` under the `server` service, then `docker compose up --build` again.

Stop and wipe everything (including the database volume):
```bash
docker compose down -v
```

---

## B. Auto-deploy on every push (GitHub Actions)

`.github/workflows/deploy.yml` runs on every push to `main`:
1. **test** — installs both apps, syntax-checks the backend, and builds the frontend. If either fails, nothing deploys.
2. **deploy-backend** — triggers a Render deploy.
3. **deploy-frontend** — builds and deploys to Vercel.

Each deploy step is skipped automatically if its secret isn't set, so the workflow won't fail before you've configured things.

### Repository secrets to add
GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Where to get it |
| --- | --- |
| `RENDER_DEPLOY_HOOK_URL` | Render service → **Settings → Deploy Hook** → copy the URL |
| `VERCEL_TOKEN` | Vercel → **Account Settings → Tokens** → create a token |
| `VERCEL_ORG_ID` | run `vercel link` in `web/` once, then read `.vercel/project.json` (`orgId`) |
| `VERCEL_PROJECT_ID` | same `.vercel/project.json` (`projectId`) |

Easiest way to get the two Vercel IDs:
```bash
cd web
npm i -g vercel
vercel link        # pick your Vercel project
cat .vercel/project.json   # copy orgId and projectId
```

After secrets are set, every `git push` to `main` redeploys both halves automatically. You can also trigger it manually from the **Actions** tab (workflow_dispatch).

---

## C. Hosted: Backend on Render

1. Push this repo to GitHub.
2. Render → **New → Web Service** → pick your repo.
3. Settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `node src/index.js`
4. Add a **Disk** (so SQLite survives deploys):
   - Mount path: `/var/data`  ·  Size: 1 GB
5. **Environment variables:**
   ```
   JWT_SECRET=<a long random string>
   CLIENT_URL=https://<your-vercel-app>.vercel.app
   DB_FILE=/var/data/tarang.db
   AUTO_SEED=true        # optional: seeds demo data on first deploy; remove afterwards
   STRIPE_SECRET_KEY=...
   STRIPE_PRICE_MONTHLY=...
   STRIPE_PRICE_YEARLY=...
   STRIPE_WEBHOOK_SECRET=...
   RAZORPAY_KEY_ID=...
   RAZORPAY_KEY_SECRET=...
   WHATSAPP_TOKEN=...
   WHATSAPP_PHONE_NUMBER_ID=...
   WHATSAPP_VERIFY_TOKEN=tarang_verify
   ```
6. Deploy. Your API base URL is `https://<your-service>.onrender.com`.

### Backend on Railway (alternative)
- **New Project → Deploy from repo**, set **Root** to `server`.
- Start command `node src/index.js`.
- Add a **Volume** mounted at `/var/data`, set `DB_FILE=/var/data/tarang.db`.
- Add the same environment variables as above.

> **Note on the database:** SQLite is perfect for getting started and small/medium spas. For higher scale or multiple server instances, migrate to Postgres (the queries are standard SQL; swap `better-sqlite3` for `pg` in `db.js` and the route files).

---

## D. Hosted: Frontend on Vercel

1. Vercel → **Add New → Project** → pick your repo.
2. Settings:
   - **Root Directory:** `web`
   - **Framework Preset:** Vite (auto-detected)
   - **Build Command:** `npm run build`  ·  **Output:** `dist`
3. **Environment variable:**
   ```
   VITE_API_URL=https://<your-backend-url>/api
   ```
   (e.g. `https://tarang-api.onrender.com/api`)
4. Deploy. Then go back to the backend and set `CLIENT_URL` to your new Vercel URL so CORS + Stripe redirects point to the right place.

---

## E. Wire up the integrations (after hosting)

**Stripe**
- Create two recurring Prices (monthly + yearly) → paste their IDs into `STRIPE_PRICE_*`.
- Add a webhook endpoint: `https://<backend>/api/webhooks/stripe`, event `checkout.session.completed` → paste its signing secret into `STRIPE_WEBHOOK_SECRET`.

**Razorpay**
- Use test keys from Dashboard → Settings → API Keys. No webhook needed — the app verifies the payment signature on the server before activating.

**WhatsApp (Meta Cloud API)**
- Webhook URL: `https://<backend>/api/whatsapp/webhook`
- Verify token: the same value as `WHATSAPP_VERIFY_TOKEN`.
- Subscribe to the `messages` field to receive inbound messages.

---

## F. Production hardening checklist
- [ ] Strong random `JWT_SECRET`
- [ ] Switch Stripe/Razorpay to live keys only when ready
- [ ] Restrict CORS to your real frontend domain (`CLIENT_URL`)
- [ ] Move from SQLite to Postgres if you expect scale
- [ ] Add rate limiting + request logging on the API
- [ ] Map WhatsApp `phone_number_id` → tenant in `routes/whatsapp.js` (currently inbound dev-maps to tenant 1)
