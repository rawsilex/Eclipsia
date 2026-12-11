import { Hono } from 'hono';
import { compileManifest } from '../shared/compile';
import { type ConfigInput, ConfigInputSchema } from '../shared/schema';
import { canonicalManifestCacheKey, getDefaultEdgeCache } from './cache';
import {
  constantTimeStringEqual,
  generateEditToken,
  generateShortId,
  sha256Hex,
  verifyEditToken,
} from './crypto';
import { getConfigById, insertConfig, updateConfig } from './db';
import type { Env } from './env';
import { createRateLimiter, extractClientIp, type RateLimiter } from './rateLimit';
import { getUpstreamSnapshot, syncUpstreamManifest } from './upstream';

const MANIFEST_CACHE_CONTROL = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600';
const CONFIG_ID_PATTERN = /^[a-z0-9_-]{4,24}$/i;
const MAX_CONFIG_BODY_BYTES = 16_384;
const textEncoder = new TextEncoder();

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'X-Robots-Tag': 'noindex, nofollow',
};

function dedupeIds(ids: readonly string[]): string[] {
  return Array.from(new Set(ids));
}

function scheduleBackground(
  c: { executionCtx: { waitUntil: (promise: Promise<unknown>) => void } },
  promise: Promise<unknown>,
): void {
  try {
    c.executionCtx.waitUntil(promise);
  } catch {
    void promise;
  }
}

type JsonParseResult =
  | { ok: true; input: ConfigInput }
  | { ok: false; status: 400 | 413 | 415; error: string };

async function parseConfigInput(req: Request): Promise<JsonParseResult> {
  const contentType = req.headers.get('content-type') ?? '';
  const mediaType = contentType.split(';', 1)[0]?.trim().toLowerCase() ?? '';
  if (mediaType !== 'application/json') {
    return { ok: false, status: 415, error: 'Content-Type must be application/json.' };
  }

  const declaredLength = Number(req.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_CONFIG_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }

  if (textEncoder.encode(rawText).byteLength > MAX_CONFIG_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' };
  }

  const parsed = ConfigInputSchema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: parsed.error.issues[0]?.message ?? 'Invalid configuration payload.',
    };
  }

  return {
    ok: true,
    input: {
      ...parsed.data,
      scraperIds: dedupeIds(parsed.data.scraperIds),
      pinnedOrder: dedupeIds(parsed.data.pinnedOrder),
    },
  };
}

function buildManifestResponse(manifest: unknown): Response {
  return new Response(JSON.stringify(manifest), {
    status: 200,
    headers: {
      ...SECURITY_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Cache-Control': MANIFEST_CACHE_CONTROL,
    },
  });
}

