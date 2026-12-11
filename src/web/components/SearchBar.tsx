import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { RefObject } from 'react';

interface SearchBarProps {
  query: string;
  onQueryChange: (next: string) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function SearchBar({
  query,
  onQueryChange,
  activeFilterCount,
  onOpenFilters,
  inputRef,
}: SearchBarProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search name, 4K, Hindi..."
          aria-label="Search Eclipsia sources"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-11 text-base text-[var(--fg)] placeholder:text-[var(--fg-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] focus:border-[var(--border-strong)] focus:outline-none sm:text-[14px]"
        />
        {query.length > 0 ? (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
            className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] active:scale-[0.95]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 select-none items-center rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--fg-muted)] lg:inline-flex">
            /
          </kbd>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenFilters}
        aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : 'Open filters'}
        className={`flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[13px] font-medium transition-all duration-150 active:scale-[0.98] ${
          activeFilterCount > 0
            ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--fg)]'
            : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]'
        }`}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        <span>Filters</span>
        {activeFilterCount > 0 ? (
          <span className="font-mono text-[12px] tabular-nums text-[var(--fg)]">
            · {activeFilterCount}
          </span>
        ) : null}
      </button>
    </div>
  );
}
