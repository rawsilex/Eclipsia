# Eclipsia

Official plugin lineup builder, edge manifest compiler, and multi-device setup guide for [Nuvio](https://nuvio.tv).

Users pick the exact Eclipsia streaming sources they want, set their priority order, and get a single `/m/:id/manifest.json` link (or push it directly to their Nuvio account). Every profile updates automatically as new upstream plugins ship—no login required.

## Features

- **Custom Lineup Builder** — Search, filter by category/language/4K, apply 8 curated presets, toggle guardrails (Hide BDIX, Hide Non-iOS, Hide Needs Setup), and drag-reorder source priority.
- **Two Sync Modes** — `Only my picks` (`include`) keeps an exact curated list; `All except hidden` (`exclude`) automatically inherits newly released upstream plugins while preserving pinned priority order.
- **Passwordless Editing** — Each profile generates a one-time edit token stored locally in the browser and hashed with SHA-256 in D1. Edit any saved profile anytime without re-pasting the URL in Nuvio.
- **Instant Delivery** — Copy the manifest URL, push directly to Nuvio Cloud, scan a branded Level-H QR code on TV/mobile, or export/import saved profiles as JSON.
- **7-Device Setup Guide** — Step-by-step installation walkthroughs for Android Mobile, Android TV, iOS, Windows, Linux, LG webOS, and Samsung Tizen.

## Stack

| Layer | Technology |
| --- | --- |
| Runtime & Hosting | Cloudflare Workers (`workerd`), Static Assets, Cron Triggers |
| Edge API | Hono + Zod + Drizzle ORM |
| Storage & Cache | Cloudflare D1 (SQLite), Cloudflare KV, Edge Cache API |
| Frontend | React 19, Vite 8, TanStack Router, TanStack Query, Tailwind CSS v4 |
| Tooling | TypeScript, Biome, `tsx` (`node:test`), Wrangler |

## Local Development

**Prerequisites:** Node.js 20+ and npm.

```bash
# 1. Install dependencies
npm install

# 2. Apply D1 migrations to the local workerd database
npm run db:migrate:local

# 3. Start the Vite + Cloudflare Workers dev server on http://localhost:3000
npm run dev
```

Optional environment variables (see `.env.example`):

- `ADMIN_SYNC_SECRET` — Bearer token for `POST /api/admin/sync` (returns `503` when unset).
- `UPSTREAM_MANIFEST_URL` — Overrides the default Codeberg upstream manifest URL defined in `wrangler.jsonc`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run Vite + real Cloudflare `workerd` runtime on port `3000` |
| `npm run build` | Build production SPA and Worker bundle |
| `npm run deploy` | Build and deploy to Cloudflare Workers (`wrangler deploy`) |
| `npm run lint` | Run `tsc --noEmit` and `biome check .` |
| `npm run format` | Auto-format and fix lint issues with Biome |
| `npm test` | Run shared compiler and edge API tests (`node:test`) |
| `npm run db:migrate:local` | Apply D1 migrations to `.cloudflare/state` |
| `npm run db:migrate:remote` | Apply D1 migrations to production D1 |

## Project Layout

```text
├── drizzle/            # D1 SQL migrations
├── src/
│   ├── worker.ts       # Cloudflare Worker entry (fetch + scheduled cron)
│   ├── shared/         # Zod schemas, manifest normalizer, presets, compiler, fallback JSON
│   ├── server/         # Hono API, D1 queries, KV upstream sync, edge cache, rate limiting
│   └── web/            # React 19 SPA (routes, hooks, builder, setup wizard, QR, sheets)
├── wrangler.jsonc      # Single-runtime Cloudflare Workers, D1, KV, assets & cron config
├── AGENT.md            # Engineering conventions & invariants for AI coding agents
└── OPERATIONS.md       # System architecture, Cloudflare deployment & day-2 runbook
```

## Documentation

- **[AGENT.md](./AGENT.md)** — Codebase rules, architectural invariants, API contracts, and verification commands for AI coding agents and contributors.
- **[OPERATIONS.md](./OPERATIONS.md)** — Edge architecture, first-time Cloudflare deployment steps, upstream sync management, and troubleshooting.

## License

AGPL-3.0 — see upstream plugin repository at [codeberg.org/eclipsia/nuvio-plugin](https://codeberg.org/eclipsia/nuvio-plugin).
