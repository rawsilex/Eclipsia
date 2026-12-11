import {
  ArrowRight,
  Clapperboard,
  Film,
  Globe,
  KeyRound,
  Languages,
  Layers,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tv,
  Zap,
} from 'lucide-react';
import type { NormalizedScraper } from '../../../shared/normalize';

interface AboutArchitectureProps {
  totalSources: number;
  languageCount: number;
  fourKCount: number;
  scrapers: readonly NormalizedScraper[];
}

const FLOW_STAGES = [
  {
    step: '01',
    title: 'Pick your favorites',
    subtitle: 'In seconds · No login',
    icon: SlidersHorizontal,
    detail:
      'Start with a tuned preset for your phone, TV, or language — or hand-pick the exact movies, anime, K-Drama, and regional sources you want.',
    meta: 'Recommended sweet spot: 7–15 sources',
  },
  {
    step: '02',
    title: 'Push or paste once',
    subtitle: 'Direct to Nuvio or QR',
    icon: Send,
    detail:
      'Push your Eclipsia lineup directly to your Nuvio account, scan a QR code on your TV, or paste your personal link into Nuvio Settings once.',
    meta: 'Works on Phone, TV, Desktop & Smart TV',
  },
  {
    step: '03',
    title: 'Always up to date',
    subtitle: 'Automatic live sync',
    icon: Sparkles,
    detail:
      'Whenever we fix a source, add a new release, or retire a broken server, your Nuvio lineup stays current automatically — zero re-pasting.',
    meta: 'Edit anytime from your browser',
  },
] as const;

const CAPABILITIES = [
  {
    icon: Zap,
    title: 'Fast & snappy on every screen',
    body: 'Nuvio checks every enabled source right on your device. Picking a focused lineup keeps searches fast and battery-friendly on phones and TV sticks.',
  },
  {
    icon: Layers,
    title: 'Built & maintained in-house',
    body: 'We maintain the Eclipsia plugin catalog ourselves. Fixes, version updates, and retired servers sync cleanly so you never get stuck with stale copies.',
  },
  {
    icon: Send,
    title: 'Direct Nuvio account push',
    body: 'Send your lineup straight into your Nuvio profile from your browser — your credentials talk only to nuvio.tv and never touch Eclipsia servers.',
  },
  {
    icon: SlidersHorizontal,
    title: 'One permanent link, edit anytime',
    body: 'Your personal Eclipsia link never changes. Tweak sources or drag your favorites to the top on your phone, tap Save, and refresh in Nuvio.',
  },
  {
    icon: ShieldCheck,
    title: 'Smart device & region filters',
    body: 'Automatically skip iPhone-incompatible sources, local Bangladesh ISP servers, or login-only sources — even as new plugins join the catalog.',
  },
  {
    icon: KeyRound,
    title: 'Private by design, zero accounts',
    body: 'No Eclipsia account, no ads, and no tracking cookies. Your saved lineups live in your browser, with 1-tap JSON backup whenever you switch devices.',
  },
] as const;

