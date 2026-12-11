import { ArrowUpDown, ChevronDown, EyeOff } from 'lucide-react';
import { useState } from 'react';
import {
  getGuardrailReason,
  type NormalizedScraper,
  type ScraperSortMode,
} from '../../shared/normalize';
import { ScraperRow } from './ScraperRow';

export type ListViewMode = 'all' | 'selected' | 'unselected';

interface ScraperListProps {
  scrapers: readonly NormalizedScraper[];
  totalCount: number;
  activeCount: number;
  unselectedCount: number;
  activeRankById: ReadonlyMap<string, number>;
  focusedRowId: string | null;
  onFocusRow: (id: string) => void;
  autoHideIos: boolean;
  autoHideBdix: boolean;
  autoHideSetup: boolean;
  viewMode: ListViewMode;
  onViewModeChange: (mode: ListViewMode) => void;
  sortMode: ScraperSortMode;
  onSortModeChange: (mode: ScraperSortMode) => void;
  searchQuery: string;
  hasActiveFilters: boolean;
  onToggle: (id: string) => void;
  onBatchSet: (ids: readonly string[], enable: boolean) => void;
  onInspect: (scraper: NormalizedScraper) => void;
  onResetFilters: () => void;
}

const SORT_OPTIONS: readonly { value: ScraperSortMode; label: string }[] = [
  { value: 'alpha', label: 'A–Z' },
  { value: 'priority', label: 'Selected' },
  { value: 'quality', label: '4K' },
];

