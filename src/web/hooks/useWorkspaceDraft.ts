import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { compileManifest } from '../../shared/compile';
import {
  type NormalizedContentType,
  type NormalizedScraper,
  normalizeManifestScrapers,
} from '../../shared/normalize';
import { detectMatchingPresetId, type PresetDefinition } from '../../shared/presets';
import type { ConfigInput, ConfigMode } from '../../shared/schema';
import {
  ApiError,
  buildProfileSnapshot,
  createConfig,
  fetchConfig,
  fetchUpstream,
  patchConfig,
  readLastSeenVersion,
  type SavedProfile,
  snapshotToConfigInput,
  writeLastSeenVersion,
} from '../api';
import {
  batchSetInDraft,
  reorderDraft,
  switchDraftMode,
  toggleScraperInDraft,
} from '../lib/draftActions';
import {
  computeDraftDiff,
  createInitialDraft,
  type DraftDiff,
  type DraftState,
  draftsDiffer,
} from '../lib/draftDiff';
import { useSavedProfiles } from './useSavedProfiles';

export type { DraftDiff, DraftState } from '../lib/draftDiff';

export interface WorkspaceFilters {
  q: string;
  lang: string;
  type: NormalizedContentType | '';
  fmt: string;
}

interface DeliveryHandoff {
  id: string;
  token: string | null;
  wasUpdated: boolean;
}

let pendingDeliveryHandoff: DeliveryHandoff | null = null;

function readAndScrubHashToken(configId: string | null): string | null {
  if (!configId || typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (!hash) return null;

  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const token = params.get('token')?.trim() ?? '';
  if (!token) return null;

  // Strip the secret token from the address bar immediately so shared URLs or screenshots never leak it.
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  return token;
}

function formatMutationError(err: unknown, fallback: string): string {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'You appear to be offline. Reconnect and try again.';
  }
  if (err instanceof TypeError) {
    return 'Connection interrupted. Check your network and try again.';
  }
  return err instanceof Error && err.message ? err.message : fallback;
}

interface UseWorkspaceDraftOptions {
  configId: string | null;
  filters: WorkspaceFilters;
}

