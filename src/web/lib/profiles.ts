import { z } from 'zod';
import { type ConfigInput, ConfigModeSchema, type ConfigRecord } from '../../shared/schema';

export const SavedProfileSnapshotSchema = z.object({
  mode: ConfigModeSchema,
  scraperIds: z.array(z.string().min(1).max(64)).max(500),
  pinnedOrder: z.array(z.string().min(1).max(64)).max(500).default([]),
  autoHideIos: z.boolean().default(false),
  autoHideBdix: z.boolean().default(true),
  autoHideSetup: z.boolean().default(false),
  activeCount: z.number().int().nonnegative().optional(),
});

export type SavedProfileSnapshot = z.infer<typeof SavedProfileSnapshotSchema>;

export const SavedProfileSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9_-]{4,24}$/i)
    .min(4)
    .max(24),
  label: z.string().max(64).nullable().catch(null),
  editToken: z.string().min(16).max(256),
  updatedAt: z.number().finite().nonnegative(),
  snapshot: SavedProfileSnapshotSchema.optional(),
});

export type SavedProfile = z.infer<typeof SavedProfileSchema>;

export const ProfileBundleSchema = z.object({
  format: z.literal('eclipsia-profiles-v1'),
  exportedAt: z.number().finite().nonnegative().optional(),
  profiles: z.array(SavedProfileSchema).max(30),
});

export type ProfileBundle = z.infer<typeof ProfileBundleSchema>;

const SAVED_PROFILES_KEY = 'eclipsia.saved.v1';
const LAST_SEEN_VERSION_KEY = 'eclipsia.lastSeenVersion.v1';

export function buildProfileSnapshot(
  config: Pick<
    ConfigRecord,
    'mode' | 'scraperIds' | 'pinnedOrder' | 'autoHideIos' | 'autoHideBdix' | 'autoHideSetup'
  >,
  activeCount?: number,
): SavedProfileSnapshot {
  return {
    mode: config.mode,
    scraperIds: [...config.scraperIds],
    pinnedOrder: [...config.pinnedOrder],
    autoHideIos: config.autoHideIos,
    autoHideBdix: config.autoHideBdix,
    autoHideSetup: config.autoHideSetup,
    ...(typeof activeCount === 'number' ? { activeCount } : {}),
  };
}

export function snapshotToConfigInput(
  label: string | null,
  snapshot: SavedProfileSnapshot,
): ConfigInput {
  return {
    label: label?.trim() ? label.trim() : null,
    mode: snapshot.mode,
    scraperIds: [...snapshot.scraperIds],
    pinnedOrder: [...snapshot.pinnedOrder],
    autoHideIos: snapshot.autoHideIos,
    autoHideBdix: snapshot.autoHideBdix,
    autoHideSetup: snapshot.autoHideSetup,
  };
}

export function loadSavedProfiles(): SavedProfile[] {
  try {
    const raw = window.localStorage.getItem(SAVED_PROFILES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const profiles: SavedProfile[] = [];
    for (const item of parsed) {
      const checked = SavedProfileSchema.safeParse(item);
      if (checked.success) {
        profiles.push(checked.data);
      }
    }
    return profiles.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

function writeSavedProfiles(profiles: SavedProfile[]): void {
  try {
    window.localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    return;
  }
}

export function upsertSavedProfile(profile: SavedProfile): SavedProfile[] {
  const current = loadSavedProfiles();
  const prev = current.find((item) => item.id === profile.id);
  const merged: SavedProfile = {
    ...profile,
    label: profile.label ?? prev?.label ?? null,
    snapshot: profile.snapshot ?? prev?.snapshot,
  };
  const rest = current.filter((item) => item.id !== profile.id);
  const next = [merged, ...rest].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 30);
  writeSavedProfiles(next);
  return next;
}

export function removeSavedProfile(id: string): SavedProfile[] {
  const next = loadSavedProfiles().filter((item) => item.id !== id);
  writeSavedProfiles(next);
  return next;
}

export function getSavedTokenForId(id: string): string | null {
  return loadSavedProfiles().find((item) => item.id === id)?.editToken ?? null;
}

export function serializeProfilesBundle(profiles: readonly SavedProfile[]): string {
  const bundle: ProfileBundle = {
    format: 'eclipsia-profiles-v1',
    exportedAt: Date.now(),
    profiles: [...profiles].slice(0, 30),
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseProfilesBundle(
  rawJson: string,
): { ok: true; profiles: SavedProfile[] } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson.trim());
  } catch {
    return { ok: false, error: 'Invalid JSON. Paste a valid Eclipsia profile backup.' };
  }

  const bundleResult = ProfileBundleSchema.safeParse(parsed);
  if (bundleResult.success) {
    return { ok: true, profiles: bundleResult.data.profiles };
  }

  const arrayResult = z.array(SavedProfileSchema).min(1).max(30).safeParse(parsed);
  if (arrayResult.success) {
    return { ok: true, profiles: arrayResult.data };
  }

  return { ok: false, error: 'Unrecognized backup format or invalid profile entries.' };
}

export function mergeSavedProfiles(incoming: readonly SavedProfile[]): {
  profiles: SavedProfile[];
  importedCount: number;
} {
  const current = loadSavedProfiles();
  const byId = new Map<string, SavedProfile>(current.map((p) => [p.id, p]));
  let importedCount = 0;

  for (const item of incoming) {
    const existing = byId.get(item.id);
    if (!existing || item.updatedAt >= existing.updatedAt) {
      byId.set(item.id, {
        ...item,
        snapshot: item.snapshot ?? existing?.snapshot,
      });
      importedCount += 1;
    }
  }

  const next = Array.from(byId.values())
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 30);
  writeSavedProfiles(next);
  return { profiles: next, importedCount };
}

export function readLastSeenVersion(): string | null {
  try {
    const val = window.localStorage.getItem(LAST_SEEN_VERSION_KEY)?.trim();
    return val ? val : null;
  } catch {
    return null;
  }
}

export function writeLastSeenVersion(version: string): void {
  try {
    window.localStorage.setItem(LAST_SEEN_VERSION_KEY, version);
  } catch {
    return;
  }
}
