import assert from 'node:assert/strict';
import test from 'node:test';
import {
  batchSetInDraft,
  reorderDraft,
  switchDraftMode,
  toggleScraperInDraft,
} from '../../web/lib/draftActions';
import { computeDraftDiff, type DraftState, draftsDiffer } from '../../web/lib/draftDiff';
import {
  buildProfileSnapshot,
  parseProfilesBundle,
  serializeProfilesBundle,
  snapshotToConfigInput,
} from '../../web/lib/profiles';
import { compileManifest } from '../compile';
import fallbackManifestJson from '../fallback-manifest.json';
import {
  collectAvailableFormats,
  collectAvailableLanguages,
  getGuardrailReason,
  matchesSearchQuery,
  normalizeManifestScrapers,
  normalizeScraper,
  sortScrapers,
} from '../normalize';
import { detectMatchingPresetId, PRESETS } from '../presets';
import { ConfigInputSchema, UpstreamManifestSchema } from '../schema';

const upstream = UpstreamManifestSchema.parse(fallbackManifestJson);
const normalized = normalizeManifestScrapers(upstream.scrapers);
const byId = new Map(normalized.map((s) => [s.id, s]));

test('validates attached v12.7.0 upstream manifest with all 51 scrapers intact', () => {
  assert.equal(upstream.name, 'Eclipsia');
  assert.equal(upstream.version, '12.7.0');
  assert.equal(upstream.scrapers.length, 51);
});

test('passthrough preserves future unknown root and scraper fields without stripping', () => {
  const extended = UpstreamManifestSchema.parse({
    ...upstream,
    minAppVersion: '2.5.0',
    customMeta: { region: 'global' },
    scrapers: [
      {
        ...upstream.scrapers[0],
        experimentalFlag: true,
        mirrorUrls: ['https://mirror.example.com/a.js'],
      },
    ],
  });

  const compiled = compileManifest(extended, {
    mode: 'include',
    scraperIds: [extended.scrapers[0]?.id ?? 'brellor'],
    autoHideIos: false,
    autoHideBdix: false,
  });

  assert.equal(compiled.manifest.minAppVersion, '2.5.0');
  assert.deepEqual(compiled.manifest.customMeta, { region: 'global' });
  assert.equal(compiled.manifest.scrapers[0]?.experimentalFlag, true);
  assert.deepEqual(compiled.manifest.scrapers[0]?.mirrorUrls, ['https://mirror.example.com/a.js']);
});