export function useWorkspaceDraft({ configId, filters }: UseWorkspaceDraftOptions) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { savedProfiles, saveProfile, removeProfile, exportProfilesJson, importProfilesJson } =
    useSavedProfiles();

  const [hashTokenByConfig, setHashTokenByConfig] = useState<{
    id: string | null;
    token: string | null;
  }>({ id: configId, token: null });
  const [userDraftState, setUserDraftState] = useState<{
    key: string;
    draft: DraftState;
  } | null>(null);
  const [undoState, setUndoState] = useState<{
    message: string;
    previousDraft: DraftState;
  } | null>(null);
  const [rejectedTokenForId, setRejectedTokenForId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [lastSeenVersion, setLastSeenVersion] = useState<string | null>(() =>
    readLastSeenVersion(),
  );
  const [deliveryState, setDeliveryState] = useState<{
    open: boolean;
    id: string | null;
    token: string | null;
    wasUpdated: boolean;
  }>(() => {
    if (configId && pendingDeliveryHandoff && pendingDeliveryHandoff.id === configId) {
      return {
        open: true,
        id: pendingDeliveryHandoff.id,
        token: pendingDeliveryHandoff.token,
        wasUpdated: pendingDeliveryHandoff.wasUpdated,
      };
    }
    return { open: false, id: null, token: null, wasUpdated: false };
  });

  const submitLockRef = useRef(false);
  const restoreLockRef = useRef(false);

  // Sync URL hash token and clear transient edit state cleanly whenever switching between profiles.
  useEffect(() => {
    const freshToken = readAndScrubHashToken(configId);
    if (configId && freshToken) {
      saveProfile({ id: configId, label: null, editToken: freshToken, updatedAt: Date.now() });
    }
    setHashTokenByConfig({ id: configId, token: freshToken });
    setErrorBanner(null);
    setRejectedTokenForId(null);
    setUndoState(null);
    setUserDraftState((cur) => {
      if (!cur) return null;
      const expectedPrefix = configId ? `edit:${configId}:` : 'new';
      return cur.key.startsWith(expectedPrefix) ? cur : null;
    });

    // Clear any cached error for this configId so switching from Setup/About/DMCA or Saved never flashes a stale 404.
    if (configId) {
      const cachedState = queryClient.getQueryState(['config', configId]);
      if (cachedState?.status === 'error') {
        queryClient.removeQueries({ queryKey: ['config', configId], exact: true });
      }
    }

    if (configId && pendingDeliveryHandoff && pendingDeliveryHandoff.id === configId) {
      setDeliveryState({
        open: true,
        id: pendingDeliveryHandoff.id,
        token: pendingDeliveryHandoff.token,
        wasUpdated: pendingDeliveryHandoff.wasUpdated,
      });
    } else {
      setDeliveryState((cur) =>
        cur.id !== configId ? { open: false, id: null, token: null, wasUpdated: false } : cur,
      );
    }
  }, [configId, queryClient, saveProfile]);

  const upstreamQuery = useQuery({
    queryKey: ['upstream'],
    queryFn: fetchUpstream,
    staleTime: 60_000,
  });

  const configQuery = useQuery({
    queryKey: ['config', configId],
    queryFn: () => fetchConfig(configId ?? ''),
    enabled: configId !== null,
    staleTime: 0,
    gcTime: 30_000,
    retry: (failureCount, err) =>
      !(err instanceof ApiError && err.status === 404) && failureCount < 1,
  });

  const upstream = upstreamQuery.data ?? null;
  const loadedConfig = configId ? (configQuery.data ?? null) : null;
  const normalizedScrapers = upstream ? normalizeManifestScrapers(upstream.manifest.scrapers) : [];
  const scraperById = new Map(normalizedScrapers.map((s) => [s.id, s]));

  useEffect(() => {
    if (upstream && lastSeenVersion === null) {
      writeLastSeenVersion(upstream.manifest.version);
      setLastSeenVersion(upstream.manifest.version);
    }
  }, [upstream, lastSeenVersion]);

  const savedEntryForCurrent = configId
    ? (savedProfiles.find((item) => item.id === configId) ?? null)
    : null;

  // Keep the local snapshot up to date whenever a saved profile loads from the server.
  useEffect(() => {
    if (!configId || !loadedConfig || !savedEntryForCurrent) return;
    if (savedEntryForCurrent.snapshot && savedEntryForCurrent.updatedAt >= loadedConfig.updatedAt) {
      return;
    }
    saveProfile({
      id: loadedConfig.id,
      label: loadedConfig.label,
      editToken: savedEntryForCurrent.editToken,
      updatedAt: loadedConfig.updatedAt,
      snapshot: buildProfileSnapshot(loadedConfig),
    });
  }, [configId, loadedConfig, savedEntryForCurrent, saveProfile]);

  const upstreamUpdateNotice =
    upstream && lastSeenVersion && lastSeenVersion !== upstream.manifest.version
      ? { fromVersion: lastSeenVersion, toVersion: upstream.manifest.version }
      : null;

  function dismissUpstreamUpdate() {
    if (!upstream) return;
    writeLastSeenVersion(upstream.manifest.version);
    setLastSeenVersion(upstream.manifest.version);
  }

  const baselineDraft = createInitialDraft(normalizedScrapers, loadedConfig);
  const draftKey = configId ? `edit:${configId}:${loadedConfig?.updatedAt ?? 'pending'}` : 'new';
  const draft =
    userDraftState && userDraftState.key === draftKey ? userDraftState.draft : baselineDraft;

  const hasUnsavedChanges =
    configId !== null && loadedConfig !== null && draftsDiffer(draft, baselineDraft);

  function updateDraft(updater: (current: DraftState) => DraftState, undoMessage?: string) {
    setErrorBanner(null);
    const nextDraft = updater(draft);
    setUndoState(undoMessage ? { message: undoMessage, previousDraft: draft } : null);
    setUserDraftState({ key: draftKey, draft: nextDraft });
  }

  const candidateToken =
    configId === null
      ? null
      : hashTokenByConfig.id === configId && hashTokenByConfig.token
        ? hashTokenByConfig.token
        : (savedEntryForCurrent?.editToken ?? null);
  const activeEditToken = rejectedTokenForId === configId ? null : candidateToken;
  const isReadOnlyEdit = configId !== null && loadedConfig !== null && activeEditToken === null;

  const compiledResult = upstream ? compileManifest(upstream.manifest, draft) : null;
  const baselineCompiled =
    upstream && hasUnsavedChanges ? compileManifest(upstream.manifest, baselineDraft) : null;

  const activeScrapers = compiledResult
    ? compiledResult.manifest.scrapers
        .map((raw) => scraperById.get(raw.id))
        .filter((item): item is NormalizedScraper => item !== undefined)
    : [];
  const activeIdSet = new Set(activeScrapers.map((s) => s.id));
  const activeRankById = new Map<string, number>();
  activeScrapers.forEach((scraper, index) => {
    activeRankById.set(scraper.id, index + 1);
  });

  const draftDiff: DraftDiff | null =
    hasUnsavedChanges && baselineCompiled
      ? computeDraftDiff(
          activeIdSet,
          new Set(baselineCompiled.manifest.scrapers.map((s) => s.id)),
          draft,
          baselineDraft,
        )
      : null;

  const activePresetId =
    normalizedScrapers.length > 0 ? detectMatchingPresetId(normalizedScrapers, draft) : null;

  const createMutation = useMutation({
    mutationFn: (payload: ConfigInput) => createConfig(payload),
    onSuccess: (created) => {
      const count = upstream
        ? compileManifest(upstream.manifest, created.config).manifest.scrapers.length
        : undefined;
      saveProfile({
        id: created.id,
        label: created.config.label,
        editToken: created.editToken,
        updatedAt: created.config.updatedAt,
        snapshot: buildProfileSnapshot(created.config, count),
      });
      queryClient.setQueryData(['config', created.id], created.config);
      setHashTokenByConfig({ id: created.id, token: created.editToken });
      setRejectedTokenForId(null);
      setUndoState(null);
      pendingDeliveryHandoff = { id: created.id, token: created.editToken, wasUpdated: false };
      setDeliveryState({
        open: true,
        id: created.id,
        token: created.editToken,
        wasUpdated: false,
      });
      void navigate({
        to: '/edit/$id',
        params: { id: created.id },
        search: {
          q: filters.q || undefined,
          lang: filters.lang || undefined,
          type: filters.type || undefined,
          fmt: filters.fmt || undefined,
        },
        replace: true,
      });
    },
    onError: (err) => {
      setErrorBanner(formatMutationError(err, 'Could not save your lineup right now.'));
    },
    onSettled: () => {
      submitLockRef.current = false;
    },
  });

  const patchMutation = useMutation({
    mutationFn: ({ id, payload, token }: { id: string; payload: ConfigInput; token: string }) =>
      patchConfig(id, payload, token),
    onSuccess: (updated, variables) => {
      const count = upstream
        ? compileManifest(upstream.manifest, updated).manifest.scrapers.length
        : undefined;
      saveProfile({
        id: updated.id,
        label: updated.label,
        editToken: variables.token,
        updatedAt: updated.updatedAt,
        snapshot: buildProfileSnapshot(updated, count),
      });
      queryClient.setQueryData(['config', updated.id], updated);
      setUserDraftState(null);
      setUndoState(null);
      setDeliveryState({
        open: true,
        id: updated.id,
        token: variables.token,
        wasUpdated: true,
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 403 && configId) {
        setRejectedTokenForId(configId);
        setErrorBanner(
          'This device does not have permission to edit this link. Tap Save as New Copy to keep your picks.',
        );
        return;
      }
      setErrorBanner(formatMutationError(err, 'Could not save changes.'));
    },
    onSettled: () => {
      submitLockRef.current = false;
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (profile: SavedProfile) => {
      if (!profile.snapshot) {
        throw new Error('No local backup snapshot is available for this saved lineup.');
      }
      const created = await createConfig(snapshotToConfigInput(profile.label, profile.snapshot));
      return { oldId: profile.id, created };
    },
    onSuccess: ({ oldId, created }) => {
      removeProfile(oldId);
      const count = upstream
        ? compileManifest(upstream.manifest, created.config).manifest.scrapers.length
        : undefined;
      saveProfile({
        id: created.id,
        label: created.config.label,
        editToken: created.editToken,
        updatedAt: created.config.updatedAt,
        snapshot: buildProfileSnapshot(created.config, count),
      });
      queryClient.removeQueries({ queryKey: ['config', oldId], exact: true });
      queryClient.setQueryData(['config', created.id], created.config);
      pendingDeliveryHandoff = { id: created.id, token: created.editToken, wasUpdated: false };
      void navigate({
        to: '/edit/$id',
        params: { id: created.id },
        search: {},
        replace: true,
      });
    },
    onError: (err) => {
      setErrorBanner(formatMutationError(err, 'Could not restore this lineup.'));
    },
    onSettled: () => {
      restoreLockRef.current = false;
    },
  });

  const isSaving = createMutation.isPending || patchMutation.isPending || restoreMutation.isPending;
  const canSave = activeScrapers.length > 0 && upstream !== null;

  function handleSubmit() {
    if (!canSave || isSaving || submitLockRef.current) return;
    submitLockRef.current = true;
    setErrorBanner(null);
    const payload: ConfigInput = {
      label: draft.label.trim() ? draft.label.trim() : null,
      mode: draft.mode,
      scraperIds: draft.scraperIds,
      pinnedOrder: draft.pinnedOrder,
      autoHideIos: draft.autoHideIos,
      autoHideBdix: draft.autoHideBdix,
      autoHideSetup: draft.autoHideSetup,
    };

    if (configId && activeEditToken) {
      patchMutation.mutate({ id: configId, payload, token: activeEditToken });
      return;
    }
    createMutation.mutate(payload);
  }

  function handleToggleScraper(id: string) {
    updateDraft((cur) => toggleScraperInDraft(cur, id));
  }

  function handleBatchSet(ids: readonly string[], enable: boolean) {
    if (ids.length === 0) return;
    const label = `${enable ? 'Turned on' : 'Turned off'} ${ids.length} ${
      ids.length === 1 ? 'source' : 'sources'
    }`;
    updateDraft((cur) => batchSetInDraft(cur, ids, enable), label);
  }

  function handleModeChange(nextMode: ConfigMode) {
    if (nextMode === draft.mode) return;
    updateDraft((cur) =>
      switchDraftMode(cur, nextMode, normalizedScrapers, activeScrapers, activeIdSet),
    );
  }

  function handleReorder(nextActiveOrder: string[]) {
    updateDraft((cur) => reorderDraft(cur, nextActiveOrder));
  }

  function handleSelectPreset(preset: PresetDefinition) {
    updateDraft(
      (cur) => ({ ...cur, ...preset.build(normalizedScrapers) }),
      `Applied ${preset.label} preset`,
    );
  }

  function handleClearAll() {
    updateDraft(
      (cur) => ({ ...cur, mode: 'include', scraperIds: [], pinnedOrder: [] }),
      'Cleared all selections',
    );
  }

  function handleUndo() {
    if (!undoState) return;
    setUserDraftState({ key: draftKey, draft: undoState.previousDraft });
    setUndoState(null);
  }

  function handleDiscardChanges() {
    setUserDraftState(null);
    setUndoState(null);
    setErrorBanner(null);
  }

  function handleGoHome() {
    pendingDeliveryHandoff = null;
    setUserDraftState(null);
    setUndoState(null);
    setErrorBanner(null);
    setRejectedTokenForId(null);
    setDeliveryState({ open: false, id: null, token: null, wasUpdated: false });
    void navigate({ to: '/', search: {} });
  }

  function handleSelectSavedProfile(id: string) {
    pendingDeliveryHandoff = null;
    setUserDraftState(null);
    setUndoState(null);
    setErrorBanner(null);
    setRejectedTokenForId(null);
    setDeliveryState({ open: false, id: null, token: null, wasUpdated: false });
    const cachedState = queryClient.getQueryState(['config', id]);
    if (cachedState?.status === 'error') {
      queryClient.removeQueries({ queryKey: ['config', id], exact: true });
    } else {
      void queryClient.invalidateQueries({ queryKey: ['config', id], exact: true });
    }
    void navigate({ to: '/edit/$id', params: { id }, search: {} });
  }

  function openCurrentDelivery() {
    if (!configId) return;
    setDeliveryState({ open: true, id: configId, token: activeEditToken, wasUpdated: false });
  }

  function setDeliveryOpen(open: boolean) {
    if (!open) pendingDeliveryHandoff = null;
    setDeliveryState((cur) => ({ ...cur, open }));
  }

  const ctaLabel =
    configId === null ? 'Get Nuvio Link' : isReadOnlyEdit ? 'Save as New Copy' : 'Save Changes';

  return {
    upstreamQuery,
    configQuery,
    upstream,
    upstreamUpdateNotice,
    dismissUpstreamUpdate,
    loadedConfig,
    savedEntryForCurrent,
    normalizedScrapers,
    draft,
    updateDraft,
    hasUnsavedChanges,
    draftDiff,
    isReadOnlyEdit,
    compiledResult,
    activeScrapers,
    activeIdSet,
    activeRankById,
    activePresetId,
    savedProfiles,
    exportProfilesJson,
    importProfilesJson,
    undoState,
    dismissUndo: () => setUndoState(null),
    errorBanner,
    deliveryState,
    setDeliveryOpen,
    openCurrentDelivery,
    isSaving,
    isRestoring: restoreMutation.isPending,
    canSave,
    ctaLabel,
    handleSubmit,
    handleToggleScraper,
    handleBatchSet,
    handleModeChange,
    handleReorder,
    handleSelectPreset,
    handleClearAll,
    handleUndo,
    handleDiscardChanges,
    handleGoHome,
    handleRemoveSavedProfile: removeProfile,
    handleSelectSavedProfile,
    handleRestoreSavedProfile: (profile: SavedProfile) => {
      if (restoreMutation.isPending || restoreLockRef.current) return;
      restoreLockRef.current = true;
      restoreMutation.mutate(profile);
    },
  };
}
