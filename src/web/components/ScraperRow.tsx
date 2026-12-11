import * as Switch from '@radix-ui/react-switch';
import {
  ChevronRight,
  Clapperboard,
  Film,
  Globe,
  HardDrive,
  KeyRound,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tv,
} from 'lucide-react';
import type { NormalizedScraper } from '../../shared/normalize';

interface ScraperRowProps {
  scraper: NormalizedScraper;
  enabled: boolean;
  rank: number | null;
  focused?: boolean;
  guardrailReason: string | null;
  onFocus?: (id: string) => void;
  onToggle: (id: string) => void;
  onInspect: (scraper: NormalizedScraper) => void;
}

function formatLanguageSummary(languages: readonly string[]): string {
  if (languages.length === 0) return '';
  const shown = languages.slice(0, 3).map((code) => code.toUpperCase());
  if (languages.length > 3) {
    return `${shown.join(', ')} +${languages.length - 3}`;
  }
  return shown.join(', ');
}

function CategoryGlyph({ scraper, active }: { scraper: NormalizedScraper; active: boolean }) {
  const cls = `h-3.5 w-3.5 shrink-0 transition-colors ${
    active ? 'text-[var(--fg)]' : 'text-[var(--fg-muted)]'
  }`;
  if (scraper.isBdix) return <HardDrive strokeWidth={1.75} className={cls} aria-hidden="true" />;
  const cat = scraper.primaryCategory?.toLowerCase() ?? '';
  if (cat.includes('anime') || cat.includes('donghua')) {
    return <Sparkles strokeWidth={1.75} className={cls} aria-hidden="true" />;
  }
  if (cat.includes('k-drama') || cat.includes('tv')) {
    return <Tv strokeWidth={1.75} className={cls} aria-hidden="true" />;
  }
  if (cat.includes('classic') || cat.includes('vintage')) {
    return <Clapperboard strokeWidth={1.75} className={cls} aria-hidden="true" />;
  }
  if (
    cat.includes('regional') ||
    cat.includes('multi') ||
    cat.includes('french') ||
    cat.includes('italian')
  ) {
    return <Globe strokeWidth={1.75} className={cls} aria-hidden="true" />;
  }
  return <Film strokeWidth={1.75} className={cls} aria-hidden="true" />;
}

