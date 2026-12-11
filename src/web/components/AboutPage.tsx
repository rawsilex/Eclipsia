import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { ArrowRight, Compass, SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { collectAvailableLanguages, normalizeManifestScrapers } from '../../shared/normalize';
import { fetchUpstream } from '../api';
import { useSavedProfiles } from '../hooks/useSavedProfiles';
import { AboutArchitecture } from './about/AboutArchitecture';
import { AboutGuideAndFaq } from './about/AboutGuideAndFaq';
import { AboutSupportAndLegal } from './about/AboutSupportAndLegal';
import { SiteFooter } from './SiteFooter';
import { TopBar } from './TopBar';

const LazySavedSheet = lazy(() =>
  import('./sheets/SavedSheet').then((m) => ({ default: m.SavedSheet })),
);

const SECTION_LINKS = [
  { href: '#catalog', label: 'What’s inside' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#devices', label: 'Setup & devices' },
  { href: '#faq', label: 'FAQ' },
  { href: '#support', label: 'Support' },
] as const;

export function AboutPage() {
  const navigate = useNavigate();
  const [savedOpen, setSavedOpen] = useState(false);
  const { savedProfiles, removeProfile, exportProfilesJson, importProfilesJson } =
    useSavedProfiles();

  const upstreamQuery = useQuery({
    queryKey: ['upstream'],
    queryFn: fetchUpstream,
    staleTime: 60_000,
  });

  const upstream = upstreamQuery.data ?? null;
  const normalized = upstream ? normalizeManifestScrapers(upstream.manifest.scrapers) : [];
  const languageCount = collectAvailableLanguages(normalized).length;
  const fourKCount = normalized.filter((s) => s.quality === '4K').length;

  function goBuilder() {
    void navigate({ to: '/', search: {} });
  }

  function goSetup() {
    void navigate({ to: '/setup' });
  }

  function goDmca() {
    void navigate({ to: '/dmca' });
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] text-[var(--fg)]">
      <TopBar
        activePage="about"
        upstreamVersion={upstream?.manifest.version ?? null}
        upstreamFetchedAt={upstream?.fetchedAt ?? null}
        isStale={upstream?.isStale ?? false}
        savedCount={savedProfiles.length}
        onHome={goBuilder}
        onOpenSaved={() => setSavedOpen(true)}
      />

      <main className="mx-auto w-full max-w-[920px] flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-10 sm:pb-20">
        <header className="pb-7 md:border-b md:border-[var(--border)] md:pb-8">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
              Official Eclipsia Home
            </span>
            {upstream ? (
              <span className="font-mono text-[11.5px] tabular-nums text-[var(--fg-muted)]">
                v{upstream.manifest.version} · {normalized.length} sources · {languageCount}{' '}
                languages
              </span>
            ) : null}
          </div>

          <h1 className="mt-3.5 max-w-2xl text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-[var(--fg)] sm:text-[40px]">
            The official plugin library for Nuvio.
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--fg-secondary)] sm:text-[16.5px]">
            We build and maintain {normalized.length > 0 ? `${normalized.length}+` : '51+'}{' '}
            streaming sources for Nuvio — covering Movies, TV, Anime, K-Drama, and Indian &amp;
            Regional cinema in {languageCount > 0 ? `${languageCount}+` : '14+'} languages, up to
            4K. Pick only what you watch, send it straight to Nuvio, and get automatic updates
            forever.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={goBuilder}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-5 text-[13.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
              <SlidersHorizontal strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              <span>Build your lineup</span>
            </button>
            <button
              type="button"
              onClick={goSetup}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[13.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.98]"
            >
              <Compass strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              <span>2-minute Setup Guide</span>
              <ArrowRight strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="Page sections"
            className="strip-scroll-x no-scrollbar mt-6 flex items-center gap-1.5 overflow-x-auto"
          >
            {SECTION_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-[34px] shrink-0 items-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-[12.5px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </header>

        <div className="pt-10">
          <AboutArchitecture
            totalSources={normalized.length}
            languageCount={languageCount}
            fourKCount={fourKCount}
            scrapers={normalized}
          />
          <AboutGuideAndFaq onOpenSetup={goSetup} />
          <AboutSupportAndLegal onOpenDmca={goDmca} />
        </div>
      </main>

      <SiteFooter />

      {savedOpen ? (
        <Suspense fallback={null}>
          <LazySavedSheet
            open={savedOpen}
            onOpenChange={setSavedOpen}
            profiles={savedProfiles}
            activeConfigId={null}
            onSelectProfile={(id) => void navigate({ to: '/edit/$id', params: { id }, search: {} })}
            onCreateNew={goBuilder}
            onRemoveProfile={removeProfile}
            onExportProfiles={exportProfilesJson}
            onImportProfiles={importProfilesJson}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
