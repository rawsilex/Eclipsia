import type { NormalizedScraper } from './normalize';
import type { ConfigMode } from './schema';

export interface PresetSelection {
  mode: ConfigMode;
  scraperIds: string[];
  pinnedOrder: string[];
  autoHideIos: boolean;
  autoHideBdix: boolean;
  autoHideSetup: boolean;
}

export interface PresetDefinition {
  id: string;
  label: string;
  description: string;
  build: (scrapers: readonly NormalizedScraper[]) => PresetSelection;
}

const INDIAN_LANGS = new Set(['hi', 'bn', 'ta', 'te', 'ml', 'kn']);

function hasAnyTag(scraper: NormalizedScraper, needles: readonly string[]): boolean {
  const lowerNeedles = needles.map((n) => n.toLowerCase());
  return scraper.tags.some((tag) => lowerNeedles.includes(tag.toLowerCase()));
}

function compareSemverDesc(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (pb[i] ?? 0) - (pa[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function isZeroFrictionEligible(s: NormalizedScraper): boolean {
  return (
    !s.isBdix &&
    !s.requiresSetup &&
    !s.isIosDisabled &&
    !hasAnyTag(s, ['Classic/Vintage', 'Vintage Movies']) &&
    s.types.includes('movie') &&
    s.types.includes('tv')
  );
}

function sortCoreAnchors(a: NormalizedScraper, b: NormalizedScraper): number {
  return (
    Number(a.hasSettings) - Number(b.hasSettings) ||
    compareSemverDesc(a.version, b.version) ||
    b.languages.length - a.languages.length ||
    a.id.localeCompare(b.id)
  );
}

function takeUnique(
  picked: string[],
  pickedSet: Set<string>,
  pool: readonly NormalizedScraper[],
  limit: number,
): void {
  let added = 0;
  for (const s of pool) {
    if (added >= limit) break;
    if (pickedSet.has(s.id)) continue;
    pickedSet.add(s.id);
    picked.push(s.id);
    added += 1;
  }
}

function buildRecommended(scrapers: readonly NormalizedScraper[]): PresetSelection {
  const eligible = scrapers.filter(isZeroFrictionEligible);
  const picked: string[] = [];
  const pickedSet = new Set<string>();

  takeUnique(
    picked,
    pickedSet,
    eligible
      .filter((s) => !s.hasSettings && s.quality === '4K' && hasAnyTag(s, ['Mainstream']))
      .sort(sortCoreAnchors),
    5,
  );

  takeUnique(
    picked,
    pickedSet,
    eligible
      .filter((s) => !s.hasSettings && s.quality === '1080p' && hasAnyTag(s, ['Mainstream']))
      .sort(sortCoreAnchors),
    5,
  );

  takeUnique(
    picked,
    pickedSet,
    eligible
      .filter((s) => !s.hasSettings && hasAnyTag(s, ['Anime']) && !hasAnyTag(s, ['Mainstream']))
      .sort(sortCoreAnchors),
    1,
  );

  takeUnique(
    picked,
    pickedSet,
    eligible
      .filter((s) => !s.hasSettings && hasAnyTag(s, ['K-Drama']))
      .sort(
        (a, b) =>
          b.languages.length - a.languages.length ||
          compareSemverDesc(a.version, b.version) ||
          a.id.localeCompare(b.id),
      ),
    1,
  );

  return {
    mode: 'include',
    scraperIds: picked,
    pinnedOrder: [],
    autoHideIos: false,
    autoHideBdix: true,
    autoHideSetup: false,
  };
}

function buildFastMinimal(scrapers: readonly NormalizedScraper[]): PresetSelection {
  const eligible = scrapers.filter((s) => isZeroFrictionEligible(s) && !s.hasSettings);
  const picked: string[] = [];
  const pickedSet = new Set<string>();

  takeUnique(
    picked,
    pickedSet,
    eligible
      .filter((s) => s.quality === '4K' && hasAnyTag(s, ['Mainstream']))
      .sort(sortCoreAnchors),
    4,
  );

  takeUnique(
    picked,
    pickedSet,
    eligible
      .filter((s) => s.quality === '1080p' && hasAnyTag(s, ['Mainstream']))
      .sort(sortCoreAnchors),
    3,
  );

  return {
    mode: 'include',
    scraperIds: picked,
    pinnedOrder: [],
    autoHideIos: false,
    autoHideBdix: true,
    autoHideSetup: false,
  };
}

export const PRESETS: readonly PresetDefinition[] = [
  {
    id: 'recommended',
    label: 'Recommended',
    description:
      'Our balanced 12-source starter pack across 4K, 1080p, Anime & K-Drama — fast and ready with zero setup.',
    build: buildRecommended,
  },
  {
    id: 'fast-minimal',
    label: 'Fast Minimal',
    description:
      '7 lightweight, high-reliability sources built for instant loading on Android TV, Fire TV, and older phones.',
    build: buildFastMinimal,
  },
  {
    id: 'indian',
    label: 'Indian',
    description:
      'Hindi, Tamil, Telugu, Malayalam, Kannada & Bengali sources — regional ISP-only servers hidden automatically.',
    build: (scrapers) => ({
      mode: 'include',
      scraperIds: scrapers
        .filter(
          (s) =>
            !s.isBdix &&
            !hasAnyTag(s, ['Anime', 'K-Drama', 'Donghua']) &&
            (hasAnyTag(s, ['Regional']) || s.languages.some((l) => INDIAN_LANGS.has(l))),
        )
        .sort(
          (a, b) =>
            Number(a.requiresSetup) - Number(b.requiresSetup) ||
            Number(b.quality === '4K') - Number(a.quality === '4K') ||
            compareSemverDesc(a.version, b.version) ||
            a.id.localeCompare(b.id),
        )
        .map((s) => s.id),
      pinnedOrder: [],
      autoHideIos: false,
      autoHideBdix: true,
      autoHideSetup: false,
    }),
  },
  {
    id: 'anime',
    label: 'Anime',
    description: 'Dedicated Anime & Donghua sources with Sub, Dub, and Japanese audio coverage.',
    build: (scrapers) => ({
      mode: 'include',
      scraperIds: scrapers
        .filter(
          (s) =>
            !s.isBdix &&
            hasAnyTag(s, ['Anime', 'Donghua']) &&
            !hasAnyTag(s, ['K-Drama']) &&
            !hasAnyTag(s, ['Mainstream']),
        )
        .sort(
          (a, b) =>
            Number(a.hasSettings) - Number(b.hasSettings) ||
            compareSemverDesc(a.version, b.version) ||
            a.id.localeCompare(b.id),
        )
        .map((s) => s.id),
      pinnedOrder: [],
      autoHideIos: false,
      autoHideBdix: true,
      autoHideSetup: false,
    }),
  },
  {
    id: 'kdrama',
    label: 'K-Drama',
    description: 'Dedicated Korean & Asian drama providers without anime or unrelated clutter.',
    build: (scrapers) => ({
      mode: 'include',
      scraperIds: scrapers
        .filter(
          (s) =>
            !s.isBdix &&
            (hasAnyTag(s, ['K-Drama']) ||
              (s.languages.includes('ko') && !hasAnyTag(s, ['Anime', 'Donghua']))),
        )
        .sort(
          (a, b) =>
            Number(hasAnyTag(b, ['K-Drama'])) - Number(hasAnyTag(a, ['K-Drama'])) ||
            compareSemverDesc(a.version, b.version) ||
            a.id.localeCompare(b.id),
        )
        .map((s) => s.id),
      pinnedOrder: [],
      autoHideIos: false,
      autoHideBdix: true,
      autoHideSetup: false,
    }),
  },
  {
    id: '4k-ultra',
    label: '4K Ultra',
    description: 'All non-BDIX sources supporting up to 4K / 2160p playback.',
    build: (scrapers) => ({
      mode: 'include',
      scraperIds: scrapers
        .filter((s) => !s.isBdix && s.quality === '4K')
        .sort(
          (a, b) =>
            Number(a.requiresSetup) - Number(b.requiresSetup) ||
            compareSemverDesc(a.version, b.version) ||
            a.id.localeCompare(b.id),
        )
        .map((s) => s.id),
      pinnedOrder: [],
      autoHideIos: false,
      autoHideBdix: true,
      autoHideSetup: false,
    }),
  },
  {
    id: 'ios-safe',
    label: 'iOS Safe',
    description:
      'Only sources verified to work cleanly on iPhone & iPad, automatically updated as new plugins release.',
    build: () => ({
      mode: 'exclude',
      scraperIds: [],
      pinnedOrder: [],
      autoHideIos: true,
      autoHideBdix: true,
      autoHideSetup: false,
    }),
  },
  {
    id: 'all-standard',
    label: 'All Standard',
    description:
      'Every standard Eclipsia source included automatically as new ones release — regional ISP-only servers hidden.',
    build: () => ({
      mode: 'exclude',
      scraperIds: [],
      pinnedOrder: [],
      autoHideIos: false,
      autoHideBdix: true,
      autoHideSetup: false,
    }),
  },
];

export function detectMatchingPresetId(
  scrapers: readonly NormalizedScraper[],
  selection: PresetSelection,
): string | null {
  for (const preset of PRESETS) {
    const candidate = preset.build(scrapers);
    if (
      candidate.mode === selection.mode &&
      candidate.autoHideIos === selection.autoHideIos &&
      candidate.autoHideBdix === selection.autoHideBdix &&
      candidate.autoHideSetup === selection.autoHideSetup &&
      candidate.pinnedOrder.length === selection.pinnedOrder.length &&
      candidate.scraperIds.length === selection.scraperIds.length &&
      candidate.scraperIds.every((id, idx) => id === selection.scraperIds[idx]) &&
      candidate.pinnedOrder.every((id, idx) => id === selection.pinnedOrder[idx])
    ) {
      return preset.id;
    }
  }
  return null;
}
