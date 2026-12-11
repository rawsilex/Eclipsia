import { isBdixScraper, isIosDisabledScraper, isSetupRequiredScraper } from './normalize';
import type { ConfigMode, RawScraper, UpstreamManifest } from './schema';

export interface CompileIntent {
  label?: string | null;
  mode: ConfigMode;
  scraperIds: readonly string[];
  pinnedOrder?: readonly string[];
  autoHideIos: boolean;
  autoHideBdix: boolean;
  autoHideSetup?: boolean;
}

export interface CompileResult {
  manifest: UpstreamManifest;
  droppedIds: string[];
  hiddenByGuardrailCount: number;
}

function passesGuardrails(scraper: RawScraper, intent: CompileIntent): boolean {
  if (intent.autoHideIos && isIosDisabledScraper(scraper)) return false;
  if (intent.autoHideBdix && isBdixScraper(scraper)) return false;
  if (intent.autoHideSetup && isSetupRequiredScraper(scraper)) return false;
  return true;
}

export function compileManifest(upstream: UpstreamManifest, intent: CompileIntent): CompileResult {
  const upstreamById = new Map(upstream.scrapers.map((scraper) => [scraper.id, scraper]));
  const selected: RawScraper[] = [];
  const droppedIds: string[] = [];
  let hiddenByGuardrailCount = 0;

  if (intent.mode === 'include') {
    const seen = new Set<string>();
    for (const id of intent.scraperIds) {
      if (seen.has(id)) continue;
      seen.add(id);

      const raw = upstreamById.get(id);
      if (!raw) {
        droppedIds.push(id);
        continue;
      }

      if (!passesGuardrails(raw, intent)) {
        hiddenByGuardrailCount += 1;
        continue;
      }

      selected.push(raw);
    }
  } else {
    const excluded = new Set(intent.scraperIds);
    const placed = new Set<string>();
    const orderedCandidates: RawScraper[] = [];

    for (const id of intent.pinnedOrder ?? []) {
      if (placed.has(id) || excluded.has(id)) continue;
      const raw = upstreamById.get(id);
      if (raw) {
        placed.add(id);
        orderedCandidates.push(raw);
      }
    }

    for (const raw of upstream.scrapers) {
      if (placed.has(raw.id) || excluded.has(raw.id)) continue;
      placed.add(raw.id);
      orderedCandidates.push(raw);
    }

    for (const raw of orderedCandidates) {
      if (!passesGuardrails(raw, intent)) {
        hiddenByGuardrailCount += 1;
        continue;
      }
      selected.push(raw);
    }
  }

  const cleanLabel = intent.label?.trim() ?? '';
  const name = cleanLabel ? `${upstream.name} · ${cleanLabel}` : upstream.name;

  return {
    manifest: {
      ...upstream,
      name,
      scrapers: selected,
    },
    droppedIds,
    hiddenByGuardrailCount,
  };
}