export function ScraperRow({
  scraper,
  enabled,
  rank,
  focused = false,
  guardrailReason,
  onFocus,
  onToggle,
  onInspect,
}: ScraperRowProps) {
  const langSummary = formatLanguageSummary(scraper.languages);
  const mobileMeta: string[] = [];
  if (scraper.quality) mobileMeta.push(scraper.quality);
  if (scraper.primaryCategory) mobileMeta.push(scraper.primaryCategory);
  if (langSummary) mobileMeta.push(langSummary);

  const desktopCategoryLang = [scraper.primaryCategory, langSummary].filter(Boolean).join(' · ');
  const isSuppressed = guardrailReason !== null;
  const isActive = enabled && !isSuppressed;

  const advisory = scraper.requiresSetup
    ? { label: 'Setup', icon: KeyRound }
    : scraper.isIosDisabled
      ? { label: 'No iOS', icon: Smartphone }
      : scraper.hasSettings
        ? { label: 'Settings', icon: SlidersHorizontal }
        : null;

  const AdvisoryIcon = advisory?.icon ?? null;

  return (
    <div
      data-scraper-id={scraper.id}
      data-focused={focused ? 'true' : undefined}
      className={`group flex min-h-[60px] select-none items-center justify-between gap-2 px-4 transition-colors duration-150 hover:bg-[var(--bg-hover)] lg:min-h-[52px] ${
        focused ? 'bg-[var(--bg-hover)] ring-1 ring-inset ring-[var(--border-strong)]' : ''
      } ${isSuppressed ? 'opacity-50' : ''}`}
    >
      <button
        type="button"
        onClick={() => onInspect(scraper)}
        onMouseEnter={() => onFocus?.(scraper.id)}
        className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-1 text-left transition-opacity focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--border-strong)] active:opacity-80"
      >
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
            isActive
              ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)]'
              : 'border-[var(--border)] bg-[var(--bg)]'
          }`}
        >
          <CategoryGlyph scraper={scraper} active={isActive} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-baseline gap-1.5">
            <span
              className={`shrink-0 text-[14.5px] font-medium tracking-[-0.01em] transition-colors ${
                isActive ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
              }`}
            >
              {scraper.displayName}
            </span>
            {scraper.sourceAlias && scraper.sourceAlias !== scraper.displayName ? (
              <>
                <span className="shrink-0 text-[var(--fg-faint)]" aria-hidden="true">
                  ·
                </span>
                <span className="truncate text-[13.5px] text-[var(--fg-muted)]">
                  {scraper.sourceAlias}
                </span>
              </>
            ) : null}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] leading-snug text-[var(--fg-muted)] lg:hidden">
            {mobileMeta.map((part, idx) => (
              <span key={part} className="inline-flex items-center gap-1.5">
                {idx > 0 ? (
                  <span className="text-[var(--fg-faint)]" aria-hidden="true">
                    ·
                  </span>
                ) : null}
                <span className={part === '4K' || part === '1080p' ? 'font-mono tabular-nums' : ''}>
                  {part}
                </span>
              </span>
            ))}

            {advisory && AdvisoryIcon ? (
              <span className="inline-flex items-center gap-1 font-medium text-[var(--advisory)]">
                {mobileMeta.length > 0 ? (
                  <span className="text-[var(--fg-faint)]" aria-hidden="true">
                    ·
                  </span>
                ) : null}
                <AdvisoryIcon strokeWidth={1.75} className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{advisory.label}</span>
              </span>
            ) : null}

            {isSuppressed ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)]">
                <span className="text-[var(--fg-faint)]" aria-hidden="true">
                  ·
                </span>
                <span>{guardrailReason}</span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-4 lg:flex">
          <span
            className={`w-11 text-right font-mono text-[12px] tabular-nums ${
              scraper.quality === '4K' ? 'font-medium text-[var(--fg)]' : 'text-[var(--fg-muted)]'
            }`}
          >
            {scraper.quality ?? '—'}
          </span>

          <span className="w-[172px] truncate text-[12.5px] text-[var(--fg-muted)]">
            {desktopCategoryLang || 'General'}
          </span>

          <span className="flex w-[86px] items-center justify-end gap-1 truncate text-[12px]">
            {isSuppressed ? (
              <span className="truncate text-[var(--fg-secondary)]">{guardrailReason}</span>
            ) : advisory && AdvisoryIcon ? (
              <span className="inline-flex items-center gap-1 font-medium text-[var(--advisory)]">
                <AdvisoryIcon strokeWidth={1.75} className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{advisory.label}</span>
              </span>
            ) : null}
          </span>
        </div>

        <ChevronRight
          strokeWidth={1.75}
          className="hidden h-3.5 w-3.5 shrink-0 text-[var(--fg-faint)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 sm:block"
          aria-hidden="true"
        />
      </button>

      <div className="flex h-11 w-[78px] shrink-0 items-center justify-end gap-2.5">
        <span
          title={rank !== null ? `Priority ${rank}` : undefined}
          className="w-7 text-right font-mono text-[11.5px] tabular-nums text-[var(--fg-faint)]"
        >
          {rank !== null ? `#${String(rank).padStart(2, '0')}` : ''}
        </span>
        <Switch.Root
          checked={isActive}
          disabled={isSuppressed}
          onCheckedChange={() => onToggle(scraper.id)}
          aria-label={`Toggle ${scraper.displayName} (${scraper.sourceAlias})`}
          className="relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] disabled:cursor-not-allowed data-[state=checked]:bg-[var(--accent)] data-[state=unchecked]:bg-[var(--switch-off)]"
        >
          <Switch.Thumb className="transition-snappy pointer-events-none block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-[var(--switch-thumb)] shadow-xs transition-transform duration-200 data-[state=checked]:translate-x-[20px]" />
        </Switch.Root>
      </div>
    </div>
  );
}