test('handles real v12.7.0 anomalies: delimiters, token order, casing, trailing periods, and formats', () => {
  // qyrvaen uses `|` delimiter and `Provider:` prefix
  const qyrvaen = byId.get('qyrvaen');
  assert.ok(qyrvaen);
  assert.equal(qyrvaen.displayName, 'Qyrvaen');
  assert.equal(qyrvaen.sourceAlias, 'HDHub4u');
  assert.deepEqual(qyrvaen.tags, ['Multi-lang']);
  assert.equal(matchesSearchQuery(qyrvaen, 'HDHub4u'), true);

  // waelum swaps category before quality (`BingeBang • Mainstream • Up-to 4k`)
  const waelum = byId.get('waelum');
  assert.ok(waelum);
  assert.equal(waelum.sourceAlias, 'BingeBang');
  assert.equal(waelum.quality, '4K');
  assert.deepEqual(waelum.tags, ['Mainstream']);
  assert.equal(waelum.hasSettings, true);
  assert.equal(waelum.requiresSetup, false);

  // rynara has no trailing period unlike the other 50 scrapers
  const rynara = byId.get('rynara');
  assert.ok(rynara);
  assert.equal(rynara.displayName, 'Rynara');
  assert.equal(rynara.sourceAlias, 'Vidy');
  assert.equal(rynara.quality, '4K');

  // sylphera uses uppercase `Up-to 4K` and fastrion uses `Up-to 2160p`
  assert.equal(byId.get('sylphera')?.quality, '4K');
  assert.equal(byId.get('fastrion')?.quality, '4K');

  // xylos includes `series` alongside `movie` and `tv`, plus `jp`
  const xylos = byId.get('xylos');
  assert.ok(xylos);
  assert.deepEqual(xylos.types, ['movie', 'tv']);
  assert.deepEqual(xylos.languages, ['en', 'ja']);

  // mavonyx includes `mpd` format
  const mavonyx = byId.get('mavonyx');
  assert.ok(mavonyx);
  assert.ok(mavonyx.formats.includes('mpd'));
  assert.ok(collectAvailableFormats(normalized).includes('mpd'));

  // fjoral and pynvix explicitly mark `Requires Setup`
  assert.equal(byId.get('fjoral')?.requiresSetup, true);
  assert.equal(byId.get('pynvix')?.requiresSetup, true);
  assert.equal(byId.get('hexion')?.hasSettings, true);
  assert.equal(byId.get('hexion')?.requiresSetup, false);

  // karnis and phraxis disable iOS
  assert.equal(byId.get('karnis')?.isIosDisabled, true);
  assert.equal(byId.get('phraxis')?.isIosDisabled, true);
  assert.equal(byId.get('soryn')?.isIosDisabled, false);

  // BDIX scrapers retain FTP display name with BDIX alias
  for (const id of ['bdix-cf', 'bdix-df', 'bdix-fh']) {
    const item = byId.get(id);
    assert.ok(item);
    assert.equal(item.isBdix, true);
    assert.equal(item.sourceAlias, 'BDIX');
  }
  assert.equal(byId.get('bdix-df')?.quality, '4K');
});

test('normalizes ja/jp and ko/kr strictly in UI layer while keeping compiled output verbatim', () => {
  const langs = collectAvailableLanguages(normalized);
  assert.ok(langs.includes('ja'));
  assert.ok(langs.includes('ko'));
  assert.equal(langs.includes('jp'), false);
  assert.equal(langs.includes('kr'), false);

  const lenyr = byId.get('lenyr');
  const qorva = byId.get('qorva');
  assert.ok(lenyr && qorva);
  assert.deepEqual(lenyr.languages, ['en', 'ja']);
  assert.deepEqual(qorva.languages, ['en', 'hi', 'ko']);
  assert.equal(matchesSearchQuery(lenyr, 'japanese'), true);
  assert.equal(matchesSearchQuery(lenyr, 'jp'), true);
  assert.equal(matchesSearchQuery(qorva, 'korean'), true);

  // Compiled manifest MUST preserve raw trailing periods, jp/kr, series, and CDN URLs untouched.
  const { manifest } = compileManifest(upstream, {
    label: 'Anime',
    mode: 'include',
    scraperIds: ['lenyr', 'qorva', 'xylos', 'pynvix', 'rynara'],
    autoHideIos: false,
    autoHideBdix: false,
  });

  assert.equal(manifest.name, 'Eclipsia · Anime');
  assert.equal(manifest.scrapers[0]?.name, 'Lenyr.');
  assert.deepEqual(manifest.scrapers[0]?.contentLanguage, ['en', 'jp']);
  assert.deepEqual(manifest.scrapers[1]?.contentLanguage, ['en', 'hi', 'kr']);
  assert.deepEqual(manifest.scrapers[2]?.supportedTypes, ['movie', 'tv', 'series']);
  assert.equal(
    manifest.scrapers[3]?.filename,
    'https://cbcdn.githack.com/eclipsia/nuvio-plugin/raw/branch/main/providers/pynvix.js',
  );
  assert.equal(manifest.scrapers[4]?.name, 'Rynara');

  // Verify exact reference preservation (zero mutation of raw upstream scraper objects).
  const rawXylos = upstream.scrapers.find((s) => s.id === 'xylos');
  assert.strictEqual(manifest.scrapers[2], rawXylos);
});

