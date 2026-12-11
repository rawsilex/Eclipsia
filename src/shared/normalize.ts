import type { RawScraper } from './schema';

// Normalized strictly for UI display/filtering; compiled manifests preserve raw codes verbatim.
const LANGUAGE_ALIAS_MAP: Record<string, string> = {
  jp: 'ja',
  kr: 'ko',
};

export const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  bn: 'Bengali',
  ja: 'Japanese',
  ko: 'Korean',
  zh: 'Chinese',
  ta: 'Tamil',
  te: 'Telugu',
  ml: 'Malayalam',
  kn: 'Kannada',
  it: 'Italian',
  fr: 'French',
  es: 'Spanish',
  pt: 'Portuguese',
  ar: 'Arabic',
};

export type QualityTier = '4K' | '1080p' | '720p' | null;
export type NormalizedContentType = 'movie' | 'tv';

export interface NormalizedScraper {
  id: string;
  displayName: string;
  sourceAlias: string;
  rawDescription: string;
  version: string;
  quality: QualityTier;
  tags: string[];
  primaryCategory: string | null;
  languages: string[];
  formats: string[];
  types: NormalizedContentType[];
  isBdix: boolean;
  isIosDisabled: boolean;
  hasSettings: boolean;
  requiresSetup: boolean;
  searchText: string;
}

const PRIMARY_CATEGORY_PRIORITY = [
  'Anime',
  'K-Drama',
  'Donghua',
  'Classic/Vintage',
  'Vintage Movies',
  'Regional',
  'Mainstream',
  'Multi-lang',
  'Multi Dub',
];

export function normalizeLanguageCode(code: string): string {
  const lower = code.trim().toLowerCase();
  return LANGUAGE_ALIAS_MAP[lower] ?? lower;
}

export function normalizeLanguages(codes: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const code of codes) {
    const normalized = normalizeLanguageCode(code);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }
  return result;
}

export function getLanguageLabel(code: string): string {
  const normalized = normalizeLanguageCode(code);
  return LANGUAGE_LABELS[normalized] ?? normalized.toUpperCase();
}

export function normalizeContentTypes(types: readonly string[]): NormalizedContentType[] {
  const seen = new Set<NormalizedContentType>();
  for (const raw of types) {
    const lower = raw.trim().toLowerCase();
    if (lower === 'movie') {
      seen.add('movie');
    } else if (lower === 'tv' || lower === 'series') {
      seen.add('tv');
    }
  }
  return Array.from(seen);
}

export function isBdixScraper(scraper: Pick<RawScraper, 'id' | 'description'>): boolean {
  if (scraper.id.toLowerCase().startsWith('bdix-')) {
    return true;
  }
  const head = scraper.description.split(/[•|]/)[0]?.trim().toUpperCase();
  return head === 'BDIX';
}

export function isIosDisabledScraper(scraper: Pick<RawScraper, 'disabledPlatforms'>): boolean {
  return (scraper.disabledPlatforms ?? []).some((platform) => platform.toLowerCase() === 'ios');
}

export function isSetupRequiredScraper(scraper: Pick<RawScraper, 'description'>): boolean {
  return scraper.description
    .split(/[•|]/)
    .slice(1)
    .some((token) => /requires\s+setup/i.test(token));
}

function classifyQuality(token: string): QualityTier {
  if (/\b(4k|2160p)\b/i.test(token)) return '4K';
  if (/\b1080p\b/i.test(token)) return '1080p';
  if (/\b720p\b/i.test(token)) return '720p';
  return null;
}

function pickPrimaryCategory(tags: readonly string[]): string | null {
  for (const candidate of PRIMARY_CATEGORY_PRIORITY) {
    const match = tags.find((tag) => tag.toLowerCase() === candidate.toLowerCase());
    if (match) return match;
  }
  return tags[0] ?? null;
}

