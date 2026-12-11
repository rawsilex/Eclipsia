import assert from 'node:assert/strict';
import test from 'node:test';
import fallbackManifestJson from '../../shared/fallback-manifest.json';
import { UpstreamManifestSchema } from '../../shared/schema';
import { createApp } from '../app';
import type { Env } from '../env';
import { createRateLimiter } from '../rateLimit';
import { syncUpstreamManifest, UPSTREAM_KV_KEY } from '../upstream';

interface FakeRow {
  id: string;
  label: string | null;
  mode: string;
  scraper_ids: string;
  pinned_order: string;
  auto_hide_ios: number;
  auto_hide_bdix: number;
  auto_hide_setup: number;
  edit_token_hash: string;
  created_at: number;
  updated_at: number;
}

function createFakeD1() {
  const rows = new Map<string, FakeRow>();
  let readCount = 0;

  const db = {
    prepare(sql: string) {
      let bound: unknown[] = [];
      const stmt = {
        bind(...values: unknown[]) {
          bound = values;
          return stmt;
        },
        async run() {
          if (/^insert\s+into/i.test(sql)) {
            const row: FakeRow = {
              id: String(bound[0]),
              label: (bound[1] as string | null) ?? null,
              mode: String(bound[2]),
              scraper_ids: String(bound[3]),
              pinned_order: String(bound[4]),
              auto_hide_ios: Number(bound[5]),
              auto_hide_bdix: Number(bound[6]),
              auto_hide_setup: Number(bound[7]),
              edit_token_hash: String(bound[8]),
              created_at: Number(bound[9]),
              updated_at: Number(bound[10]),
            };
            rows.set(row.id, row);
            return { success: true, results: [], meta: {} };
          }
          if (/^update\s+/i.test(sql)) {
            const id = String(bound[8]);
            const existing = rows.get(id);
            if (existing) {
              rows.set(id, {
                ...existing,
                label: (bound[0] as string | null) ?? null,
                mode: String(bound[1]),
                scraper_ids: String(bound[2]),
                pinned_order: String(bound[3]),
                auto_hide_ios: Number(bound[4]),
                auto_hide_bdix: Number(bound[5]),
                auto_hide_setup: Number(bound[6]),
                updated_at: Number(bound[7]),
              });
            }
            return { success: true, results: [], meta: {} };
          }
          return { success: true, results: [], meta: {} };
        },
        async raw() {
          if (/^select\s+/i.test(sql)) {
            readCount += 1;
            const id = String(bound[0]);
            const row = rows.get(id);
            if (!row) return [];
            return [
              [
                row.id,
                row.label,
                row.mode,
                row.scraper_ids,
                row.pinned_order,
                row.auto_hide_ios,
                row.auto_hide_bdix,
                row.auto_hide_setup,
                row.edit_token_hash,
                row.created_at,
                row.updated_at,
              ],
            ];
          }
          return [];
        },
        async all() {
          return { success: true, results: [], meta: {} };
        },
      };
      return stmt;
    },
  };

  return {
    db: db as unknown as D1Database,
    rows,
    getReadCount: () => readCount,
  };
}

function createFakeKv() {
  const store = new Map<string, string>();
  const kv = {
    async get(key: string, type?: 'text' | 'json') {
      const value = store.get(key);
      if (value === undefined) return null;
      return type === 'json' ? JSON.parse(value) : value;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
  };
  return { kv: kv as unknown as KVNamespace, store };
}

function createFakeEdgeCache() {
  const entries = new Map<string, Response>();
  const cache = {
    async match(req: RequestInfo | URL) {
      const key = req instanceof Request ? req.url : String(req);
      const hit = entries.get(key);
      return hit ? hit.clone() : undefined;
    },
    async put(req: RequestInfo | URL, res: Response) {
      const key = req instanceof Request ? req.url : String(req);
      entries.set(key, res.clone());
    },
    async delete(req: RequestInfo | URL) {
      const key = req instanceof Request ? req.url : String(req);
      return entries.delete(key);
    },
  };
  return { cache: cache as unknown as Cache, entries };
}

function createExecutionCtx() {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(promise: Promise<unknown>) {
      pending.push(promise);
    },
    passThroughOnException() {},
  } as unknown as ExecutionContext;
  return {
    ctx,
    flush: async () => {
      await Promise.all(pending.splice(0));
    },
  };
}

