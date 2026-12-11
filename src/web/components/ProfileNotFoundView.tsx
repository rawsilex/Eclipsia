import { AlertCircle, RotateCcw, Trash2 } from 'lucide-react';
import { lazy, Suspense } from 'react';
import type { SavedProfile } from '../api';
import { SiteFooter } from './SiteFooter';
import { TopBar } from './TopBar';

const LazySavedSheet = lazy(() =>
  import('./sheets/SavedSheet').then((m) => ({ default: m.SavedSheet })),
);

interface ProfileNotFoundViewProps {
  configId: string;
  savedEntry: SavedProfile | null;
  upstreamVersion: string | null;
  upstreamFetchedAt: number | null;
  isStale: boolean;
  savedProfiles: readonly SavedProfile[];
  savedOpen: boolean;
  isRestoring: boolean;
  errorBanner: string | null;
  onOpenSaved: (open: boolean) => void;
  onHome: () => void;
  onSelectProfile: (id: string) => void;
  onRemoveProfile: (id: string) => void;
  onRestoreProfile: (profile: SavedProfile) => void;
  onExportProfiles: () => string;
  onImportProfiles: (
    rawJson: string,
  ) => { ok: true; importedCount: number } | { ok: false; error: string };
}

export function ProfileNotFoundView({
  configId,
  savedEntry,
  upstreamVersion,
  upstreamFetchedAt,
  isStale,
  savedProfiles,
  savedOpen,
  isRestoring,
  errorBanner,
  onOpenSaved,
  onHome,
  onSelectProfile,
  onRemoveProfile,
  onRestoreProfile,
  onExportProfiles,
  onImportProfiles,
}: ProfileNotFoundViewProps) {
  const canRestore = Boolean(savedEntry?.snapshot);
  const savedSourceCount =
    savedEntry?.snapshot?.activeCount ?? savedEntry?.snapshot?.scraperIds.length ?? null;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] text-[var(--fg)]">
      <TopBar
        activePage="builder"
        upstreamVersion={upstreamVersion}
        upstreamFetchedAt={upstreamFetchedAt}
        isStale={isStale}
        savedCount={savedProfiles.length}
        onHome={onHome}
        onOpenSaved={() => onOpenSaved(true)}
      />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]">
          <AlertCircle
            strokeWidth={1.75}
            className="h-5 w-5 text-[var(--fg-secondary)]"
            aria-hidden="true"
          />
        </div>

        <h1 className="mt-4 text-[18px] font-semibold tracking-[-0.015em] text-[var(--fg)]">
          {canRestore
            ? 'This saved link expired on the server'
            : 'This Eclipsia link was not found'}
        </h1>

        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--fg-secondary)]">
          {canRestore ? (
            <>
              We still have a local backup of{' '}
              <span className="font-medium text-[var(--fg)]">
                {savedEntry?.label ?? 'your lineup'}
              </span>
              {savedSourceCount !== null ? ` (${savedSourceCount} sources)` : ''} stored safely in
              this browser. Restore it in one tap to get a fresh working Nuvio link.
            </>
          ) : (
            <>
              The link <span className="font-mono text-[var(--fg)]">/m/{configId}</span> is no
              longer available. You can remove it from Saved or start a fresh lineup in seconds.
            </>
          )}
        </p>

        {errorBanner ? (
          <p
            role="alert"
            className="mt-3 w-full rounded-lg border border-[var(--advisory-border)] bg-[var(--advisory-bg)] px-3 py-2 text-[12.5px] text-[var(--advisory)]"
          >
            {errorBanner}
          </p>
        ) : null}

        <div className="mt-6 flex w-full flex-col gap-2">
          {canRestore && savedEntry ? (
            <button
              type="button"
              disabled={isRestoring}
              onClick={() => onRestoreProfile(savedEntry)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-5 text-[14px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
            >
              <RotateCcw strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              <span>{isRestoring ? 'Restoring lineup...' : 'Restore Profile'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onHome}
              className="flex h-11 w-full items-center justify-center rounded-lg bg-[var(--cta-bg)] px-5 text-[14px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
              Start a fresh lineup
            </button>
          )}

          {savedEntry ? (
            <button
              type="button"
              onClick={() => {
                onRemoveProfile(savedEntry.id);
                onHome();
              }}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-4 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Remove from Saved</span>
            </button>
          ) : null}

          {canRestore ? (
            <button
              type="button"
              onClick={onHome}
              className="flex h-10 w-full items-center justify-center text-[13px] font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
            >
              Start fresh instead
            </button>
          ) : null}
        </div>
      </main>

      <SiteFooter />

      {savedOpen ? (
        <Suspense fallback={null}>
          <LazySavedSheet
            open={savedOpen}
            onOpenChange={onOpenSaved}
            profiles={savedProfiles}
            activeConfigId={null}
            onSelectProfile={onSelectProfile}
            onCreateNew={onHome}
            onRemoveProfile={onRemoveProfile}
            onExportProfiles={onExportProfiles}
            onImportProfiles={onImportProfiles}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
