# AGENT.md

Engineering context, architectural invariants, and verification rules for AI coding agents working on this repository.

## 1. Runtime & Architecture Invariants

- **Single runtime only:** Pure Cloudflare Workers (`workerd`) via `@cloudflare/vite-plugin` and `wrangler.jsonc`. Do **not** add Express, Fastify, Node HTTP servers, or dual local/prod server adapters.
- **Worker routing:** `wrangler.jsonc` runs the Worker first for `/api/*` and `/m/*`; all other paths serve the Vite SPA with `not_found_handling: "single-page-application"`.
- **Entry point:** `src/worker.ts` exports `fetch` (delegating to Hono `app` in `src/server/app.ts`) and `scheduled` (cron `*/10 * * * *` calling `syncUpstreamManifest`).
- **Local D1 path:** `@cloudflare/vite-plugin` stores local D1 SQLite data under `.cloudflare/state`, while `wrangler` defaults to `.wrangler/state`. Always run migrations via `npm run db:migrate:local` (which passes `--persist-to .cloudflare/state`).

## 2. Repository Map

| Path | Responsibility |
| --- | --- |
| `src/worker.ts` | Cloudflare Worker `fetch` and `scheduled` handlers. |
| `src/shared/schema.ts` | Zod schemas for upstream manifest (`.passthrough()`), configs, and snapshots. |
| `src/shared/normalize.ts` | UI-only normalization for upstream anomalies (`ja`/`jp`, `ko`/`kr`, delimiters, qualities). |
| `src/shared/compile.ts` | Deterministic manifest compiler (`include` / `exclude`, `pinnedOrder`, guardrails). |
| `src/shared/presets.ts` | 8 dynamic presets computed against live upstream metadata + preset matching. |
| `src/shared/fallback-manifest.json` | Bundled last-resort manifest snapshot if KV is cold and upstream is unreachable. |
| `src/server/app.ts` | Hono routes, security headers, body validation, rate limits, Edge Cache read/purge. |
| `src/server/db.ts` | Drizzle D1 `configs` table schema and CRUD helpers. |
| `src/server/upstream.ts` | KV snapshot reads (`upstream:manifest:v1`), cold-fetch coalescing, poison-pill rejection. |
| `src/server/crypto.ts` | Short IDs, edit tokens, SHA-256 hashing, constant-time string verification. |
| `src/server/cache.ts` | Canonical Edge Cache key builder for `/m/:id/manifest.json`. |
| `src/server/rateLimit.ts` | Fixed-window per-IP limiter trusting `CF-Connecting-IP` only. |
| `src/server/env.ts` | Cloudflare Worker `Env` bindings (`DB`, `UPSTREAM_KV`, `UPSTREAM_MANIFEST_URL`, `ADMIN_SYNC_SECRET`). |
| `src/web/router.tsx` | TanStack Router routes (`/`, `/edit/$id`, `/setup`, `/about`, `/dmca`, 404) with zero-flash preloaders. |
| `src/web/hooks/useWorkspaceDraft.ts` | Draft state, save/update/restore mutations, double-submit locks, local profile sync. |
| `src/web/lib/` | Local storage (`savedProfiles.ts`, `draftActions.ts`, `draftDiff.ts`, `profileBundle.ts`, `nuvioAccount.ts`). |
| `src/web/components/` | Workspace, TopBar, SiteFooter, NotFoundPage, QrCodeSvg, SetupPage, AboutPage, DmcaPage, `sheets/`, `setup/`, `about/`. |
| `drizzle/` | D1 SQL migrations (`0001_init.sql`, `0002_auto_hide_setup.sql`). |

## 3. Domain Rules (Do Not Break)

1. **Preserve unknown upstream fields:** `UpstreamManifestSchema` and scraper schemas use `.passthrough()`. Compiled output in `/m/:id/manifest.json` must emit upstream scraper objects verbatim—never strip or rewrite fields Nuvio expects.
2. **UI-only language/metadata normalization:** `ja`/`jp` and `ko`/`kr` folding in `src/shared/normalize.ts` is strictly for search, badges, and filters. Never mutate compiled manifest fields.
3. **Compiler semantics (`src/shared/compile.ts`):**
   - `include` mode: emit only `scraperIds` in their exact user-defined order (filtered by active guardrails).
   - `exclude` mode: emit `pinnedOrder` first, then append all remaining non-excluded upstream scrapers in upstream order so new releases are auto-inherited.
   - Guardrails: `autoHideBdix` (default `true`), `autoHideIos` (default `false`), `autoHideSetup` (default `false`).
   - Reject saving any profile that compiles to `0` active scrapers (`400`).