export function createApp(options?: {
  fetcher?: typeof fetch;
  edgeCache?: Cache | null;
  rateLimiter?: RateLimiter;
  patchRateLimiter?: RateLimiter;
}) {
  const fetcher = options?.fetcher ?? fetch;
  const resolveCache = () =>
    options && 'edgeCache' in options ? (options.edgeCache ?? null) : getDefaultEdgeCache();
  const rateLimiter =
    options?.rateLimiter ?? createRateLimiter({ maxRequests: 20, windowMs: 60_000 });
  const patchRateLimiter =
    options?.patchRateLimiter ?? createRateLimiter({ maxRequests: 30, windowMs: 60_000 });

  const app = new Hono<{ Bindings: Env }>()
    .use('*', async (c, next) => {
      await next();
      for (const [header, value] of Object.entries(SECURITY_HEADERS)) {
        if (!c.res.headers.has(header)) {
          c.res.headers.set(header, value);
        }
      }
    })
    .onError((err, c) => {
      const cause =
        err instanceof Error && 'cause' in err
          ? String((err as { cause?: unknown }).cause)
          : undefined;
      console.error('[eclipsia] unhandled route error', {
        path: c.req.path,
        method: c.req.method,
        message: err.message,
        cause,
      });
      return c.json({ error: 'Unable to process request right now. Please try again.' }, 500);
    })
    .get('/api/health', async (c) => {
      const upstream = await getUpstreamSnapshot(c.env, fetcher);
      return c.json(
        {
          ok: true,
          version: upstream.manifest.version,
          scraperCount: upstream.manifest.scrapers.length,
          upstreamFresh: !upstream.isStale,
        },
        200,
        { 'Cache-Control': 'no-store' },
      );
    })
    .get('/api/upstream', async (c) => {
      const upstream = await getUpstreamSnapshot(c.env, fetcher);
      return c.json(upstream, 200, {
        'Cache-Control': 'public, max-age=30, stale-while-revalidate=120',
      });
    })
    .post('/api/configs', async (c) => {
      const limit = rateLimiter.check(extractClientIp(c.req.raw));
      if (!limit.allowed) {
        return c.json(
          {
            error:
              'Too many manifest profiles created recently. Please wait a moment and try again.',
          },
          429,
          { 'Retry-After': String(limit.retryAfterSeconds) },
        );
      }

      const parsed = await parseConfigInput(c.req.raw);
      if (!parsed.ok) {
        return c.json({ error: parsed.error }, parsed.status);
      }

      const upstream = await getUpstreamSnapshot(c.env, fetcher);
      const compiled = compileManifest(upstream.manifest, parsed.input);
      if (compiled.manifest.scrapers.length === 0) {
        return c.json(
          { error: 'Select at least 1 active scraper before generating a manifest URL.' },
          400,
        );
      }

      const editToken = generateEditToken();
      const editTokenHash = await sha256Hex(editToken);
      const now = Date.now();

      let id = generateShortId(7);
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const existing = await getConfigById(c.env.DB, id);
        if (!existing) break;
        id = generateShortId(7);
      }

      const config = await insertConfig(c.env.DB, {
        id,
        ...parsed.input,
        editTokenHash,
        now,
      });

      const origin = new URL(c.req.url).origin;
      return c.json(
        {
          id: config.id,
          editToken,
          manifestUrl: `${origin}/m/${config.id}/manifest.json`,
          config,
        },
        201,
      );
    })
    .get('/api/configs/:id', async (c) => {
      const id = c.req.param('id');
      if (!CONFIG_ID_PATTERN.test(id)) {
        return c.json({ error: 'Configuration not found.' }, 404);
      }
      const stored = await getConfigById(c.env.DB, id);
      if (!stored) {
        return c.json({ error: 'Configuration not found.' }, 404);
      }
      return c.json({ config: stored.record }, 200, {
        'Cache-Control': 'no-store',
      });
    })
    .patch('/api/configs/:id', async (c) => {
      const limit = patchRateLimiter.check(extractClientIp(c.req.raw));
      if (!limit.allowed) {
        return c.json(
          { error: 'Too many save attempts recently. Please wait a moment and try again.' },
          429,
          { 'Retry-After': String(limit.retryAfterSeconds) },
        );
      }

      const id = c.req.param('id');
      if (!CONFIG_ID_PATTERN.test(id)) {
        return c.json({ error: 'Configuration not found.' }, 404);
      }

      const stored = await getConfigById(c.env.DB, id);
      if (!stored) {
        return c.json({ error: 'Configuration not found.' }, 404);
      }

      const token = c.req.header('X-Edit-Token');
      const authorized = await verifyEditToken(token, stored.editTokenHash);
      if (!authorized) {
        return c.json(
          { error: 'Invalid or missing edit token. Save as a new copy to keep your changes.' },
          403,
        );
      }

      const parsed = await parseConfigInput(c.req.raw);
      if (!parsed.ok) {
        return c.json({ error: parsed.error }, parsed.status);
      }

      const upstream = await getUpstreamSnapshot(c.env, fetcher);
      const compiled = compileManifest(upstream.manifest, parsed.input);
      if (compiled.manifest.scrapers.length === 0) {
        return c.json({ error: 'At least 1 active scraper is required.' }, 400);
      }

      const updated = await updateConfig(c.env.DB, {
        id,
        ...parsed.input,
        now: Date.now(),
      });

      if (!updated) {
        return c.json({ error: 'Configuration not found.' }, 404);
      }

      const edgeCache = resolveCache();
      if (edgeCache) {
        const origin = new URL(c.req.url).origin;
        await edgeCache.delete(canonicalManifestCacheKey(origin, id));
      }

      return c.json({ config: updated }, 200);
    })
    .options('/m/:id/manifest.json', () => {
      return new Response(null, {
        status: 204,
        headers: {
          ...SECURITY_HEADERS,
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Max-Age': '86400',
        },
      });
    })
    .get('/m/:id/manifest.json', async (c) => {
      const id = c.req.param('id');
      if (!CONFIG_ID_PATTERN.test(id)) {
        return c.json({ error: 'Manifest not found.' }, 404, {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        });
      }

      const origin = new URL(c.req.url).origin;
      const cacheKey = canonicalManifestCacheKey(origin, id);
      const edgeCache = resolveCache();

      if (edgeCache) {
        const cachedResponse = await edgeCache.match(cacheKey);
        if (cachedResponse) {
          return cachedResponse;
        }
      }

      const [stored, upstream] = await Promise.all([
        getConfigById(c.env.DB, id),
        getUpstreamSnapshot(c.env, fetcher),
      ]);

      if (!stored) {
        return c.json({ error: 'Manifest not found.' }, 404, {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        });
      }

      const compiled = compileManifest(upstream.manifest, stored.record);
      const response = buildManifestResponse(compiled.manifest);

      if (edgeCache) {
        scheduleBackground(c, edgeCache.put(cacheKey, response.clone()));
      }

      return response;
    })
    .post('/api/admin/sync', async (c) => {
      const expectedSecret = c.env.ADMIN_SYNC_SECRET?.trim() || c.env.SYNC_SECRET?.trim() || '';
      if (expectedSecret.length === 0) {
        return c.json({ error: 'Admin sync secret is not configured.' }, 503);
      }

      const authHeader = c.req.header('Authorization') ?? '';
      const providedSecret = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const valid =
        providedSecret.length > 0 &&
        (await constantTimeStringEqual(providedSecret, expectedSecret));
      if (!valid) {
        return c.json({ error: 'Unauthorized.' }, 401);
      }

      const result = await syncUpstreamManifest(c.env, fetcher);
      if (!result.ok || !result.manifest) {
        return c.json({ error: result.error ?? 'Upstream sync failed.' }, 502);
      }

      return c.json(
        {
          synced: true,
          version: result.manifest.version,
          scraperCount: result.manifest.scrapers.length,
          fetchedAt: result.fetchedAt,
        },
        200,
      );
    });

  return app;
}

export const app = createApp();
export type AppType = typeof app;