test('include mode preserves exact user priority order, tracks dropped IDs, and enforces guardrails', () => {
  const result = compileManifest(upstream, {
    mode: 'include',
    scraperIds: ['vornix', 'soryn', 'karnis', 'bdix-df', 'fjoral', 'retired-scraper', 'soryn'],
    autoHideIos: true,
    autoHideBdix: true,
    autoHideSetup: true,
  });

  assert.deepEqual(
    result.manifest.scrapers.map((s) => s.id),
    ['vornix', 'soryn'],
  );
  assert.deepEqual(result.droppedIds, ['retired-scraper']);
  assert.equal(result.hiddenByGuardrailCount, 3);
});

test('exclude mode honors pinnedOrder first and auto-inherits remaining upstream scrapers', () => {
  const result = compileManifest(upstream, {
    mode: 'exclude',
    scraperIds: ['brellor', 'jyniq'],
    pinnedOrder: ['soryn', 'hexion', 'brellor'],
    autoHideIos: true,
    autoHideBdix: true,
  });

  const ids = result.manifest.scrapers.map((s) => s.id);
  // Pinned scrapers lead (except explicitly excluded 'brellor')
  assert.equal(ids[0], 'soryn');
  assert.equal(ids[1], 'hexion');
  assert.equal(ids.includes('brellor'), false);
  assert.equal(ids.includes('jyniq'), false);
  assert.equal(ids.includes('karnis'), false);
  assert.equal(ids.includes('phraxis'), false);
  assert.equal(ids.includes('bdix-cf'), false);
  // 51 total - 2 excluded - 2 iOS - 3 BDIX = 44
  assert.equal(ids.length, 44);
  assert.equal(result.hiddenByGuardrailCount, 5);
});

test('all 8 researched dynamic presets produce distinct, valid manifests and round-trip detectMatchingPresetId', () => {
  assert.deepEqual(
    PRESETS.map((p) => p.id),
    [
      'recommended',
      'fast-minimal',
      'indian',
      'anime',
      'kdrama',
      '4k-ultra',
      'ios-safe',
      'all-standard',
    ],
  );

  for (const preset of PRESETS) {
    const selection = preset.build(normalized);
    const compiled = compileManifest(upstream, selection);
    assert.ok(compiled.manifest.scrapers.length > 0, `Preset ${preset.id} must yield scrapers`);
    assert.equal(detectMatchingPresetId(normalized, selection), preset.id);
  }

  const recommended = PRESETS.find((p) => p.id === 'recommended');
  assert.ok(recommended);
  const recSelection = recommended.build(normalized);
  assert.equal(recSelection.mode, 'include');
  assert.ok(recSelection.scraperIds.length >= 10 && recSelection.scraperIds.length <= 12);
  for (const id of recSelection.scraperIds) {
    const item = byId.get(id);
    assert.ok(item);
    assert.equal(item.isBdix, false);
    assert.equal(item.isIosDisabled, false);
    assert.equal(item.requiresSetup, false);
  }

  const fastMinimal = PRESETS.find((p) => p.id === 'fast-minimal');
  assert.ok(fastMinimal);
  const fastSelection = fastMinimal.build(normalized);
  assert.ok(fastSelection.scraperIds.length >= 6 && fastSelection.scraperIds.length <= 8);

  const animeIds = new Set(PRESETS.find((p) => p.id === 'anime')?.build(normalized).scraperIds);
  const kdramaIds = new Set(PRESETS.find((p) => p.id === 'kdrama')?.build(normalized).scraperIds);
  assert.ok(animeIds.has('ozeris'));
  assert.ok(animeIds.has('vyranel'));
  assert.ok(kdramaIds.has('fyron'));
  assert.ok(kdramaIds.has('qorva'));
  for (const id of kdramaIds) {
    assert.equal(animeIds.has(id), false, `K-Drama preset must stay distinct from Anime (${id})`);
  }

  const indianIds = new Set(PRESETS.find((p) => p.id === 'indian')?.build(normalized).scraperIds);
  assert.ok(indianIds.has('soryn'));
  assert.ok(indianIds.has('vornix'));
  assert.equal(indianIds.has('bdix-df'), false);
});

