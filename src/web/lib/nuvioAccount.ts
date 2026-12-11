const NUVIO_API_URL = 'https://api.nuvio.tv';
const NUVIO_PUBLISHABLE_KEY = 'sb_publishable_1Clq8rlTVACkdcZuqr6_AD__xUUC_EN';
const NUVIO_SESSION_KEY = 'eclipsia.nuvio.session.v1';
const REFRESH_SKEW_MS = 30_000;

export interface NuvioUser {
  id: string;
  email: string;
}

export interface NuvioSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: NuvioUser | null;
}

export interface NuvioProfile {
  profile_index: number;
  name: string;
}

export interface NuvioRemotePlugin {
  id?: string;
  url: string;
  name?: string;
  enabled?: boolean;
  sort_order?: number;
  repo_type?: string;
}

interface RawAuthResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: { id?: string; email?: string };
}

function parseApiError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const record = payload as Record<string, unknown>;
  for (const key of ['error_description', 'msg', 'message', 'error']) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return fallback;
}

function normalizePluginUrl(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

function toSession(raw: RawAuthResponse | null): NuvioSession | null {
  if (!raw?.access_token) return null;
  const expiresSec = Number(raw.expires_in) || 3600;
  return {
    accessToken: raw.access_token,
    refreshToken: raw.refresh_token ?? '',
    expiresAt: Date.now() + expiresSec * 1000,
    user: raw.user?.id && raw.user?.email ? { id: raw.user.id, email: raw.user.email } : null,
  };
}

export function loadNuvioSession(): NuvioSession | null {
  try {
    const raw = window.sessionStorage.getItem(NUVIO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NuvioSession>;
    if (typeof parsed.accessToken !== 'string' || typeof parsed.expiresAt !== 'number') {
      return null;
    }
    return {
      accessToken: parsed.accessToken,
      refreshToken: typeof parsed.refreshToken === 'string' ? parsed.refreshToken : '',
      expiresAt: parsed.expiresAt,
      user: parsed.user ?? null,
    };
  } catch {
    return null;
  }
}

export function saveNuvioSession(session: NuvioSession): void {
  try {
    window.sessionStorage.setItem(NUVIO_SESSION_KEY, JSON.stringify(session));
  } catch {
    return;
  }
}

export function clearNuvioSession(): void {
  try {
    window.sessionStorage.removeItem(NUVIO_SESSION_KEY);
  } catch {
    return;
  }
}

async function nuvioRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; token?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    apikey: NUVIO_PUBLISHABLE_KEY,
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${NUVIO_API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      referrerPolicy: 'no-referrer',
    });
  } catch {
    throw new Error(
      'Could not reach Nuvio right now. Check your connection or open nuvio.tv directly.',
    );
  }

  let payload: unknown = null;
  if (res.status !== 204) {
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    throw new Error(parseApiError(payload, `Nuvio request failed (${res.status})`));
  }

  return payload as T;
}

export async function signInNuvio(email: string, password: string): Promise<NuvioSession> {
  const raw = await nuvioRequest<RawAuthResponse>('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: { email: email.trim(), password },
  });
  const session = toSession(raw);
  if (!session) {
    throw new Error('Sign in did not return a session. Please check your credentials.');
  }
  saveNuvioSession(session);
  return session;
}

export async function signUpNuvio(
  email: string,
  password: string,
): Promise<{ session: NuvioSession | null; needsConfirmation: boolean }> {
  const raw = await nuvioRequest<RawAuthResponse>('/auth/v1/signup', {
    method: 'POST',
    body: { email: email.trim(), password },
  });
  const session = toSession(raw);
  if (session) {
    saveNuvioSession(session);
    return { session, needsConfirmation: false };
  }
  return { session: null, needsConfirmation: true };
}

export async function ensureFreshNuvioToken(): Promise<string | null> {
  const session = loadNuvioSession();
  if (!session) return null;
  if (Date.now() < session.expiresAt - REFRESH_SKEW_MS) {
    return session.accessToken;
  }
  if (!session.refreshToken) {
    clearNuvioSession();
    return null;
  }
  try {
    const raw = await nuvioRequest<RawAuthResponse>('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: session.refreshToken },
    });
    const next = toSession(raw);
    if (!next) {
      clearNuvioSession();
      return null;
    }
    if (!next.user) next.user = session.user;
    saveNuvioSession(next);
    return next.accessToken;
  } catch {
    clearNuvioSession();
    return null;
  }
}

export async function signOutNuvio(): Promise<void> {
  const token = await ensureFreshNuvioToken();
  clearNuvioSession();
  if (!token) return;
  try {
    await nuvioRequest('/auth/v1/logout', { method: 'POST', token });
  } catch {
    return;
  }
}

export async function fetchNuvioProfiles(token: string): Promise<NuvioProfile[]> {
  const raw = await nuvioRequest<unknown>('/rest/v1/rpc/sync_pull_profiles', {
    method: 'POST',
    token,
    body: {},
  });
  if (!Array.isArray(raw) || raw.length === 0) {
    return [{ profile_index: 1, name: 'Default Profile' }];
  }
  return raw.map((item, idx) => {
    const rec = (item ?? {}) as Record<string, unknown>;
    const profileIndex = Number(rec.profile_index ?? rec.id ?? idx + 1) || idx + 1;
    const name =
      typeof rec.name === 'string' && rec.name.trim().length > 0
        ? rec.name.trim()
        : `Profile ${profileIndex}`;
    return { profile_index: profileIndex, name };
  });
}

export async function pushPluginToNuvioProfile(options: {
  token: string;
  profileIndex: number;
  manifestUrl: string;
  pluginName: string;
}): Promise<{ status: 'added' | 'already-present'; totalPlugins: number }> {
  const { token, profileIndex, manifestUrl, pluginName } = options;
  const existingRaw = await nuvioRequest<unknown>(
    `/rest/v1/plugins?select=*&profile_id=eq.${encodeURIComponent(String(profileIndex))}&order=sort_order`,
    { token },
  );
  const existing: NuvioRemotePlugin[] = Array.isArray(existingRaw)
    ? (existingRaw as NuvioRemotePlugin[])
    : [];

  const targetNorm = normalizePluginUrl(manifestUrl);
  if (existing.some((plugin) => normalizePluginUrl(plugin.url ?? '') === targetNorm)) {
    return { status: 'already-present', totalPlugins: existing.length };
  }

  const maxSort = existing.reduce((max, item) => Math.max(max, Number(item.sort_order) || 0), -1);
  const payload = existing
    .map((p) => ({
      url: p.url,
      name: p.name || undefined,
      enabled: p.enabled !== false,
      sort_order: Number(p.sort_order) || 0,
      repo_type: p.repo_type || undefined,
    }))
    .concat([
      {
        url: manifestUrl,
        name: pluginName,
        enabled: true,
        sort_order: maxSort + 1,
        repo_type: 'remote',
      },
    ]);

  await nuvioRequest('/rest/v1/rpc/sync_push_plugins', {
    method: 'POST',
    token,
    body: {
      p_profile_id: profileIndex,
      p_plugins: payload,
    },
  });

  return { status: 'added', totalPlugins: payload.length };
}
