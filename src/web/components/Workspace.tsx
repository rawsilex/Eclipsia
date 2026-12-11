import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { lazy, Suspense, useRef, useState } from 'react';
import {
  collectAvailableFormats,
  collectAvailableLanguages,
  getGuardrailReason,
  matchesSearchQuery,
  type NormalizedScraper,
  type ScraperSortMode,
  sortScrapers,
} from '../../shared/normalize';
import { PRESETS } from '../../shared/presets';
import { ApiError } from '../api';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useWorkspaceDraft, type WorkspaceFilters } from '../hooks/useWorkspaceDraft';
import { ActionDock } from './ActionDock';
import { ConfigRail } from './ConfigRail';
import { PresetStrip } from './PresetStrip';
import { ProfileNotFoundView } from './ProfileNotFoundView';
import { type ListViewMode, ScraperList } from './ScraperList';
import { SearchBar } from './SearchBar';
import { SiteFooter } from './SiteFooter';
import { TopBar } from './TopBar';
import {
  ActiveFilterChips,
  EditHeaderBar,
  StatusBanners,
  TabletControlsBar,
} from './WorkspaceBanners';

const LazyDeliverySheet = lazy(() =>
  import('./sheets/DeliverySheet').then((m) => ({ default: m.DeliverySheet })),
);
const LazyDetailSheet = lazy(() =>
  import('./sheets/DetailSheet').then((m) => ({ default: m.DetailSheet })),
);
const LazyFilterSheet = lazy(() =>
  import('./sheets/FilterSheet').then((m) => ({ default: m.FilterSheet })),
);
const LazyOrderSheet = lazy(() =>
  import('./sheets/OrderSheet').then((m) => ({ default: m.OrderSheet })),
);
const LazySavedSheet = lazy(() =>
  import('./sheets/SavedSheet').then((m) => ({ default: m.SavedSheet })),
);

export type { WorkspaceFilters } from '../hooks/useWorkspaceDraft';

interface WorkspaceProps {
  configId: string | null;
  filters: WorkspaceFilters;
  onFiltersChange: (next: Partial<WorkspaceFilters>) => void;
}