4. **Passwordless edit tokens:**
   - `POST /api/configs` returns a plaintext `editToken` once and stores only `sha256Hex(editToken)` in D1.
   - Client links carry `#token=...` in the URL fragment; scrub it immediately on load via `history.replaceState` after persisting to `localStorage`.
   - `PATCH /api/configs/:id` verifies `X-Edit-Token` in constant time, updates D1, and deletes the canonical Edge Cache entry. If a user receives `403`, guide them to fork ("Save as New Copy").

## 4. Edge API & Security Contract

| Route | Auth / Limit | Cache & Notes |
| --- | --- | --- |
| `GET /api/health` | Public | `Cache-Control: no-store`. Returns `{ ok, version, scraperCount, upstreamFresh }`. Zero secrets. |
| `GET /api/upstream` | Public | `max-age=30, stale-while-revalidate=120`. |
| `POST /api/configs` | 20 req/min/IP | Validates `application/json`, `<= 16 KB`, Zod schema, `>= 1` compiled scraper. |
| `GET /api/configs/:id` | Public | `Cache-Control: no-store`. Never returns `editTokenHash`. |
| `PATCH /api/configs/:id` | 30 req/min/IP + `X-Edit-Token` | Purges `canonicalManifestCacheKey(origin, id)` on update. |
| `GET /m/:id/manifest.json` | Public, `CORS: *` | `public, max-age=60, s-maxage=300, stale-while-revalidate=600` + Edge Cache API. |
| `POST /api/admin/sync` | `Bearer ADMIN_SYNC_SECRET` | Fails closed (`503`) if secret is unset/empty. Legacy `SYNC_SECRET` fallback supported. |

**Security constraints:**
- `extractClientIp` in `src/server/rateLimit.ts` trusts `CF-Connecting-IP` exclusively (`'local'` fallback in dev). Never trust `X-Forwarded-For`.
- Keep `/api/*` free of wildcard CORS; only `/m/:id/manifest.json` sets `Access-Control-Allow-Origin: *`.
- Never use `dangerouslySetInnerHTML`, `innerHTML`, `@ts-ignore`, or unvalidated `JSON.parse` on external data.
- Validate all upstream sync payloads through `UpstreamManifestSchema` before writing to `UPSTREAM_KV` so malformed upstream responses never overwrite the last-known-good snapshot.

## 5. Frontend & UX Guidelines

- **First-party copy:** Eclipsia is the official plugin library. Never expose internal API hostnames or legacy domains (`api.nuvio.tv`, `nuvioapp.space`, `nuvio.space`, `supabase`) in user-facing copy or error messages.
- **Zero-flash route transitions:** Secondary pages (`/setup`, `/about`, `/dmca`) use cached chunk preloaders wired into TanStack Router `loader`s + `lazyRouteComponent` + `defaultPreload: 'intent'` + idle prefetch in `src/web/main.tsx`. Keep transitions instant without blank `<Suspense>` flashes.
- **Saved profile stability:** Guard `ProfileNotFoundView` with `!configQuery.isPending && !configQuery.isFetching`, clear stale errored query cache when switching profiles, and preserve synchronous `submitLockRef` / `restoreLockRef` double-tap guards.
- **Mobile-first layout (`<md`):** Keep lists and secondary sections full-bleed with hairline dividers—no nested card-in-card wrappers, zero horizontal overflow (`390px` baseline), and keyboard-only `:focus-visible` rings.
- **QR codes:** `QrCodeSvg.tsx` and the PNG export in `DeliveryTabs.tsx` must stay at Error Correction Level `H` (`ecc: 'H'`) to safely accommodate the centered Eclipsia emblem and white halo.

## 6. Verification Checklist

Run these before concluding any code change:

```bash
npm run lint     # tsc --noEmit && biome check .
npm test         # 22 unit + edge API tests (src/shared + src/server)
npm run build    # Vite SPA + Cloudflare Worker bundle
```

If you modify D1 schema (`src/server/db.ts`), add a numbered SQL migration in `drizzle/` and run `npm run db:migrate:local`.
