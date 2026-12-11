import type { NormalizedScraper } from '../../shared/normalize';
import { PRESETS } from '../../shared/presets';
import type { ConfigMode, ConfigRecord } from '../../shared/schema';

export interface DraftState {
  label: string;
  mode: ConfigMode;
  scraperIds: string[];
  pinnedOrder: string[];
  autoHideIos: boolean;
  autoHideBdix: boolean;
  autoHideSetup: boolean;
}

export interface DraftDiff {
  added: number;
  removed: number;
  settingsChanged: boolean;
  summary: string | null;
}

export function createInitialDraft(
  scrapers: readonly NormalizedScraper[],
  existingConfig: ConfigRecord | null,
): DraftState {
  if (existingConfig) {
    return {
      label: existingConfig.label ?? '',
      mode: existingConfig.mode,
      scraperIds: [...existingConfig.scraperIds],
      pinnedOrder: [...existingConfig.pinnedOrder],
      autoHideIos: existingConfig.autoHideIos,
      autoHideBdix: existingConfig.autoHideBdix,
      autoHideSetup: existingConfig.autoHideSetup,
    };
  }

  const recommended = PRESETS[0]?.build(scrapers) ?? {
    mode: 'include' as const,
    scraperIds: scrapers.slice(0, 12).map((s) => s.id),
    pinnedOrder: [],
    autoHideIos: false,
    autoHideBdix: true,
    autoHideSetup: false,
  };

  return {
    label: '',
    ...recommended,
  };
}

export function draftsDiffer(a: DraftState, b: DraftState): boolean {
  if (
    a.label.trim() !== b.label.trim() ||
    a.mode !== b.mode ||
    a.autoHideIos !== b.autoHideIos ||
    a.autoHideBdix !== b.autoHideBdix ||
    a.autoHideSetup !== b.autoHideSetup ||
    a.scraperIds.length !== b.scraperIds.length ||
    a.pinnedOrder.length !== b.pinnedOrder.length
  ) {
    return true;
  }
  return (
    a.scraperIds.some((id, idx) => id !== b.scraperIds[idx]) ||
    a.pinnedOrder.some((id, idx) => id !== b.pinnedOrder[idx])
  );
}

export function computeDraftDiff(
  currentIds: ReadonlySet<string>,
  baselineIds: ReadonlySet<string>,
  draft: DraftState,
  baseline: DraftState,
): DraftDiff {
  let added = 0;
  let removed = 0;
  for (const id of currentIds) {
    if (!baselineIds.has(id)) added += 1;
  }
  for (const id of baselineIds) {
    if (!currentIds.has(id)) removed += 1;
  }

  const orderChanged =
    draft.scraperIds.length === baseline.scraperIds.length &&
    draft.scraperIds.some((id, idx) => id !== baseline.scraperIds[idx]);
  const settingsChanged =
    draft.label.trim() !== baseline.label.trim() ||
    draft.mode !== baseline.mode ||
    draft.autoHideIos !== baseline.autoHideIos ||
    draft.autoHideBdix !== baseline.autoHideBdix ||
    draft.autoHideSetup !== baseline.autoHideSetup ||
    orderChanged;

  const parts: string[] = [];
  if (added > 0) parts.push(`+${added}`);
  if (removed > 0) parts.push(`−${removed}`);
  if (parts.length === 0 && settingsChanged) parts.push('Settings edited');

  return {
    added,
    removed,
    settingsChanged,
    summary: parts.length > 0 ? parts.join(' · ') : null,
  };
}