test('search matches real aliases, normalized qualities, and formats seamlessly', () => {
  const soryn = byId.get('soryn');
  assert.ok(soryn);
  assert.equal(matchesSearchQuery(soryn, 'Netmirror'), true);
  assert.equal(matchesSearchQuery(soryn, 'netmirror hindi'), true);

  const fourKMatches = normalized.filter((s) => matchesSearchQuery(s, '4k'));
  assert.ok(fourKMatches.some((s) => s.id === 'fastrion')); // Up-to 2160p
  assert.ok(fourKMatches.some((s) => s.id === 'sylphera')); // Up-to 4K
  assert.ok(fourKMatches.some((s) => s.id === 'waelum')); // Reversed order
});

test('ConfigInputSchema trims empty labels to null and enforces bounds', () => {
  const parsed = ConfigInputSchema.parse({
    label: '   ',
    mode: 'include',
    scraperIds: ['soryn'],
  });
  assert.equal(parsed.label, null);
  assert.equal(parsed.autoHideBdix, true);
  assert.equal(parsed.autoHideIos, false);
  assert.deepEqual(parsed.pinnedOrder, []);

  assert.throws(() =>
    ConfigInputSchema.parse({
      label: 'x'.repeat(33),
      mode: 'include',
      scraperIds: ['soryn'],
    }),
  );

  const bare = normalizeScraper({
    id: 'bare',
    name: 'Bare.',
    description: '',
    version: '1.0.0',
    supportedTypes: ['movie'],
    filename: 'https://cdn.eclipsia.dpdns.org/providers/bare.js',
    enabled: true,
    formats: ['m3u8'],
    contentLanguage: ['en'],
  });
  assert.equal(bare.displayName, 'Bare');
  assert.equal(bare.sourceAlias, 'Bare');
});

test('sortScrapers and getGuardrailReason order and classify deterministically', () => {
  const ranks = new Map<string, number>([
    ['soryn', 2],
    ['vornix', 1],
  ]);

  const byPriority = sortScrapers(normalized, 'priority', ranks);
  assert.equal(byPriority[0]?.id, 'vornix');
  assert.equal(byPriority[1]?.id, 'soryn');

  const byQuality = sortScrapers(normalized, 'quality', ranks);
  assert.equal(byQuality[0]?.quality, '4K');
  assert.equal(byQuality[0]?.id, 'vornix');

  const bdix = normalized.find((s) => s.isBdix);
  const setup = normalized.find((s) => s.requiresSetup);
  assert.ok(bdix && setup);
  assert.equal(
    getGuardrailReason(bdix, { autoHideBdix: true, autoHideIos: false, autoHideSetup: false }),
    'Hidden (BDIX)',
  );
  assert.equal(
    getGuardrailReason(setup, { autoHideBdix: false, autoHideIos: false, autoHideSetup: true }),
    'Hidden (Setup)',
  );
  assert.equal(
    getGuardrailReason(setup, { autoHideBdix: false, autoHideIos: false, autoHideSetup: false }),
    null,
  );
});

test('draftDiff computes added, removed, and settings-only changes accurately', () => {
  const base: DraftState = {
    label: 'Phone',
    mode: 'include',
    scraperIds: ['vornix', 'soryn'],
    pinnedOrder: [],
    autoHideIos: false,
    autoHideBdix: true,
    autoHideSetup: false,
  };
  const edited: DraftState = {
    ...base,
    scraperIds: ['vornix', 'hexion', 'fendrix'],
  };

  assert.equal(draftsDiffer(base, base), false);
  assert.equal(draftsDiffer(base, edited), true);

  const diff = computeDraftDiff(
    new Set(['vornix', 'hexion', 'fendrix']),
    new Set(['vornix', 'soryn']),
    edited,
    base,
  );
  assert.equal(diff.added, 2);
  assert.equal(diff.removed, 1);
  assert.equal(diff.summary, '+2 · −1');

  const labelOnly = computeDraftDiff(
    new Set(['vornix', 'soryn']),
    new Set(['vornix', 'soryn']),
    { ...base, label: 'Living Room TV' },
    base,
  );
  assert.equal(labelOnly.summary, 'Settings edited');
});

