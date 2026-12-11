import { type RefObject, useEffect, useRef } from 'react';
import type { NormalizedScraper } from '../../shared/normalize';

interface UseKeyboardShortcutsOptions {
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onClearSearch: () => void;
  onSubmit: () => void;
  rowScrapers: readonly NormalizedScraper[];
  focusedRowId: string | null;
  onFocusRow: (id: string | null) => void;
  onToggleRow: (id: string) => void;
  onInspectRow: (scraper: NormalizedScraper) => void;
  isModalOpen: boolean;
}

export function useKeyboardShortcuts(options: UseKeyboardShortcutsOptions) {
  const latestRef = useRef(options);
  latestRef.current = options;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const {
        searchInputRef,
        searchQuery,
        onClearSearch,
        onSubmit,
        rowScrapers,
        focusedRowId,
        onFocusRow,
        onToggleRow,
        onInspectRow,
        isModalOpen,
      } = latestRef.current;

      const target = e.target as HTMLElement | null;
      const isEditingField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        onSubmit();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (e.key === 'Escape') {
        if (document.activeElement === searchInputRef.current) {
          if (searchQuery.length > 0) {
            onClearSearch();
          } else {
            searchInputRef.current?.blur();
          }
          return;
        }
        if (!isModalOpen && focusedRowId) {
          onFocusRow(null);
        }
        return;
      }

      if (isEditingField || isModalOpen || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (rowScrapers.length === 0) return;

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        const curIdx = focusedRowId ? rowScrapers.findIndex((s) => s.id === focusedRowId) : -1;
        const nextIdx = curIdx < 0 ? 0 : Math.min(rowScrapers.length - 1, curIdx + 1);
        const nextScraper = rowScrapers[nextIdx];
        if (nextScraper) {
          onFocusRow(nextScraper.id);
          document
            .querySelector<HTMLElement>(`[data-scraper-id="${CSS.escape(nextScraper.id)}"]`)
            ?.scrollIntoView({ block: 'nearest' });
        }
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        const curIdx = focusedRowId ? rowScrapers.findIndex((s) => s.id === focusedRowId) : 0;
        const prevIdx = Math.max(0, curIdx - 1);
        const prevScraper = rowScrapers[prevIdx];
        if (prevScraper) {
          onFocusRow(prevScraper.id);
          document
            .querySelector<HTMLElement>(`[data-scraper-id="${CSS.escape(prevScraper.id)}"]`)
            ?.scrollIntoView({ block: 'nearest' });
        }
        return;
      }

      if (!focusedRowId) return;

      const focusedScraper = rowScrapers.find((s) => s.id === focusedRowId);
      if (!focusedScraper) return;

      if (e.key === ' ') {
        e.preventDefault();
        onToggleRow(focusedScraper.id);
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        onInspectRow(focusedScraper);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