export function ScraperList({
  scrapers,
  totalCount,
  activeCount,
  unselectedCount,
  activeRankById,
  focusedRowId,
  onFocusRow,
  autoHideIos,
  autoHideBdix,
  autoHideSetup,
  viewMode,
  onViewModeChange,
  sortMode,
  onSortModeChange,
  searchQuery,
  hasActiveFilters,
  onToggle,
  onBatchSet,
  onInspect,
  onResetFilters,
}: ScraperListProps) {
  const [showHiddenDrawer, setShowHiddenDrawer] = useState(false);

  const guardrailFlags = { autoHideBdix, autoHideIos, autoHideSetup };
  const actionableScrapers: NormalizedScraper[] = [];
  const guardrailHiddenScrapers: { scraper: NormalizedScraper; reason: string }[] = [];

  for (const scraper of scrapers) {
    const reason = getGuardrailReason(scraper, guardrailFlags);
    if (reason) {
      guardrailHiddenScrapers.push({ scraper, reason });
    } else {
      actionableScrapers.push(scraper);
    }
  }

  const toggleableShownIds = actionableScrapers.map((s) => s.id);
  const allShownEnabled =
    toggleableShownIds.length > 0 && toggleableShownIds.every((id) => activeRankById.has(id));

  const forceExpandHidden =
    searchQuery.trim().length > 0 &&
    actionableScrapers.length === 0 &&
    guardrailHiddenScrapers.length > 0;
  const hiddenExpanded = showHiddenDrawer || forceExpandHidden;

  return (
    <div className="workbench-surface -mx-4 border-y border-[var(--border)] bg-[var(--bg-elevated)] sm:-mx-6 md:mx-0 md:rounded-xl md:border">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2 sm:py-2.5">
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5">
            {(
              [
                { value: 'all', label: 'All', count: totalCount },
                { value: 'selected', label: 'Selected', count: activeCount },
                { value: 'unselected', label: 'Unselected', count: unselectedCount },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => onViewModeChange(tab.value)}
                aria-pressed={viewMode === tab.value}
                className={`min-h-[30px] whitespace-nowrap rounded-md px-2 text-[11.5px] font-medium transition-colors duration-150 sm:px-2.5 sm:text-[12px] ${
                  viewMode === tab.value
                    ? 'bg-[var(--bg-elevated)] text-[var(--fg)] shadow-xs'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                {tab.label}{' '}
                <span className="font-mono tabular-nums text-[10.5px] opacity-75 sm:text-[11px]">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {hasActiveFilters ? (
            <span className="hidden font-mono text-[12px] tabular-nums text-[var(--fg-muted)] sm:inline">
              {actionableScrapers.length} ready
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2 text-[12px]">
          {hasActiveFilters && toggleableShownIds.length > 0 ? (
            <button
              type="button"
              onClick={() => onBatchSet(toggleableShownIds, !allShownEnabled)}
              className="min-h-[30px] rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              {allShownEnabled
                ? `Disable (${toggleableShownIds.length})`
                : `Enable (${toggleableShownIds.length})`}
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              const currentIdx = SORT_OPTIONS.findIndex((o) => o.value === sortMode);
              const nextOpt = SORT_OPTIONS[(currentIdx + 1) % SORT_OPTIONS.length];
              if (nextOpt) onSortModeChange(nextOpt.value);
            }}
            aria-label={`Sort sources: ${SORT_OPTIONS.find((o) => o.value === sortMode)?.label ?? 'A–Z'}`}
            className="inline-flex min-h-[32px] items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[11.5px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] active:scale-[0.98] sm:hidden"
          >
            <ArrowUpDown
              strokeWidth={1.75}
              className="h-3 w-3 text-[var(--fg-muted)]"
              aria-hidden="true"
            />
            <span>{SORT_OPTIONS.find((o) => o.value === sortMode)?.label}</span>
          </button>

          <fieldset className="hidden rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 sm:inline-flex">
            <legend className="sr-only">Sort sources</legend>
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSortModeChange(opt.value)}
                aria-pressed={sortMode === opt.value}
                className={`min-h-[28px] whitespace-nowrap rounded-md px-2 text-[11.5px] font-medium transition-colors ${
                  sortMode === opt.value
                    ? 'bg-[var(--bg-elevated)] text-[var(--fg)] shadow-xs'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </fieldset>
        </div>
      </div>

      {actionableScrapers.length > 0 ? (
        <div
          aria-hidden="true"
          className="sticky top-12 z-10 hidden items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg-elevated)]/95 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--fg-muted)] backdrop-blur-sm lg:flex"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3 pr-1">
            <span className="w-7 shrink-0" />
            <span className="min-w-0 flex-1">Provider</span>
            <div className="flex shrink-0 items-center gap-4">
              <span className="w-11 text-right">Quality</span>
              <span className="w-[172px]">Category &amp; Languages</span>
              <span className="w-[86px] text-right">Status</span>
            </div>
            <span className="w-3.5 shrink-0" />
          </div>
          <span className="w-[78px] shrink-0 text-right">Active</span>
        </div>
      ) : null}

      {actionableScrapers.length === 0 && guardrailHiddenScrapers.length === 0 ? (
        <div className="px-4 py-14 text-center">
          <p className="text-[14px] font-medium text-[var(--fg)]">
            {viewMode === 'selected'
              ? 'No sources picked yet'
              : viewMode === 'unselected'
                ? 'Every matching source is already on'
                : 'No sources match your filters'}
          </p>
          <p className="mt-1 text-[13px] text-[var(--fg-muted)]">
            {viewMode === 'selected'
              ? 'Switch to All or pick a preset above to turn on sources.'
              : viewMode === 'unselected'
                ? 'Switch to All or Selected to review your active lineup.'
                : 'Try another source name, language, or clear active filters.'}
          </p>
          {viewMode !== 'all' ? (
            <button
              type="button"
              onClick={() => onViewModeChange('all')}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-[13px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.98]"
            >
              Show all sources
            </button>
          ) : hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-[13px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.98]"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      ) : (
        <>
          {actionableScrapers.length > 0 ? (
            <div className="divide-y divide-[var(--border)]">
              {actionableScrapers.map((scraper) => {
                const rank = activeRankById.get(scraper.id) ?? null;
                return (
                  <ScraperRow
                    key={scraper.id}
                    scraper={scraper}
                    enabled={rank !== null}
                    rank={rank}
                    focused={focusedRowId === scraper.id}
                    guardrailReason={null}
                    onFocus={onFocusRow}
                    onToggle={onToggle}
                    onInspect={onInspect}
                  />
                );
              })}
            </div>
          ) : null}

          {guardrailHiddenScrapers.length > 0 ? (
            <div
              className={
                actionableScrapers.length > 0
                  ? 'border-t border-[var(--border)] bg-[var(--bg)]/50 md:rounded-b-xl'
                  : 'md:rounded-b-xl'
              }
            >
              <button
                type="button"
                onClick={() => setShowHiddenDrawer((cur) => !cur)}
                aria-expanded={hiddenExpanded}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 text-[12.5px] font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg-secondary)]"
              >
                <span className="inline-flex items-center gap-2">
                  <EyeOff strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {guardrailHiddenScrapers.length}{' '}
                    {guardrailHiddenScrapers.length === 1 ? 'source' : 'sources'} hidden by smart
                    filters
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[12px]">
                  <span>{hiddenExpanded ? 'Hide' : 'Inspect'}</span>
                  <ChevronDown
                    strokeWidth={1.75}
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      hiddenExpanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </button>

              {hiddenExpanded ? (
                <div className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                  {guardrailHiddenScrapers.map(({ scraper, reason }) => (
                    <ScraperRow
                      key={scraper.id}
                      scraper={scraper}
                      enabled={false}
                      rank={null}
                      focused={focusedRowId === scraper.id}
                      guardrailReason={reason}
                      onFocus={onFocusRow}
                      onToggle={onToggle}
                      onInspect={onInspect}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
