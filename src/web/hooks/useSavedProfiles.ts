import { useState } from 'react';
import {
  loadSavedProfiles,
  mergeSavedProfiles,
  parseProfilesBundle,
  removeSavedProfile,
  type SavedProfile,
  serializeProfilesBundle,
  upsertSavedProfile,
} from '../lib/profiles';

export function useSavedProfiles() {
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>(() => loadSavedProfiles());

  function saveProfile(profile: SavedProfile) {
    setSavedProfiles(upsertSavedProfile(profile));
  }

  function removeProfile(id: string) {
    setSavedProfiles(removeSavedProfile(id));
  }

  function exportProfilesJson(): string {
    return serializeProfilesBundle(savedProfiles);
  }

  function importProfilesJson(
    rawJson: string,
  ): { ok: true; importedCount: number } | { ok: false; error: string } {
    const parsed = parseProfilesBundle(rawJson);
    if (!parsed.ok) return parsed;
    const { profiles, importedCount } = mergeSavedProfiles(parsed.profiles);
    setSavedProfiles(profiles);
    return { ok: true, importedCount };
  }

  return {
    savedProfiles,
    saveProfile,
    removeProfile,
    exportProfilesJson,
    importProfilesJson,
  };
}
