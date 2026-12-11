import { getLanguageLabel, type NormalizedScraper } from '../../../shared/normalize';
import { ResponsiveSheet } from '../ResponsiveSheet';

interface DetailSheetProps {
  scraper: NormalizedScraper | null;
  enabled: boolean;
  guardrailReason: string | null;
  onClose: () => void;
  onToggle: (id: string) => void;
}

export function DetailSheet({
  scraper,
  enabled,
  guardrailReason,
  onClose,
  onToggle,
}: DetailSheetProps) {
  const isSuppressed = guardrailReason !== null;

  return (
    <ResponsiveSheet
      open={scraper !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={scraper ? scraper.displayName : ''}
      description={
        scraper
          ? `${scraper.sourceAlias}${scraper.version ? ` · v${scraper.version}` : ''}`
          : undefined
      }
      footer={
        scraper ? (
          <button
            type="button"
            disabled={isSuppressed}
            onClick={() => onToggle(scraper.id)}
            className={`flex h-11 w-full items-center justify-center rounded-lg text-[14px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
              enabled && !isSuppressed
                ? 'border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--fg)] hover:bg-[var(--bg-hover)]'
                : 'bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:opacity-90'
            }`}
          >
            {isSuppressed ? guardrailReason : enabled ? 'Remove from lineup' : 'Add to lineup'}
          </button>
        ) : null
      }
    >
      {scraper ? (
        <div className="space-y-4">
          {scraper.rawDescription ? (
            <p className="text-[13.5px] leading-relaxed text-[var(--fg-secondary)]">
              {scraper.rawDescription}
            </p>
          ) : null}

          <dl className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-[13px]">
            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-[var(--fg-muted)]">Languages</dt>
              <dd className="text-right text-[var(--fg)]">
                {scraper.languages.length > 0
                  ? scraper.languages.map(getLanguageLabel).join(', ')
                  : 'Unspecified'}
              </dd>
            </div>

            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-[var(--fg-muted)]">Formats</dt>
              <dd className="font-mono text-right uppercase text-[var(--fg)]">
                {scraper.formats.length > 0 ? scraper.formats.join(' · ') : 'Standard'}
              </dd>
            </div>

            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-[var(--fg-muted)]">Content</dt>
              <dd className="text-right text-[var(--fg)]">
                {scraper.types
                  .map((type) => (type === 'movie' ? 'Movies' : 'TV Shows'))
                  .join(' · ')}
              </dd>
            </div>

            {scraper.quality ? (
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="shrink-0 text-[var(--fg-muted)]">Max quality</dt>
                <dd className="font-mono tabular-nums text-right text-[var(--fg)]">
                  {scraper.quality}
                </dd>
              </div>
            ) : null}

            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-[var(--fg-muted)]">Plugin ID</dt>
              <dd className="font-mono text-right text-[var(--fg-secondary)]">{scraper.id}</dd>
            </div>
          </dl>

          {scraper.requiresSetup ||
          scraper.hasSettings ||
          scraper.isIosDisabled ||
          scraper.isBdix ? (
            <div className="space-y-2 text-[12.5px] leading-relaxed">
              {scraper.requiresSetup ? (
                <p className="text-[var(--advisory)]">
                  Setup required: configure credentials or server details inside Nuvio after adding
                  Eclipsia.
                </p>
              ) : scraper.hasSettings ? (
                <p className="text-[var(--advisory)]">
                  Optional settings: extra playback preferences are available inside Nuvio.
                </p>
              ) : null}

              {scraper.isIosDisabled ? (
                <p className="text-[var(--advisory)]">
                  Not available on iOS: works on Android, Desktop, and TV builds.
                </p>
              ) : null}

              {scraper.isBdix ? (
                <p className="text-[var(--fg-secondary)]">
                  BDIX network: reachable only on participating Bangladesh ISP connections.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </ResponsiveSheet>
  );
}
