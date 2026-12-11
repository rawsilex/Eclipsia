import { ArrowRight, ExternalLink, Heart, Scale, Send } from 'lucide-react';
import { SUPPORT_URL, TELEGRAM_URL, UPSTREAM_REPO_URL } from '../../api';

interface AboutSupportAndLegalProps {
  onOpenDmca: () => void;
}

const SUPPORT_PILLARS = [
  {
    title: 'Active plugin upkeep',
    detail: 'Funds ongoing fixes and new sources across all 51+ Eclipsia plugins as sites evolve.',
  },
  {
    title: 'Fast global delivery',
    detail: 'Keeps custom lineup links, instant updates, and the setup guide fast worldwide.',
  },
  {
    title: 'Free & open forever',
    detail: 'Zero ads, zero paywalls, zero analytics, and AGPL-3.0-or-later open source.',
  },
] as const;

export function AboutSupportAndLegal({ onOpenDmca }: AboutSupportAndLegalProps) {
  return (
    <>
      <section
        id="support"
        className="-mx-4 mt-12 scroll-mt-20 border-y border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-6 sm:-mx-6 sm:px-6 md:mx-0 md:overflow-hidden md:rounded-xl md:border md:border-[var(--border-strong)] md:p-7"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
              <Heart
                strokeWidth={1.75}
                className="h-3.5 w-3.5 text-rose-500/80"
                aria-hidden="true"
              />
              <span>Independent &amp; community-supported</span>
            </span>
            <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-[var(--fg)]">
              Keep Eclipsia fast, free, and ad-free.
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--fg-secondary)]">
              Eclipsia is built and maintained independently for the Nuvio community — no ads, no
              subscriptions, and no tracking. If Eclipsia makes movie night better on your phone or
              TV, you can support our work with a tip.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <a
              href={SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-5 text-[13.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
              <Heart strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              <span>Support via CoinSend</span>
            </a>
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 text-[13.5px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              <Send strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Telegram</span>
            </a>
            <a
              href={UPSTREAM_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 text-[13.5px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              <span>Source Code</span>
              <ExternalLink strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-5 sm:grid-cols-3">
          {SUPPORT_PILLARS.map((pillar) => (
            <div key={pillar.title}>
              <p className="text-[13px] font-medium text-[var(--fg)]">{pillar.title}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--fg-muted)]">
                {pillar.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="legal"
        aria-label="Legal and DMCA summary"
        className="mt-8 md:rounded-xl md:border md:border-[var(--border)] md:bg-[var(--bg-elevated)] md:p-5"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Scale
              strokeWidth={1.75}
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fg-secondary)]"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-[14.5px] font-semibold tracking-[-0.01em] text-[var(--fg)]">
                Legal, DMCA &amp; Open-Source License
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--fg-secondary)]">
                Eclipsia does not host, store, or stream any media files. Licensed under
                AGPL-3.0-or-later with zero tracking and full DMCA transparency.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenDmca}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[13px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.98] md:bg-[var(--bg)]"
          >
            <span>Read Legal &amp; DMCA</span>
            <ArrowRight strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>
    </>
  );
}
