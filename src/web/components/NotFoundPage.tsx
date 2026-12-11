import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { Compass, SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { fetchUpstream } from '../api';
import { useSavedProfiles } from '../hooks/useSavedProfiles';
import { BrandMark } from './BrandMark';
import { SiteFooter } from './SiteFooter';
import { TopBar } from './TopBar';

const LazySavedSheet = lazy(() =>
  import('./sheets/SavedSheet').then((m) => ({ default: m.SavedSheet })),
);

export function NotFoundPage() {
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

  function goBuilder() {
    void navigate({ to: '/', search: {} });
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] text-[var(--fg)]">
      <TopBar
        activePage="none"
        upstreamVersion={upstream?.manifest.version ?? null}
        upstreamFetchedAt={upstream?.fetchedAt ?? null}
        isStale={upstream?.isStale ?? false}
        savedCount={savedProfiles.length}
        onHome={goBuilder}
        onOpenSaved={() => setSavedOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-20 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg)]">
          <BrandMark size={22} />
        </div>

        <p className="mt-5 font-mono text-[11.5px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
          404 · Page Not Found
        </p>

        <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.025em] text-[var(--fg)] sm:text-[26px]">
          We couldn’t find that page.
        </h1>

        <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--fg-secondary)]">
          The link may have moved or been mistyped. Jump back into the plugin builder or open our
          guided setup for Nuvio.
        </p>

        <div className="mt-7 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            to="/"
            search={{}}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-5 text-[13.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
          >
            <SlidersHorizontal strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
            <span>Open Builder</span>
          </Link>
          <Link
            to="/setup"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 text-[13.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.98]"
          >
            <Compass strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
            <span>Setup Guide</span>
          </Link>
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