const upstreamManifest = UpstreamManifestSchema.parse(fallbackManifestJson);

test('full config lifecycle: security headers, body limits, edge-cache hit, PATCH auth & purge', async () => {
  const fakeD1 = createFakeD1();
  const fakeKv = createFakeKv();
  const fakeCache = createFakeEdgeCache();
  const { ctx, flush } = createExecutionCtx();

  await fakeKv.kv.put(
    UPSTREAM_KV_KEY,
    JSON.stringify({ manifest: upstreamManifest, fetchedAt: Date.now() }),
  );

  const env: Env = {
    DB: fakeD1.db,
    UPSTREAM_KV: fakeKv.kv,
    UPSTREAM_MANIFEST_URL:
      'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json',
    SYNC_SECRET: 'super-secret-sync-token',
  };

  const api = createApp({ edgeCache: fakeCache.cache });

  const oversizedRes = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/configs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'include',
        scraperIds: Array.from({ length: 1500 }, (_, i) => `scraper-${i}-padding`),
      }),
    }),
    env,
    ctx,
  );
  assert.equal(oversizedRes.status, 413);

  const emptyRes = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/configs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'include',
        scraperIds: [],
        autoHideIos: false,
        autoHideBdix: true,
        autoHideSetup: false,
      }),
    }),
    env,
    ctx,
  );
  assert.equal(emptyRes.status, 400);
  assert.equal(emptyRes.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(emptyRes.headers.get('Referrer-Policy'), 'no-referrer');
  assert.equal(emptyRes.headers.get('X-Frame-Options'), 'DENY');

  const createRes = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/configs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Phone',
        mode: 'include',
        scraperIds: ['soryn', 'hexion', 'karnis', 'fjoral'],
        autoHideIos: true,
        autoHideBdix: true,
        autoHideSetup: true,
      }),
    }),
    env,
    ctx,
  );
  assert.equal(createRes.status, 201);
  const created = (await createRes.json()) as {
    id: string;
    editToken: string;
    manifestUrl: string;
  };
  assert.equal(created.id.length, 7);
  assert.ok(created.editToken.length >= 32);
  assert.equal(created.manifestUrl, `https://eclipsia.dpdns.org/m/${created.id}/manifest.json`);

  const storedRow = fakeD1.rows.get(created.id);
  assert.ok(storedRow);
  assert.notEqual(storedRow.edit_token_hash, created.editToken);
  assert.equal(storedRow.edit_token_hash.length, 64);

  const getConfigRes = await api.fetch(
    new Request(`https://eclipsia.dpdns.org/api/configs/${created.id}`),
    env,
    ctx,
  );
  assert.equal(getConfigRes.status, 200);
  const configBody = (await getConfigRes.json()) as { config: Record<string, unknown> };
  assert.equal('editTokenHash' in configBody.config, false);
  assert.equal('edit_token_hash' in configBody.config, false);
  assert.equal(configBody.config.autoHideSetup, true);

  const readsBeforeMiss = fakeD1.getReadCount();
  const manifestRes1 = await api.fetch(
    new Request(`https://eclipsia.dpdns.org/m/${created.id}/manifest.json?cachebust=123`),
    env,
    ctx,
  );
  await flush();
  assert.equal(manifestRes1.status, 200);
  assert.equal(manifestRes1.headers.get('Access-Control-Allow-Origin'), '*');
  assert.equal(manifestRes1.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.ok(manifestRes1.headers.get('Cache-Control')?.includes('s-maxage=300'));
  const m1 = (await manifestRes1.json()) as {
    name: string;
    scrapers: { id: string; name: string }[];
  };
  assert.equal(m1.name, 'Eclipsia · Phone');
  assert.deepEqual(
    m1.scrapers.map((s) => s.id),
    ['soryn', 'hexion'],
  );
  assert.equal(m1.scrapers[0]?.name, 'Soryn.');
  assert.equal(fakeD1.getReadCount(), readsBeforeMiss + 1);

  const readsBeforeHit = fakeD1.getReadCount();
  const manifestRes2 = await api.fetch(
    new Request(`https://eclipsia.dpdns.org/m/${created.id}/manifest.json?foo=bar`),
    env,
    ctx,
  );
  assert.equal(manifestRes2.status, 200);
  assert.equal(fakeD1.getReadCount(), readsBeforeHit);

  for (const badToken of ['', 'short', 'wrong-token-of-different-length-1234567890']) {
    const forbidden = await api.fetch(
      new Request(`https://eclipsia.dpdns.org/api/configs/${created.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(badToken ? { 'X-Edit-Token': badToken } : {}),
        },
        body: JSON.stringify({
          mode: 'include',
          scraperIds: ['vornix'],
          autoHideIos: false,
          autoHideBdix: true,
        }),
      }),
      env,
      ctx,
    );
    assert.equal(forbidden.status, 403);
  }

  const patchRes = await api.fetch(
    new Request(`https://eclipsia.dpdns.org/api/configs/${created.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Edit-Token': created.editToken,
      },
      body: JSON.stringify({
        label: 'Living Room TV',
        mode: 'include',
        scraperIds: ['vornix', 'soryn'],
        autoHideIos: false,
        autoHideBdix: true,
        autoHideSetup: false,
      }),
    }),
    env,
    ctx,
  );
  assert.equal(patchRes.status, 200);
  assert.equal(fakeCache.entries.size, 0);

  const manifestRes3 = await api.fetch(
    new Request(`https://eclipsia.dpdns.org/m/${created.id}/manifest.json`),
    env,
    ctx,
  );
  const m3 = (await manifestRes3.json()) as { name: string; scrapers: { id: string }[] };
  assert.equal(m3.name, 'Eclipsia · Living Room TV');
  assert.deepEqual(
    m3.scrapers.map((s) => s.id),
    ['vornix', 'soryn'],
  );

  const missingManifest = await api.fetch(
    new Request('https://eclipsia.dpdns.org/m/missing1/manifest.json'),
    env,
    ctx,
  );
  assert.equal(missingManifest.status, 404);
});

