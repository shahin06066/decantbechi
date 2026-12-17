# Decantbechi — Admin

Order management for the Decantbechi storefront. When a customer checks out
on the site, the order is sent here automatically; you manage it (status,
notes, export) from any device.

## One-time setup (about 5 minutes)

1. **Import the project into Vercel.**
   Vercel → Add New → Project → Import `shahin06066/decantbechi` from GitHub
   → set **Root Directory** to `admin` → Deploy. (Framework preset
   "Next.js" is detected automatically.)

2. **Add Postgres storage.**
   In the new Vercel project → **Storage** tab → **Create Database** →
   **Postgres** → connect it to this project. Vercel adds the `POSTGRES_URL`
   environment variable for you — no code changes needed.

3. **Set two environment variables.**
   Project → **Settings → Environment Variables**:
   - `ADMIN_PASSWORD` — the password you'll use to sign in to `/login`.
   - `ALLOWED_ORIGIN` — `https://shahin06066.github.io` (already the
     default if you skip this, but setting it explicitly is tidier).

   Redeploy once after adding these (Vercel → Deployments → ⋯ → Redeploy).

4. **Point the storefront at this API.**
   Copy the production URL Vercel gives this project (e.g.
   `https://decantbechi-admin.vercel.app`) and set it as `ORDERS_API` near
   the top of `decantbechi/src/ui.js`, then rebuild and redeploy the
   storefront as usual. Until you do this, checkout still works normally —
   it just won't create an order here.

5. Open your Vercel URL, sign in with `ADMIN_PASSWORD`, and you're done.
   New orders appear within ~20 seconds of being placed (auto-refresh), or
   tap **Refresh**.

## Local development

```
cd admin
npm install
cp .env.example .env.local   # edit ADMIN_PASSWORD at least
npm run dev                  # http://localhost:3100
```

Without `POSTGRES_URL` set, orders are kept in `data/orders.json` — fine for
trying the panel locally, not for production (the file resets on every
deploy on Vercel's serverless filesystem).

## What it does

- `POST /api/orders` — public, origin-restricted — the storefront calls
  this on checkout to create an order.
- `GET /api/orders` — the dashboard's order list + stats (requires sign-in).
- `PATCH /api/orders/:id` — update status / internal notes.
- A single shared `ADMIN_PASSWORD` gates `/dashboard` via a signed,
  httpOnly cookie — no user accounts to manage.
