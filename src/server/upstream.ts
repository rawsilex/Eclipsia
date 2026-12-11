import fallbackManifestJson from '../shared/fallback-manifest.json';
import {
  type UpstreamManifest,
  UpstreamManifestSchema,
  type UpstreamSnapshot,
  UpstreamSnapshotSchema,
} from '../shared/schema';
import type { Env } from './env';

export const UPSTREAM_KV_KEY = 'upstream:manifest:v1';
const UPSTREAM_FETCH_TIMEOUT_MS = 8_000;
const STALE_THRESHOLD_MS = 30 * 60 * 1_000;

export type UpstreamSource = 'kv' | 'live' | 'fallback';

export interface ResolvedUpstream {
  manifest: UpstreamManifest;
  fetchedAt: number;
  isStale: boolean;
  source: UpstreamSource;
}

export interface SyncResult {
  ok: boolean;
  manifest?: UpstreamManifest;
  fetchedAt?: number;
  error?: string;
}

const bundledFallbackManifest = UpstreamManifestSchema.parse(fallbackManifestJson);

// Coalesce concurrent cold-KV misses in the same Worker isolate into one upstream fetch.
let inflightColdFetch: Promise<ResolvedUpstream> | null = null;

async function readKvSnapshot(kv: KVNamespace): Promise<UpstreamSnapshot | null> {
  try {
    const raw = await kv.get(UPSTREAM_KV_KEY, 'json');
    if (!raw) return null;
    const parsed = UpstreamSnapshotSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch (error) {
    console.warn('[eclipsia] failed reading upstream KV snapshot', {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

export async function syncUpstreamManifest(
  env: Pick<Env, 'UPSTREAM_KV' | 'UPSTREAM_MANIFEST_URL'>,
  fetcher: typeof fetch = fetch,
): Promise<SyncResult> {
  const url = env.UPSTREAM_MANIFEST_URL;
  try {
    const response = await fetcher(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Eclipsia-Manifest-Edge/1.0 (+https://eclipsia.dpdns.org)',
      },
      signal: AbortSignal.timeout(UPSTREAM_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      const error = `Upstream responded with HTTP ${response.status}`;
      console.warn('[eclipsia] upstream sync failed; keeping previous KV snapshot', { error, url });
      return { ok: false, error };
    }

    const json: unknown = await response.json();
    const parsed = UpstreamManifestSchema.safeParse(json);
    if (!parsed.success) {
      const error = `Upstream manifest schema validation failed: ${parsed.error.issues[0]?.message ?? 'invalid payload'}`;
      console.warn('[eclipsia] poison-pill upstream payload rejected; keeping KV snapshot', {
        error,
        url,
      });
      return { ok: false, error };
    }

    const fetchedAt = Date.now();
    const snapshot: UpstreamSnapshot = { manifest: parsed.data, fetchedAt };
    await env.UPSTREAM_KV.put(UPSTREAM_KV_KEY, JSON.stringify(snapshot));
    return { ok: true, manifest: parsed.data, fetchedAt };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('[eclipsia] upstream sync threw; keeping previous KV snapshot', {
      error: message,
      url,
    });
    return { ok: false, error: message };
  }
}

export async function getUpstreamSnapshot(
  env: Pick<Env, 'UPSTREAM_KV' | 'UPSTREAM_MANIFEST_URL'>,
  fetcher: typeof fetch = fetch,
): Promise<ResolvedUpstream> {
  const cached = await readKvSnapshot(env.UPSTREAM_KV);
  if (cached) {
    return {
      manifest: cached.manifest,
      fetchedAt: cached.fetchedAt,
      isStale: Date.now() - cached.fetchedAt > STALE_THRESHOLD_MS,
      source: 'kv',
    };
  }

  if (!inflightColdFetch) {
    inflightColdFetch = (async () => {
      const synced = await syncUpstreamManifest(env, fetcher);
      if (synced.ok && synced.manifest && synced.fetchedAt !== undefined) {
        return {
          manifest: synced.manifest,
          fetchedAt: synced.fetchedAt,
          isStale: false,
          source: 'live' as const,
        };
      }
      return {
        manifest: bundledFallbackManifest,
        fetchedAt: 0,
        isStale: true,
        source: 'fallback' as const,
      };
    })().finally(() => {
      inflightColdFetch = null;
    });
  }

  return inflightColdFetch;
}