test('profile export/import bundle validates with Zod and rejects malformed payloads', () => {
  const serialized = serializeProfilesBundle([
    {
      id: 'abc1234',
      label: 'Living Room TV',
      editToken: 'a'.repeat(32),
      updatedAt: 1_700_000_000_000,
    },
  ]);

  const parsed = parseProfilesBundle(serialized);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.profiles.length, 1);
    assert.equal(parsed.profiles[0]?.id, 'abc1234');
  }

  assert.equal(parseProfilesBundle('not-json').ok, false);
  assert.equal(
    parseProfilesBundle(
      JSON.stringify({
        format: 'eclipsia-profiles-v1',
        profiles: [{ id: 'bad!id', label: null, editToken: 'short', updatedAt: 1 }],
      }),
    ).ok,
    false,
  );
});

test('SavedProfileSnapshot preserves config intent and round-trips through bundle export/import', () => {
  const snapshot = buildProfileSnapshot(
    {
      mode: 'include',
      scraperIds: ['vornix', 'soryn', 'hexion'],
      pinnedOrder: [],
      autoHideIos: true,
      autoHideBdix: true,
      autoHideSetup: false,
    },
    3,
  );

  const restoredInput = snapshotToConfigInput('Bedroom TV', snapshot);
  assert.equal(restoredInput.label, 'Bedroom TV');
  assert.equal(restoredInput.mode, 'include');
  assert.deepEqual(restoredInput.scraperIds, ['vornix', 'soryn', 'hexion']);
  assert.equal(restoredInput.autoHideIos, true);

  const serialized = serializeProfilesBundle([
    {
      id: 'tv12345',
      label: 'Bedroom TV',
      editToken: 'b'.repeat(32),
      updatedAt: 1_700_000_000_000,
      snapshot,
    },
  ]);

  const parsed = parseProfilesBundle(serialized);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.profiles[0]?.snapshot?.activeCount, 3);
    assert.deepEqual(parsed.profiles[0]?.snapshot?.scraperIds, ['vornix', 'soryn', 'hexion']);
  }
});

test('draftActions helpers toggle, batch-set, switch modes, and reorder cleanly', () => {
  const base: DraftState = {
    label: 'Phone',
    mode: 'include',
    scraperIds: ['vornix', 'soryn'],
    pinnedOrder: [],
    autoHideIos: false,
    autoHideBdix: true,
    autoHideSetup: false,
  };

  const toggledOff = toggleScraperInDraft(base, 'soryn');
  assert.deepEqual(toggledOff.scraperIds, ['vornix']);

  const toggledOn = toggleScraperInDraft(toggledOff, 'hexion');
  assert.deepEqual(toggledOn.scraperIds, ['vornix', 'hexion']);

  const batched = batchSetInDraft(toggledOn, ['hexion', 'fendrix', 'lenyr'], true);
  assert.deepEqual(batched.scraperIds, ['vornix', 'hexion', 'fendrix', 'lenyr']);

  const reordered = reorderDraft(batched, ['lenyr', 'vornix', 'fendrix', 'hexion']);
  assert.deepEqual(reordered.scraperIds, ['lenyr', 'vornix', 'fendrix', 'hexion']);

  const activeSet = new Set(reordered.scraperIds);
  const activeScrapers = reordered.scraperIds
    .map((id) => byId.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const switched = switchDraftMode(reordered, 'exclude', normalized, activeScrapers, activeSet);
  assert.equal(switched.mode, 'exclude');
  assert.equal(switched.scraperIds.includes('lenyr'), false);
  assert.deepEqual(switched.pinnedOrder, ['lenyr', 'vornix', 'fendrix', 'hexion']);

  const excludeToggled = toggleScraperInDraft(switched, 'lenyr');
  assert.equal(excludeToggled.scraperIds.includes('lenyr'), true);
  assert.equal(excludeToggled.pinnedOrder.includes('lenyr'), false);
});