test('upstream sync rejects poison-pill payloads and preserves last-known-good KV snapshot', async () => {
  const fakeKv = createFakeKv();
  const goodTimestamp = Date.now() - 60_000;
  await fakeKv.kv.put(
    UPSTREAM_KV_KEY,
    JSON.stringify({ manifest: upstreamManifest, fetchedAt: goodTimestamp }),
  );

  const badFetcher: typeof fetch = async () =>
    new Response(JSON.stringify({ name: 'Broken', version: '99.0.0', scrapers: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  const env = {
    UPSTREAM_KV: fakeKv.kv,
    UPSTREAM_MANIFEST_URL:
      'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json',
  };

  const result = await syncUpstreamManifest(env, badFetcher);
  assert.equal(result.ok, false);

  const retained = JSON.parse(fakeKv.store.get(UPSTREAM_KV_KEY) ?? '{}') as {
    fetchedAt: number;
    manifest: { version: string };
  };
  assert.equal(retained.fetchedAt, goodTimestamp);
  assert.equal(retained.manifest.version, '12.7.0');
});

test('POST /api/admin/sync enforces constant-time Bearer token and refreshes KV on success', async () => {
  const fakeD1 = createFakeD1();
  const fakeKv = createFakeKv();
  const { ctx } = createExecutionCtx();

  const updatedManifest = { ...upstreamManifest, version: '12.8.0' };
  const okFetcher: typeof fetch = async () =>
    new Response(JSON.stringify(updatedManifest), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  const env: Env = {
    DB: fakeD1.db,
    UPSTREAM_KV: fakeKv.kv,
    UPSTREAM_MANIFEST_URL:
      'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json',
    SYNC_SECRET: 'ci-webhook-secret-42',
  };

  const api = createApp({ fetcher: okFetcher, edgeCache: null });

  const unauth = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/admin/sync', {
      method: 'POST',
      headers: { Authorization: 'Bearer wrong' },
    }),
    env,
    ctx,
  );
  assert.equal(unauth.status, 401);

  const ok = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/admin/sync', {
      method: 'POST',
      headers: { Authorization: 'Bearer ci-webhook-secret-42' },
    }),
    env,
    ctx,
  );
  assert.equal(ok.status, 200);
  const body = (await ok.json()) as { synced: boolean; version: string; scraperCount: number };
  assert.equal(body.synced, true);
  assert.equal(body.version, '12.8.0');
  assert.equal(body.scraperCount, 51);
});