export function AboutArchitecture({
  totalSources,
  languageCount,
  fourKCount,
  scrapers,
}: AboutArchitectureProps) {
  const animeAndAsianCount = scrapers.filter((s) => {
    const cat = s.primaryCategory?.toLowerCase() ?? '';
    return (
      cat.includes('anime') ||
      cat.includes('k-drama') ||
      cat.includes('kdrama') ||
      cat.includes('asian') ||
      cat.includes('donghua')
    );
  }).length;
  const indianRegionalCount = scrapers.filter((s) => {
    if (s.isBdix) return false;
    const cat = s.primaryCategory?.toLowerCase() ?? '';
    return (
      cat.includes('regional') ||
      s.languages.some((l) => l === 'hi' || l === 'ta' || l === 'te' || l === 'ml' || l === 'bn')
    );
  }).length;
  const moviesTvCount = scrapers.filter((s) => {
    const cat = s.primaryCategory?.toLowerCase() ?? '';
    return (
      cat.includes('mainstream') ||
      cat.includes('movie') ||
      cat.includes('tv') ||
      cat.includes('multi') ||
      cat.includes('classic') ||
      cat.includes('vintage')
    );
  }).length;

  const catalogPillars = [
    {
      icon: Film,
      label: 'Movies & TV',
      stat: moviesTvCount > 0 ? `${moviesTvCount} sources` : 'Movies & series',
      detail: 'English & international hits, multi-source aggregators, and 4K HDR streams.',
    },
    {
      icon: Clapperboard,
      label: 'Anime & Asian Drama',
      stat: animeAndAsianCount > 0 ? `${animeAndAsianCount} sources` : 'Anime & K-Drama',
      detail: 'Subbed & dubbed Anime, K-Drama, C-Drama, and J-Drama tuned for fast lookup.',
    },
    {
      icon: Tv,
      label: 'Indian & Regional',
      stat: indianRegionalCount > 0 ? `${indianRegionalCount} sources` : 'Regional cinema',
      detail: 'Hindi, Tamil, Telugu, Malayalam, Bengali, and South Indian dual-audio libraries.',
    },
    {
      icon: Languages,
      label: 'Global reach & 4K',
      stat:
        languageCount > 0
          ? `${languageCount}+ languages · ${fourKCount} in 4K`
          : '14+ languages · Up to 4K',
      detail: `${totalSources > 0 ? totalSources : 51}+ total plugins actively maintained in the open.`,
    },
  ] as const;

  return (
    <>
      <section id="catalog" className="scroll-mt-20">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--fg)]">
            What’s inside Eclipsia
          </h2>
          <p className="text-[13px] text-[var(--fg-muted)]">
            One curated catalog, customized to how you watch
          </p>
        </div>

        <div className="-mx-4 mt-4 divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--bg-elevated)] sm:-mx-6 md:mx-0 md:grid md:grid-cols-2 md:gap-3 md:divide-y-0 md:border-0 md:bg-transparent lg:grid-cols-4">
          {catalogPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.label}
                className="flex flex-col justify-between px-4 py-4 sm:px-6 md:rounded-xl md:border md:border-[var(--border)] md:bg-[var(--bg-elevated)] md:p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 md:block">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]">
                      <Icon strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--fg-muted)] md:hidden">
                      {pillar.stat}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-[14.5px] font-semibold tracking-[-0.01em] text-[var(--fg)] md:mt-3">
                    {pillar.label}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--fg-secondary)] md:text-[12.5px]">
                    {pillar.detail}
                  </p>
                </div>
                <p className="mt-3 hidden border-t border-[var(--border)] pt-2.5 font-mono text-[11px] tabular-nums text-[var(--fg-muted)] md:block">
                  {pillar.stat}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section id="how-it-works" className="mt-12 scroll-mt-20">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--fg)]">
            How it works
          </h2>
          <p className="inline-flex items-center gap-1.5 text-[13px] text-[var(--fg-muted)]">
            <Globe strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>From landing to streaming in under 2 minutes</span>
          </p>
        </div>

        <div className="-mx-4 mt-4 divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--bg-elevated)] sm:-mx-6 md:mx-0 md:grid md:grid-cols-1 md:gap-3 md:divide-y-0 md:border-0 md:bg-transparent lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-stretch">
          {FLOW_STAGES.map((stage, idx) => {
            const StageIcon = stage.icon;
            return (
              <div key={stage.step} className="contents">
                <div className="flex flex-col justify-between px-4 py-4 sm:px-6 md:rounded-xl md:border md:border-[var(--border)] md:bg-[var(--bg-elevated)] md:p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]">
                        <StageIcon strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[11.5px] font-medium text-[var(--fg-muted)]">
                        {stage.step}
                      </span>
                    </div>
                    <h3 className="mt-3 text-[15px] font-semibold tracking-[-0.01em] text-[var(--fg)]">
                      {stage.title}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[var(--fg-muted)]">{stage.subtitle}</p>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--fg-secondary)]">
                      {stage.detail}
                    </p>
                  </div>
                  <p className="mt-3 font-mono text-[11px] text-[var(--fg-muted)] md:mt-4 md:border-t md:border-[var(--border)] md:pt-2.5">
                    {stage.meta}
                  </p>
                </div>

                {idx < FLOW_STAGES.length - 1 ? (
                  <div
                    aria-hidden="true"
                    className="hidden items-center justify-center py-0.5 text-[var(--fg-faint)] lg:flex lg:px-0.5 lg:py-0"
                  >
                    <ArrowRight strokeWidth={1.75} className="h-4 w-4" />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Why Eclipsia" className="mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--fg)]">
            Designed around how you actually watch
          </h2>
          <p className="text-[13px] text-[var(--fg-muted)]">
            Calm, fast, and effortless across every screen
          </p>
        </div>

        <div className="-mx-4 mt-4 border-y border-[var(--border)] bg-[var(--bg-elevated)] sm:-mx-6 md:mx-0 md:overflow-hidden md:rounded-xl md:border">
          <div className="grid grid-cols-1 divide-y divide-[var(--border)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
            {CAPABILITIES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`px-4 py-4 sm:px-6 md:p-5 ${idx >= 2 ? 'sm:border-t sm:border-[var(--border)]' : ''} ${
                    idx === 2 ? 'lg:border-t-0' : ''
                  } ${idx % 2 === 1 ? 'sm:border-l sm:border-[var(--border)] lg:border-l-0' : ''} ${
                    idx % 3 !== 0 ? 'lg:border-l lg:border-[var(--border)]' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon
                      strokeWidth={1.75}
                      className="h-4 w-4 shrink-0 text-[var(--fg-secondary)]"
                      aria-hidden="true"
                    />
                    <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--fg)]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--fg-secondary)]">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
