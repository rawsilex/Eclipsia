// Strip query/header variance so match, put, and PATCH delete hit the identical edge cache slot.
export function canonicalManifestCacheKey(origin: string, configId: string): Request {
  const url = new URL(`/m/${encodeURIComponent(configId)}/manifest.json`, origin);
  return new Request(url.toString(), { method: 'GET' });
}

interface CloudflareCacheStorage {
  default?: Cache;
}

export function getDefaultEdgeCache(): Cache | null {
  if (typeof caches === 'undefined') {
    return null;
  }
  const storage = caches as unknown as CloudflareCacheStorage;
  return storage.default ?? null;
}