test('edge routes enforce Content-Type (415), X-Robots-Tag, and reject malformed :id before D1 or Cache', async () => {
  let dbTouched = false;
  let cacheTouched = false;

  const spyDb = {
    prepare() {
      dbTouched = true;
      throw new Error('DB should not be touched for invalid IDs');
    },
  } as unknown as D1Database;

  const spyCache = {
    async match() {
      cacheTouched = true;
      return undefined;
    },
    async put() {
      cacheTouched = true;
    },
    async delete() {
      cacheTouched = true;
      return false;
    },
  } as unknown as Cache;

  const fakeKv = createFakeKv();
  await fakeKv.kv.put(
    UPSTREAM_KV_KEY,
    JSON.stringify({ manifest: upstreamManifest, fetchedAt: Date.now() }),
  );
  const { ctx } = createExecutionCtx();

  const env: Env = {
    DB: spyDb,
    UPSTREAM_KV: fakeKv.kv,
    UPSTREAM_MANIFEST_URL:
      'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json',
  };

  const api = createApp({ edgeCache: spyCache });

  const badTypeRes = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/configs', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ mode: 'include', scraperIds: ['soryn'] }),
    }),
    env,
    ctx,
  );
  assert.equal(badTypeRes.status, 415);
  assert.equal(badTypeRes.headers.get('X-Robots-Tag'), 'noindex, nofollow');

  const badManifestRes = await api.fetch(
    new Request('https://eclipsia.dpdns.org/m/bad!id$drop/manifest.json'),
    env,
    ctx,
  );
  assert.equal(badManifestRes.status, 404);
  assert.equal(badManifestRes.headers.get('X-Robots-Tag'), 'noindex, nofollow');

  const badConfigRes = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/configs/x'),
    env,
    ctx,
  );
  assert.equal(badConfigRes.status, 404);

  assert.equal(dbTouched, false);
  assert.equal(cacheTouched, false);
});

test('POST /api/configs enforces per-IP rate limiting with 429 and Retry-After', async () => {
  const fakeD1 = createFakeD1();
  const fakeKv = createFakeKv();
  const { ctx } = createExecutionCtx();

  await fakeKv.kv.put(
    UPSTREAM_KV_KEY,
    JSON.stringify({ manifest: upstreamManifest, fetchedAt: Date.now() }),
  );

  const env: Env = {
    DB: fakeD1.db,
    UPSTREAM_KV: fakeKv.kv,
    UPSTREAM_MANIFEST_URL:
      'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json',
  };

  const api = createApp({
    edgeCache: null,
    rateLimiter: createRateLimiter({ maxRequests: 2, windowMs: 60_000 }),
  });

  const makeReq = (ip: string) =>
    new Request('https://eclipsia.dpdns.org/api/configs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': ip,
      },
      body: JSON.stringify({ mode: 'include', scraperIds: ['soryn'] }),
    });

  assert.equal((await api.fetch(makeReq('203.0.113.10'), env, ctx)).status, 201);
  assert.equal((await api.fetch(makeReq('203.0.113.10'), env, ctx)).status, 201);

  const limited = await api.fetch(makeReq('203.0.113.10'), env, ctx);
  assert.equal(limited.status, 429);
  const retryAfter = Number(limited.headers.get('Retry-After'));
  assert.ok(Number.isFinite(retryAfter) && retryAfter > 0);

  // Separate IP remains unaffected.
  assert.equal((await api.fetch(makeReq('203.0.113.11'), env, ctx)).status, 201);
});

