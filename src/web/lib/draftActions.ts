import type { NormalizedScraper } from '../../shared/normalize';
import type { ConfigMode } from '../../shared/schema';
import type { DraftState } from './draftDiff';

export function toggleScraperInDraft(cur: DraftState, id: string): DraftState {
  if (cur.mode === 'include') {
    const exists = cur.scraperIds.includes(id);
    return {
      ...cur,
      scraperIds: exists ? cur.scraperIds.filter((item) => item !== id) : [...cur.scraperIds, id],
    };
  }
  const isExcluded = cur.scraperIds.includes(id);
  return {
    ...cur,
    scraperIds: isExcluded ? cur.scraperIds.filter((item) => item !== id) : [...cur.scraperIds, id],
    pinnedOrder: isExcluded ? cur.pinnedOrder : cur.pinnedOrder.filter((item) => item !== id),
  };
}

export function batchSetInDraft(
  cur: DraftState,
  ids: readonly string[],
  enable: boolean,
): DraftState {
  const idSet = new Set(ids);
  if (cur.mode === 'include') {
    if (enable) {
      const existing = new Set(cur.scraperIds);
      return {
        ...cur,
        scraperIds: [...cur.scraperIds, ...ids.filter((id) => !existing.has(id))],
      };
    }
    return { ...cur, scraperIds: cur.scraperIds.filter((id) => !idSet.has(id)) };
  }

  if (enable) {
    return { ...cur, scraperIds: cur.scraperIds.filter((id) => !idSet.has(id)) };
  }
  const existingExcluded = new Set(cur.scraperIds);
  return {
    ...cur,
    scraperIds: [...cur.scraperIds, ...ids.filter((id) => !existingExcluded.has(id))],
    pinnedOrder: cur.pinnedOrder.filter((id) => !idSet.has(id)),
  };
}

export function switchDraftMode(
  cur: DraftState,
  nextMode: ConfigMode,
  normalizedScrapers: readonly NormalizedScraper[],
  activeScrapers: readonly NormalizedScraper[],
  activeIdSet: ReadonlySet<string>,
): DraftState {
  if (nextMode === cur.mode) return cur;
  if (nextMode === 'include') {
    return {
      ...cur,
      mode: 'include',
      scraperIds: activeScrapers.map((s) => s.id),
      pinnedOrder: [],
    };
  }
  const excluded = normalizedScrapers
    .filter(
      (s) =>
        !activeIdSet.has(s.id) &&
        !(cur.autoHideBdix && s.isBdix) &&
        !(cur.autoHideIos && s.isIosDisabled) &&
        !(cur.autoHideSetup && s.requiresSetup),
    )
    .map((s) => s.id);
  return {
    ...cur,
    mode: 'exclude',
    scraperIds: excluded,
    pinnedOrder: cur.scraperIds.filter((id) => activeIdSet.has(id)),
  };
}

export function reorderDraft(cur: DraftState, nextActiveOrder: readonly string[]): DraftState {
  if (cur.mode === 'include') {
    const activeSet = new Set(nextActiveOrder);
    return {
      ...cur,
      scraperIds: [...nextActiveOrder, ...cur.scraperIds.filter((id) => !activeSet.has(id))],
    };
  }
  return { ...cur, pinnedOrder: [...nextActiveOrder] };
}
