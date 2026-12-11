export interface Env {
  DB: D1Database;
  UPSTREAM_KV: KVNamespace;
  UPSTREAM_MANIFEST_URL: string;
  ADMIN_SYNC_SECRET?: string;
  SYNC_SECRET?: string;
}