test('GET /api/health returns safe readiness payload with Cache-Control: no-store and zero secrets', async () => {
  const fakeD1 = createFakeD1();
  const fakeKv = createFakeKv();
  const { ctx } = createExecutionCtx();

  await fakeKv.kv.put(
    UPSTREAM_KV_KEY,
    JSON.stringify({ manifest: upstreamManifest, fetchedAt: Date.now() }),
  );

  const env: Env = {
    DB: fakeD1.db,
    UPSTREAM_KV: fakeKv.kv,
    UPSTREAM_MANIFEST_URL:
      'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json',
    ADMIN_SYNC_SECRET: 'top-secret-do-not-leak',
  };

  const api = createApp({ edgeCache: null });
  const res = await api.fetch(new Request('https://eclipsia.dpdns.org/api/health'), env, ctx);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), null);

  const body = (await res.json()) as {
    ok: boolean;
    version: string;
    scraperCount: number;
    upstreamFresh: boolean;
  };
  assert.equal(body.ok, true);
  assert.equal(body.version, '12.7.0');
  assert.equal(body.scraperCount, 51);
  assert.equal(body.upstreamFresh, true);
  assert.equal(JSON.stringify(body).includes('top-secret'), false);
});

test('PATCH /api/configs/:id enforces per-IP rate limiting and ignores spoofed X-Forwarded-For', async () => {
  const fakeD1 = createFakeD1();
  const fakeKv = createFakeKv();
  const { ctx } = createExecutionCtx();

  await fakeKv.kv.put(
    UPSTREAM_KV_KEY,
    JSON.stringify({ manifest: upstreamManifest, fetchedAt: Date.now() }),
  );

  const env: Env = {
    DB: fakeD1.db,
    UPSTREAM_KV: fakeKv.kv,
    UPSTREAM_MANIFEST_URL:
      'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json',
  };

  const api = createApp({
    edgeCache: null,
    patchRateLimiter: createRateLimiter({ maxRequests: 2, windowMs: 60_000 }),
  });

  const createRes = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/configs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.7',
      },
      body: JSON.stringify({ mode: 'include', scraperIds: ['soryn'] }),
    }),
    env,
    ctx,
  );
  assert.equal(createRes.status, 201);
  assert.equal(createRes.headers.get('Access-Control-Allow-Origin'), null);
  const { id } = (await createRes.json()) as { id: string };

  const makePatch = (spoofedXff: string) =>
    new Request(`https://eclipsia.dpdns.org/api/configs/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Edit-Token': 'wrong-token-attempt-1234567890',
        'X-Forwarded-For': spoofedXff,
      },
      body: JSON.stringify({ mode: 'include', scraperIds: ['vornix'] }),
    });

  // Without CF-Connecting-IP, all requests collapse into the same 'local' bucket regardless of X-Forwarded-For.
  assert.equal((await api.fetch(makePatch('1.1.1.1'), env, ctx)).status, 403);
  assert.equal((await api.fetch(makePatch('2.2.2.2'), env, ctx)).status, 403);

  const limited = await api.fetch(makePatch('3.3.3.3'), env, ctx);
  assert.equal(limited.status, 429);
  const retryAfter = Number(limited.headers.get('Retry-After'));
  assert.ok(Number.isFinite(retryAfter) && retryAfter > 0);
});

test('POST /api/admin/sync fails closed (503) when unconfigured and honors ADMIN_SYNC_SECRET', async () => {
  const fakeD1 = createFakeD1();
  const fakeKv = createFakeKv();
  const { ctx } = createExecutionCtx();

  const okFetcher: typeof fetch = async () =>
    new Response(JSON.stringify(upstreamManifest), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  const api = createApp({ fetcher: okFetcher, edgeCache: null });

  const unconfiguredEnv: Env = {
    DB: fakeD1.db,
    UPSTREAM_KV: fakeKv.kv,
    UPSTREAM_MANIFEST_URL:
      'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json',
  };

  const failClosed = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/admin/sync', {
      method: 'POST',
      headers: { Authorization: 'Bearer anything' },
    }),
    unconfiguredEnv,
    ctx,
  );
  assert.equal(failClosed.status, 503);

  const configuredEnv: Env = {
    ...unconfiguredEnv,
    ADMIN_SYNC_SECRET: 'new-admin-secret-99',
  };

  const ok = await api.fetch(
    new Request('https://eclipsia.dpdns.org/api/admin/sync', {
      method: 'POST',
      headers: { Authorization: 'Bearer new-admin-secret-99' },
    }),
    configuredEnv,
    ctx,
  );
  assert.equal(ok.status, 200);
});
