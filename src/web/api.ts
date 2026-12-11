import type { ResolvedUpstream } from '../server/upstream';
import type { ConfigInput, ConfigRecord } from '../shared/schema';

export const SUPPORT_URL = 'https://coinsend.to/@eclipsia';
export const UPSTREAM_REPO_URL = 'https://codeberg.org/eclipsia/nuvio-plugin';
export const TELEGRAM_URL = 'https://t.me/eclipsia_nuvio';
export const NUVIO_HOME_URL = 'https://nuvio.tv';
export const NUVIO_WEB_SYNC_URL = 'https://nuvio.tv/account?tab=plugins';
export const OFFICIAL_FULL_MANIFEST_URL =
  'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json';

export {
  buildProfileSnapshot,
  getSavedTokenForId,
  loadSavedProfiles,
  mergeSavedProfiles,
  parseProfilesBundle,
  readLastSeenVersion,
  removeSavedProfile,
  type SavedProfile,
  SavedProfileSchema,
  type SavedProfileSnapshot,
  serializeProfilesBundle,
  snapshotToConfigInput,
  upsertSavedProfile,
  writeLastSeenVersion,
} from './lib/profiles';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (typeof data.error === 'string' && data.error.length > 0) {
      return data.error;
    }
  } catch {
    return `Request failed (${res.status})`;
  }
  return `Request failed (${res.status})`;
}

export async function fetchUpstream(): Promise<ResolvedUpstream> {
  const res = await fetch('/api/upstream', {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res), res.status);
  }
  return (await res.json()) as ResolvedUpstream;
}

export async function fetchConfig(id: string): Promise<ConfigRecord> {
  const res = await fetch(`/api/configs/${encodeURIComponent(id)}`, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res), res.status);
  }
  const data = (await res.json()) as { config: ConfigRecord };
  return data.config;
}

export interface CreateConfigResponse {
  id: string;
  editToken: string;
  manifestUrl: string;
  config: ConfigRecord;
}

export async function createConfig(input: ConfigInput): Promise<CreateConfigResponse> {
  const res = await fetch('/api/configs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res), res.status);
  }
  return (await res.json()) as CreateConfigResponse;
}

export async function patchConfig(
  id: string,
  input: ConfigInput,
  editToken: string,
): Promise<ConfigRecord> {
  const res = await fetch(`/api/configs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Edit-Token': editToken,
    },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res), res.status);
  }
  const data = (await res.json()) as { config: ConfigRecord };
  return data.config;
}

export function buildManifestUrl(id: string): string {
  return `${window.location.origin}/m/${encodeURIComponent(id)}/manifest.json`;
}

export function buildSecretEditUrl(id: string, editToken: string): string {
  // Keep token strictly in the URL hash fragment so it is never sent over HTTP or Referer headers.
  return `${window.location.origin}/edit/${encodeURIComponent(id)}#token=${encodeURIComponent(editToken)}`;
}
