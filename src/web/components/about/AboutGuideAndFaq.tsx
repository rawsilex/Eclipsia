import * as Accordion from '@radix-ui/react-accordion';
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Laptop,
  Monitor,
  Smartphone,
  Terminal,
  Tv,
} from 'lucide-react';
import { NUVIO_WEB_SYNC_URL } from '../../api';

interface AboutGuideAndFaqProps {
  onOpenSetup: () => void;
}

const SUPPORTED_DEVICES = [
  { label: 'Android Mobile', note: 'APK + direct sync', icon: Smartphone },
  { label: 'Android TV & Fire TV', note: 'TV APK + QR / sync', icon: Tv },
  { label: 'iPhone & iPad', note: 'AltStore / SideStore', icon: Smartphone },
  { label: 'Windows', note: 'Installer & portable', icon: Monitor },
  { label: 'Linux', note: 'AppImage & .deb', icon: Terminal },
  { label: 'LG webOS', note: 'Smart TV app', icon: Laptop },
  { label: 'Samsung Tizen', note: 'Smart TV app', icon: Tv },
] as const;

const FAQ_ITEMS = [
  {
    q: 'Why shouldn’t I turn on all 51+ sources at once?',
    a: 'Nuvio checks every active source right on your phone, computer, or TV whenever you open a movie or episode. Enabling dozens of duplicate sources makes searches slower and can lag TV sticks. Most people get the fastest, cleanest streams with 7 to 15 focused sources.',
  },
  {
    q: 'Does my Eclipsia link change if I edit my lineup later?',
    a: 'Never. Your personal Eclipsia link stays permanent. Whenever you add, remove, or reorder sources and tap Save, your link updates instantly — just tap Refresh inside Nuvio Plugins to pull your new lineup.',
  },
  {
    q: 'What is the difference between “Only my picks” and “All except hidden”?',
    a: '“Only my picks” includes only the exact sources you switch on, in the exact order you set. “All except hidden” starts with the entire Eclipsia library — including new sources we add in the future — and leaves out only the ones you turn off or filter out.',
  },
  {
    q: 'Is Direct Push to my Nuvio account safe?',
    a: 'Yes. When you sign in to push Eclipsia directly to Nuvio, your browser talks directly to official nuvio.tv servers. Eclipsia never sees, logs, or stores your email, password, or Nuvio session token, and your session clears automatically when you close the tab.',
  },
  {
    q: 'Why do I need a free TMDB API key inside Nuvio?',
    a: 'Nuvio uses TMDB to look up accurate titles, release years, episode numbers, and posters so Eclipsia sources can match the right streams. You only need to paste your free key once under Settings → Integrations → TMDB Enrichment.',
  },
  {
    q: 'How do Saved lineups work without creating an Eclipsia account?',
    a: 'Each lineup you create gets a private edit key saved right inside your browser so you can come back and update it anytime. Open Saved in the top bar to switch between lineups (like Phone vs Living Room TV) or export a quick JSON backup to move them to another device.',
  },
  {
    q: 'Does Eclipsia host or stream any movies or TV shows?',
    a: 'No. Eclipsia is open-source plugin software and a personal lineup builder under AGPL-3.0-or-later. We do not host, store, proxy, or stream any video or audio files.',
  },
] as const;

export function AboutGuideAndFaq({ onOpenSetup }: AboutGuideAndFaqProps) {
  return (
    <>
      <section id="devices" className="mt-12 scroll-mt-20">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--fg)]">
            Interactive setup for every device
          </h2>
          <a
            href={NUVIO_WEB_SYNC_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
          >
            <span>Open nuvio.tv Plugins</span>
            <ExternalLink strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="-mx-4 mt-4 border-y border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-5 sm:-mx-6 sm:px-6 md:mx-0 md:overflow-hidden md:rounded-xl md:border md:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--fg)]">
                Step-by-step installs for 7 Nuvio platforms
              </h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--fg-secondary)]">
                Our interactive Setup Guide walks you through installing Nuvio, adding your free
                TMDB key, and pushing Eclipsia straight to your Nuvio account — with built-in
                troubleshooting if anything gets stuck.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenSetup}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-5 text-[13.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
              <span>Open Setup Guide</span>
              <ArrowRight strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[var(--border)] pt-4 sm:grid-cols-3 sm:gap-2 lg:grid-cols-4">
            {SUPPORTED_DEVICES.map((device) => {
              const Icon = device.icon;
              return (
                <button
                  key={device.label}
                  type="button"
                  onClick={onOpenSetup}
                  className="flex items-start gap-2.5 rounded-lg py-2 text-left transition-colors hover:bg-[var(--bg-hover)] md:border md:border-[var(--border)] md:bg-[var(--bg)] md:p-3 md:hover:border-[var(--border-strong)] md:hover:bg-[var(--bg-subtle)]"
                >
                  <Icon
                    strokeWidth={1.75}
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fg-secondary)]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[var(--fg)]">
                      {device.label}
                    </p>
                    <p className="truncate text-[11.5px] text-[var(--fg-muted)]">{device.note}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section id="faq" className="mt-12 scroll-mt-20">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--fg)]">
            Common questions
          </h2>
          <p className="text-[13px] text-[var(--fg-muted)]">
            Plain answers about speed, privacy, and Nuvio sync
          </p>
        </div>

        <Accordion.Root
          type="single"
          collapsible
          className="-mx-4 mt-4 divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--bg-elevated)] sm:-mx-6 md:mx-0 md:overflow-hidden md:rounded-xl md:border"
        >
          {FAQ_ITEMS.map((item, idx) => (
            <Accordion.Item key={item.q} value={`faq-${idx}`}>
              <Accordion.Header>
                <Accordion.Trigger className="group flex min-h-[52px] w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-[14px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-hover)] sm:px-6 md:px-5">
                  <span>{item.q}</span>
                  <ChevronDown
                    strokeWidth={1.75}
                    className="h-4 w-4 shrink-0 text-[var(--fg-muted)] transition-transform duration-200 group-data-[state=open]:rotate-180"
                    aria-hidden="true"
                  />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="px-4 pb-4 text-[13.5px] leading-relaxed text-[var(--fg-secondary)] sm:px-6 md:px-5">
                {item.a}
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </section>
    </>
  );
}
