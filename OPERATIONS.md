# OPERATIONS.md

System architecture, Cloudflare deployment guide, and day-2 maintenance runbook for Eclipsia.

## 1. System Architecture

```text
Browser / Nuvio App
        │
        ├── SPA Routes (/, /edit/:id, /setup, /about, /dmca)
        │     └── Cloudflare Static Assets (Vite React 19 SPA)
        │
        ├── /m/:id/manifest.json  (GET, CORS: *)
        │     ├── 1. Edge Cache API (canonical key, s-maxage=300)
        │     └── 2. On miss: D1 config + UPSTREAM_KV snapshot → compileManifest() → cache.put()
        │
        └── /api/*  (Same-origin Hono API)
              ├── GET  /api/health       → readiness check (no-store)
              ├── GET  /api/upstream     → current catalog snapshot
              ├── POST /api/configs      → create profile in D1 (20 req/min/IP)
              ├── GET  /api/configs/:id  → load profile metadata (no-store)
              ├── PATCH /api/configs/:id → verify X-Edit-Token, update D1, purge Edge Cache (30 req/min/IP)
              └── POST /api/admin/sync   → force upstream refresh (Bearer ADMIN_SYNC_SECRET)

Cron Trigger (*/10 * * * *)
        └── Fetch Codeberg manifest.json → Zod validation → write UPSTREAM_KV ("upstream:manifest:v1")
```

### Upstream Resilience (3-Tier Fallback)
1. **Cloudflare KV (`UPSTREAM_KV`, key `upstream:manifest:v1`):** Refreshed every 10 minutes by Cron. Marked stale in `/api/health` if older than 30 minutes.
2. **Cold-start live fetch:** If KV is empty, concurrent isolate requests coalesce into a single 8-second upstream fetch.
3. **Bundled fallback (`src/shared/fallback-manifest.json`):** Served if KV is empty and upstream is unreachable.

**Poison-pill protection:** Every upstream fetch is validated against `UpstreamManifestSchema` (requiring at least 1 valid scraper). Broken or partial upstream pushes are rejected and the last-known-good KV snapshot stays live.

---

## 2. First-Time Cloudflare Deployment

**Prerequisites:** A Cloudflare account, Node.js 20+, and `npm install` completed.

### Step 1 — Authenticate Wrangler

```bash
npx wrangler login
```

### Step 2 — Create D1 Database & KV Namespace

```bash
npx wrangler d1 create eclipsia-configs
npx wrangler kv namespace create UPSTREAM_KV
```

Copy the returned `database_id` and KV `id` into `wrangler.jsonc`:

```jsonc
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "eclipsia-configs",
    "database_id": "<YOUR_D1_DATABASE_ID>",
    "migrations_dir": "drizzle"
  }
],
"kv_namespaces": [
  {
    "binding": "UPSTREAM_KV",
    "id": "<YOUR_KV_NAMESPACE_ID>"
  }
]
```

### Step 3 — Apply Production D1 Migrations

```bash
npm run db:migrate:remote
```

### Step 4 — Set Admin Sync Secret

Generate a strong random token and store it as an encrypted Worker secret:

```bash
npx wrangler secret put ADMIN_SYNC_SECRET
```

### Step 5 — Build & Deploy

```bash
npm run deploy
```

### Step 6 — Attach Custom Domain (Optional)

In Cloudflare Dashboard: **Workers & Pages → `eclipsia-manifest` → Settings → Domains & Routes → Add Custom Domain** (e.g. `eclipsia.dpdns.org`). Cloudflare provisions TLS automatically.

---

## 3. Post-Deploy Verification

Replace `<DOMAIN>` with your deployed URL:

```bash
# 1. Check health & scraper count (expect HTTP 200, Cache-Control: no-store)
curl -i https://<DOMAIN>/api/health

# 2. Seed KV immediately instead of waiting for the first 10-minute cron
curl -X POST https://<DOMAIN>/api/admin/sync \
  -H "Authorization: Bearer <ADMIN_SYNC_SECRET>"

# 3. Verify health now reports upstreamFresh: true
curl -s https://<DOMAIN>/api/health
```

Open `https://<DOMAIN>` in a browser, create a test lineup, and confirm `/m/<id>/manifest.json` returns valid JSON with `Access-Control-Allow-Origin: *`.

---

## 4. Day-2 Operations

### Triggering an Immediate Upstream Refresh
After publishing a new release to `codeberg.org/eclipsia/nuvio-plugin` (`pages` branch), either wait up to 10 minutes for the cron trigger or refresh immediately:

```bash
curl -X POST https://<DOMAIN>/api/admin/sync \
  -H "Authorization: Bearer <ADMIN_SYNC_SECRET>"
```

Cached `/m/:id/manifest.json` responses expire from Edge Cache within 5 minutes (`s-maxage=300`) and revalidate automatically.

### Updating the Bundled Fallback Snapshot
Periodically (e.g. on major plugin releases), refresh the bundled cold-start fallback:

```bash
curl -s https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json \
  -o src/shared/fallback-manifest.json
npm test && npm run deploy
```

### Database Backups & Rollback

```bash
# Export full D1 database backup
npx wrangler d1 export eclipsia-configs --remote --output=backup-$(date +%F).sql

# Tail live production logs
npx wrangler tail

# Instant Worker rollback to previous deployment
npx wrangler rollback
```

---

## 5. Troubleshooting

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Local saved profiles return `404` or D1 `no such table: configs` | Migrations applied to `.wrangler/state` instead of `.cloudflare/state` | Run `npm run db:migrate:local` and restart `npm run dev`. |
| `POST /api/admin/sync` returns `503` | `ADMIN_SYNC_SECRET` is unset or empty | Run `npx wrangler secret put ADMIN_SYNC_SECRET`. |
| `POST /api/admin/sync` returns `502` | Upstream URL unreachable or payload failed Zod schema validation | Check Codeberg `manifest.json` syntax; existing KV snapshot remains safely active. |
| `/api/health` shows `upstreamFresh: false` | Cron hasn't run yet or upstream fetch failed for >30 min | Run manual `POST /api/admin/sync` and inspect `npx wrangler tail`. |
| `PATCH /api/configs/:id` returns `403` | Missing/mismatched `X-Edit-Token` (different browser or cleared storage) | User can click **Save as New Copy** in the UI to fork into a fresh editable profile. |
| `429 Too Many Requests` on create/save | Per-IP rate limit hit (`20/min` create, `30/min` update) | Wait for the `Retry-After` interval; verify requests go through Cloudflare (`CF-Connecting-IP`). |