export function Workspace({ configId, filters, onFiltersChange }: WorkspaceProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [viewMode, setViewMode] = useState<ListViewMode>('all');
  const [sortMode, setSortMode] = useState<ScraperSortMode>('alpha');
  const [focusedRowId, setFocusedRowId] = useState<string | null>(null);
  const [inspectedScraper, setInspectedScraper] = useState<NormalizedScraper | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);

  const state = useWorkspaceDraft({ configId, filters });
  const {
    upstreamQuery,
    configQuery,
    upstream,
    upstreamUpdateNotice,
    dismissUpstreamUpdate,
    loadedConfig,
    savedEntryForCurrent,
    normalizedScrapers,
    draft,
    updateDraft,
    hasUnsavedChanges,
    draftDiff,
    isReadOnlyEdit,
    compiledResult,
    activeScrapers,
    activeIdSet,
    activeRankById,
    activePresetId,
    savedProfiles,
    exportProfilesJson,
    importProfilesJson,
    undoState,
    dismissUndo,
    errorBanner,
    deliveryState,
    setDeliveryOpen,
    openCurrentDelivery,
    isSaving,
    isRestoring,
    canSave,
    ctaLabel,
    handleSubmit,
    handleToggleScraper,
    handleBatchSet,
    handleModeChange,
    handleReorder,
    handleSelectPreset,
    handleClearAll,
    handleUndo,
    handleDiscardChanges,
    handleGoHome,
    handleRemoveSavedProfile,
    handleSelectSavedProfile,
    handleRestoreSavedProfile,
  } = state;

  function matchesWorkspaceFilters(scraper: NormalizedScraper): boolean {
    if (!matchesSearchQuery(scraper, filters.q)) return false;
    if (filters.lang && !scraper.languages.includes(filters.lang)) return false;
    if (filters.type && !scraper.types.includes(filters.type)) return false;
    if (filters.fmt && !scraper.formats.includes(filters.fmt)) return false;
    return true;
  }

  const availableLanguages = collectAvailableLanguages(normalizedScrapers);
  const availableFormats = collectAvailableFormats(normalizedScrapers);
  const filteredAllScrapers = normalizedScrapers.filter(matchesWorkspaceFilters);
  const unselectedScrapers = normalizedScrapers.filter((s) => !activeIdSet.has(s.id));

  const viewScopedScrapers =
    viewMode === 'selected'
      ? activeScrapers.filter(matchesWorkspaceFilters)
      : viewMode === 'unselected'
        ? unselectedScrapers.filter(matchesWorkspaceFilters)
        : filteredAllScrapers;
  const visibleScrapers = sortScrapers(viewScopedScrapers, sortMode, activeRankById);

  const guardrailFlags = {
    autoHideBdix: draft.autoHideBdix,
    autoHideIos: draft.autoHideIos,
    autoHideSetup: draft.autoHideSetup,
  };
  const actionableVisibleScrapers = visibleScrapers.filter(
    (s) => getGuardrailReason(s, guardrailFlags) === null,
  );

  useKeyboardShortcuts({
    searchInputRef,
    searchQuery: filters.q,
    onClearSearch: () => onFiltersChange({ q: '' }),
    onSubmit: handleSubmit,
    rowScrapers: actionableVisibleScrapers,
    focusedRowId,
    onFocusRow: setFocusedRowId,
    onToggleRow: handleToggleScraper,
    onInspectRow: setInspectedScraper,
    isModalOpen:
      filterOpen || orderOpen || savedOpen || deliveryState.open || inspectedScraper !== null,
  });

  const activeFilterCount = (filters.lang ? 1 : 0) + (filters.type ? 1 : 0) + (filters.fmt ? 1 : 0);
  const handleResetFilters = () => onFiltersChange({ q: '', lang: '', type: '', fmt: '' });
  const handleNavigateHome = () => {
    setViewMode('all');
    handleGoHome();
  };

  if (
    configId &&
    !configQuery.isPending &&
    !configQuery.isFetching &&
    configQuery.isError &&
    configQuery.error instanceof ApiError &&
    configQuery.error.status === 404
  ) {
    return (
      <ProfileNotFoundView
        configId={configId}
        savedEntry={savedEntryForCurrent}
        upstreamVersion={upstream?.manifest.version ?? null}
        upstreamFetchedAt={upstream?.fetchedAt ?? null}
        isStale={upstream?.isStale ?? false}
        savedProfiles={savedProfiles}
        savedOpen={savedOpen}
        isRestoring={isRestoring}
        errorBanner={errorBanner}
        onOpenSaved={setSavedOpen}
        onHome={handleNavigateHome}
        onSelectProfile={handleSelectSavedProfile}
        onRemoveProfile={handleRemoveSavedProfile}
        onRestoreProfile={handleRestoreSavedProfile}
        onExportProfiles={exportProfilesJson}
        onImportProfiles={importProfilesJson}
      />
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] text-[var(--fg)]">
      <TopBar
        activePage="builder"
        upstreamVersion={upstream?.manifest.version ?? null}
        upstreamFetchedAt={upstream?.fetchedAt ?? null}
        isStale={upstream?.isStale ?? false}
        savedCount={savedProfiles.length}
        onHome={handleNavigateHome}
        onOpenSaved={() => setSavedOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-3.5 pb-12 sm:px-6 sm:pt-4 lg:pb-14">
        {configId && loadedConfig ? (
          <EditHeaderBar
            configId={configId}
            label={draft.label}
            hasUnsavedChanges={hasUnsavedChanges}
            draftDiff={draftDiff}
            onDiscardChanges={handleDiscardChanges}
            onOpenDelivery={openCurrentDelivery}
          />
        ) : (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--fg-muted)]">
            <p className="hidden sm:block">
              Pick the exact Eclipsia plugins you want for Nuvio — update anytime without
              re-pasting.
            </p>
            {savedProfiles.length === 0 ? (
              <Link
                to="/setup"
                className="inline-flex items-center gap-1 font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
              >
                <span>New to Nuvio? Follow the 2-minute Setup Guide</span>
                <ArrowRight strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        )}

        <StatusBanners
          configId={configId}
          isReadOnlyEdit={isReadOnlyEdit}
          canSave={canSave}
          isSaving={isSaving}
          errorBanner={errorBanner}
          undoMessage={undoState?.message ?? null}
          droppedCount={compiledResult?.droppedIds.length ?? 0}
          upstreamUpdateNotice={upstreamUpdateNotice}
          onDismissUpstreamUpdate={dismissUpstreamUpdate}
          onForkCopy={handleSubmit}
          onUndo={handleUndo}
          onDismissUndo={dismissUndo}
        />

        <div className="lg:flex lg:items-start lg:gap-6">
          <div className="min-w-0 flex-1 space-y-3">
            <SearchBar
              query={filters.q}
              onQueryChange={(q) => onFiltersChange({ q })}
              activeFilterCount={activeFilterCount}
              onOpenFilters={() => setFilterOpen(true)}
              inputRef={searchInputRef}
            />

            <TabletControlsBar
              draft={draft}
              onToggleBdix={() =>
                updateDraft((cur) => ({ ...cur, autoHideBdix: !cur.autoHideBdix }))
              }
              onToggleIos={() => updateDraft((cur) => ({ ...cur, autoHideIos: !cur.autoHideIos }))}
              onToggleSetup={() =>
                updateDraft((cur) => ({ ...cur, autoHideSetup: !cur.autoHideSetup }))
              }
              onModeChange={handleModeChange}
            />

            <ActiveFilterChips
              filters={filters}
              onFiltersChange={onFiltersChange}
              onResetFilters={handleResetFilters}
            />

            <PresetStrip
              presets={PRESETS}
              activePresetId={activePresetId}
              onSelectPreset={handleSelectPreset}
            />

            {upstreamQuery.isPending || (configId !== null && configQuery.isPending) ? (
              <div className="-mx-4 border-y border-[var(--border)] bg-[var(--bg-elevated)] sm:-mx-6 md:mx-0 md:rounded-xl md:border">
                <div className="divide-y divide-[var(--border)]">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="flex h-[58px] items-center justify-between gap-4 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-7 w-7 rounded-md bg-[var(--bg-subtle)]" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 w-36 rounded bg-[var(--bg-subtle)]" />
                          <div className="h-3 w-52 rounded bg-[var(--bg-subtle)] opacity-60" />
                        </div>
                      </div>
                      <div className="h-[22px] w-10 rounded-full bg-[var(--bg-subtle)]" />
                    </div>
                  ))}
                </div>
              </div>
            ) : configId && configQuery.isError && !configQuery.isFetching ? (
              <div className="-mx-4 border-y border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-12 text-center sm:-mx-6 md:mx-0 md:rounded-xl md:border">
                <p className="text-[14px] font-medium text-[var(--fg)]">
                  Couldn’t load this saved lineup right now
                </p>
                <p className="mt-1 text-[13px] text-[var(--fg-muted)]">
                  Check your connection and tap Retry to reload your saved picks.
                </p>
                <button
                  type="button"
                  onClick={() => void configQuery.refetch()}
                  className="mt-4 inline-flex h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-[13px] font-medium text-[var(--fg)]"
                >
                  Retry
                </button>
              </div>
            ) : upstreamQuery.isError ? (
              <div className="-mx-4 border-y border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-12 text-center sm:-mx-6 md:mx-0 md:rounded-xl md:border">
                <p className="text-[14px] font-medium text-[var(--fg)]">
                  Unable to load Eclipsia plugins right now
                </p>
                <p className="mt-1 text-[13px] text-[var(--fg-muted)]">
                  {upstreamQuery.error instanceof Error
                    ? upstreamQuery.error.message
                    : 'Please try again in a moment.'}
                </p>
                <button
                  type="button"
                  onClick={() => void upstreamQuery.refetch()}
                  className="mt-4 inline-flex h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-[13px] font-medium text-[var(--fg)]"
                >
                  Retry
                </button>
              </div>
            ) : (
              <ScraperList
                scrapers={visibleScrapers}
                totalCount={normalizedScrapers.length}
                activeCount={activeScrapers.length}
                unselectedCount={unselectedScrapers.length}
                activeRankById={activeRankById}
                focusedRowId={focusedRowId}
                onFocusRow={setFocusedRowId}
                autoHideIos={draft.autoHideIos}
                autoHideBdix={draft.autoHideBdix}
                autoHideSetup={draft.autoHideSetup}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                sortMode={sortMode}
                onSortModeChange={setSortMode}
                searchQuery={filters.q}
                hasActiveFilters={activeFilterCount > 0 || filters.q.trim().length > 0}
                onToggle={handleToggleScraper}
                onBatchSet={handleBatchSet}
                onInspect={setInspectedScraper}
                onResetFilters={handleResetFilters}
              />
            )}
          </div>

          <ConfigRail
            label={draft.label}
            onLabelChange={(label) => updateDraft((cur) => ({ ...cur, label }))}
            mode={draft.mode}
            onModeChange={handleModeChange}
            autoHideBdix={draft.autoHideBdix}
            onAutoHideBdixChange={(autoHideBdix) =>
              updateDraft((cur) => ({ ...cur, autoHideBdix }))
            }
            autoHideIos={draft.autoHideIos}
            onAutoHideIosChange={(autoHideIos) => updateDraft((cur) => ({ ...cur, autoHideIos }))}
            autoHideSetup={draft.autoHideSetup}
            onAutoHideSetupChange={(autoHideSetup) =>
              updateDraft((cur) => ({ ...cur, autoHideSetup }))
            }
            activeCount={activeScrapers.length}
            totalCount={normalizedScrapers.length}
            upstreamName={upstream?.manifest.name ?? 'Eclipsia'}
            ctaLabel={ctaLabel}
            isSaving={isSaving}
            canSave={canSave}
            hasUnsavedChanges={hasUnsavedChanges}
            draftDiff={draftDiff}
            existingConfigId={configId}
            onOpenOrder={() => setOrderOpen(true)}
            onOpenCurrentDelivery={openCurrentDelivery}
            onDiscardChanges={handleDiscardChanges}
            onClearAll={handleClearAll}
            onSubmit={handleSubmit}
          />
        </div>
      </main>

      <SiteFooter compactBottomPadding />

      <ActionDock
        activeCount={activeScrapers.length}
        totalCount={normalizedScrapers.length}
        mode={draft.mode}
        ctaLabel={ctaLabel}
        isSaving={isSaving}
        canSave={canSave}
        hasUnsavedChanges={hasUnsavedChanges}
        draftDiff={draftDiff}
        onOpenOrder={() => setOrderOpen(true)}
        onSubmit={handleSubmit}
      />

      <Suspense fallback={null}>
        {inspectedScraper ? (
          <LazyDetailSheet
            scraper={inspectedScraper}
            enabled={activeIdSet.has(inspectedScraper.id)}
            guardrailReason={getGuardrailReason(inspectedScraper, guardrailFlags)}
            onClose={() => setInspectedScraper(null)}
            onToggle={handleToggleScraper}
          />
        ) : null}

        {filterOpen ? (
          <LazyFilterSheet
            open={filterOpen}
            onOpenChange={setFilterOpen}
            availableLanguages={availableLanguages}
            availableFormats={availableFormats}
            selectedLang={filters.lang}
            selectedType={filters.type}
            selectedFormat={filters.fmt}
            onLangChange={(lang) => onFiltersChange({ lang })}
            onTypeChange={(type) => onFiltersChange({ type })}
            onFormatChange={(fmt) => onFiltersChange({ fmt })}
            label={draft.label}
            onLabelChange={(label) => updateDraft((cur) => ({ ...cur, label }))}
            mode={draft.mode}
            onModeChange={handleModeChange}
            autoHideBdix={draft.autoHideBdix}
            onAutoHideBdixChange={(autoHideBdix) =>
              updateDraft((cur) => ({ ...cur, autoHideBdix }))
            }
            autoHideIos={draft.autoHideIos}
            onAutoHideIosChange={(autoHideIos) => updateDraft((cur) => ({ ...cur, autoHideIos }))}
            autoHideSetup={draft.autoHideSetup}
            onAutoHideSetupChange={(autoHideSetup) =>
              updateDraft((cur) => ({ ...cur, autoHideSetup }))
            }
            matchedCount={filteredAllScrapers.length}
            onResetFilters={handleResetFilters}
          />
        ) : null}

        {orderOpen ? (
          <LazyOrderSheet
            open={orderOpen}
            onOpenChange={setOrderOpen}
            orderedScrapers={activeScrapers}
            mode={draft.mode}
            onReorder={handleReorder}
            onRemove={handleToggleScraper}
          />
        ) : null}

        {deliveryState.open ? (
          <LazyDeliverySheet
            open={deliveryState.open}
            onOpenChange={setDeliveryOpen}
            configId={deliveryState.id}
            editToken={deliveryState.token}
            wasUpdated={deliveryState.wasUpdated}
            compiledManifest={compiledResult?.manifest ?? null}
          />
        ) : null}

        {savedOpen ? (
          <LazySavedSheet
            open={savedOpen}
            onOpenChange={setSavedOpen}
            profiles={savedProfiles}
            activeConfigId={configId}
            onSelectProfile={handleSelectSavedProfile}
            onCreateNew={handleNavigateHome}
            onRemoveProfile={handleRemoveSavedProfile}
            onExportProfiles={exportProfilesJson}
            onImportProfiles={importProfilesJson}
          />
        ) : null}
      </Suspense>
    </div>
  );
}