export function normalizeScraper(scraper: RawScraper): NormalizedScraper {
  const displayName = scraper.name.replace(/\.+$/, '').trim();
  const tokens = scraper.description
    .split(/[•|]/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  const rawHead = tokens[0] ?? '';
  const cleanedHead = rawHead.replace(/^Provider:\s*/i, '').trim();
  const bdix = isBdixScraper(scraper);
  const sourceAlias =
    bdix && cleanedHead.toUpperCase() === 'BDIX' ? 'BDIX' : cleanedHead || displayName;

  let quality: QualityTier = null;
  let requiresSetup = false;
  const tags: string[] = [];

  for (const token of tokens.slice(1)) {
    const tokenQuality = classifyQuality(token);
    if (tokenQuality) {
      if (
        quality === null ||
        tokenQuality === '4K' ||
        (tokenQuality === '1080p' && quality === '720p')
      ) {
        quality = tokenQuality;
      }
      continue;
    }

    if (/requires\s+setup/i.test(token)) {
      requiresSetup = true;
      continue;
    }

    tags.push(token);
  }

  const languages = normalizeLanguages(scraper.contentLanguage);
  const formats = Array.from(
    new Set(scraper.formats.map((fmt) => fmt.trim().toLowerCase()).filter(Boolean)),
  );
  const types = normalizeContentTypes(scraper.supportedTypes);
  const iosDisabled = isIosDisabledScraper(scraper);
  const hasSettings = Boolean(scraper.hasSettings);
  const primaryCategory = pickPrimaryCategory(tags);

  const searchParts = [
    scraper.id,
    displayName,
    sourceAlias,
    scraper.description,
    quality === '4K' ? '4k 2160p uhd' : (quality ?? ''),
    ...tags,
    ...formats,
    ...types,
    ...scraper.contentLanguage,
    ...languages,
    ...languages.map(getLanguageLabel),
    bdix ? 'bdix bangladesh ftp' : '',
    iosDisabled ? 'no ios android' : '',
    requiresSetup ? 'requires setup' : '',
    hasSettings ? 'setup settings' : '',
  ];

  return {
    id: scraper.id,
    displayName,
    sourceAlias,
    rawDescription: scraper.description,
    version: scraper.version,
    quality,
    tags,
    primaryCategory,
    languages,
    formats,
    types,
    isBdix: bdix,
    isIosDisabled: iosDisabled,
    hasSettings,
    requiresSetup,
    searchText: searchParts.join(' ').toLowerCase(),
  };
}

export function normalizeManifestScrapers(scrapers: readonly RawScraper[]): NormalizedScraper[] {
  return scrapers.map(normalizeScraper);
}

export function matchesSearchQuery(scraper: NormalizedScraper, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;
  return trimmed
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => scraper.searchText.includes(term));
}

export function collectAvailableLanguages(scrapers: readonly NormalizedScraper[]): string[] {
  const counts = new Map<string, number>();
  for (const scraper of scrapers) {
    for (const lang of scraper.languages) {
      counts.set(lang, (counts.get(lang) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([lang]) => lang);
}

export function collectAvailableFormats(scrapers: readonly NormalizedScraper[]): string[] {
  const seen = new Set<string>();
  for (const scraper of scrapers) {
    for (const fmt of scraper.formats) {
      seen.add(fmt);
    }
  }
  const order = ['m3u8', 'mp4', 'mkv', 'mpd'];
  return Array.from(seen).sort((a, b) => {
    const ai = order.indexOf(a);
    const bi = order.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.localeCompare(b);
  });
}

export type ScraperSortMode = 'alpha' | 'priority' | 'quality';

export interface GuardrailFlags {
  autoHideBdix: boolean;
  autoHideIos: boolean;
  autoHideSetup: boolean;
}

export function getGuardrailReason(
  scraper: NormalizedScraper,
  flags: GuardrailFlags,
): string | null {
  if (flags.autoHideBdix && scraper.isBdix) return 'Hidden (BDIX)';
  if (flags.autoHideIos && scraper.isIosDisabled) return 'Hidden (iOS)';
  if (flags.autoHideSetup && scraper.requiresSetup) return 'Hidden (Setup)';
  return null;
}

function qualityWeight(quality: NormalizedScraper['quality']): number {
  if (quality === '4K') return 0;
  if (quality === '1080p') return 1;
  return 2;
}

export function sortScrapers(
  scrapers: readonly NormalizedScraper[],
  sortMode: ScraperSortMode,
  activeRankById: ReadonlyMap<string, number>,
): NormalizedScraper[] {
  const copy = [...scrapers];
  if (sortMode === 'priority') {
    return copy.sort((a, b) => {
      const ra = activeRankById.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const rb = activeRankById.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
      return a.displayName.localeCompare(b.displayName);
    });
  }
  if (sortMode === 'quality') {
    return copy.sort((a, b) => {
      const qa = qualityWeight(a.quality);
      const qb = qualityWeight(b.quality);
      if (qa !== qb) return qa - qb;
      const ra = activeRankById.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const rb = activeRankById.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
      return a.displayName.localeCompare(b.displayName);
    });
  }
  return copy.sort((a, b) => a.displayName.localeCompare(b.displayName));
}
