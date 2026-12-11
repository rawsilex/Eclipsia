import { ArrowUpToLine, ChevronDown, ChevronUp, GripVertical, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { NormalizedScraper } from '../../../shared/normalize';
import type { ConfigMode } from '../../../shared/schema';
import { ResponsiveSheet } from '../ResponsiveSheet';

interface OrderSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderedScrapers: readonly NormalizedScraper[];
  mode: ConfigMode;
  onReorder: (nextIds: string[]) => void;
  onRemove: (id: string) => void;
}

function moveItem(ids: readonly string[], fromIndex: number, toIndex: number): string[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || toIndex >= ids.length) {
    return [...ids];
  }
  const next = [...ids];
  const [moved] = next.splice(fromIndex, 1);
  if (moved !== undefined) {
    next.splice(toIndex, 0, moved);
  }
  return next;
}

export function OrderSheet({
  open,
  onOpenChange,
  orderedScrapers,
  mode,
  onReorder,
  onRemove,
}: OrderSheetProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const ids = orderedScrapers.map((s) => s.id);

  function handleHandlePointerDown(id: string, e: React.PointerEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(id);
  }

  function handleHandlePointerMove(id: string, e: React.PointerEvent<HTMLButtonElement>) {
    if (draggingId !== id || !listRef.current) return;
    const rows = Array.from(listRef.current.querySelectorAll<HTMLElement>('[data-order-row]'));
    const currentIndex = ids.indexOf(id);
    if (currentIndex === -1) return;

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row) continue;
      const rect = row.getBoundingClientRect();
      const midpoint = rect.top + rect.height / 2;
      if (e.clientY < midpoint) {
        if (i !== currentIndex) {
          onReorder(moveItem(ids, currentIndex, i > currentIndex ? i - 1 : i));
        }
        return;
      }
    }

    const lastIndex = rows.length - 1;
    if (lastIndex >= 0 && currentIndex !== lastIndex) {
      onReorder(moveItem(ids, currentIndex, lastIndex));
    }
  }

  function handleHandlePointerEnd(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingId(null);
  }

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Priority order"
      description={
        mode === 'include'
          ? 'Drag handles or use the arrows — Nuvio checks your sources from top to bottom.'
          : 'Sources you reorder stay pinned at the top while new Eclipsia plugins join below.'
      }
      footer={
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-[var(--cta-bg)] text-[14px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
        >
          Done
        </button>
      }
    >
      {orderedScrapers.length === 0 ? (
        <p className="py-8 text-center text-[13.5px] text-[var(--fg-muted)]">
          No sources selected yet.
        </p>
      ) : (
        <div
          ref={listRef}
          className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]"
        >
          {orderedScrapers.map((scraper, idx) => {
            const isDragging = draggingId === scraper.id;
            return (
              <div
                key={scraper.id}
                data-order-row={scraper.id}
                data-dragging={isDragging ? 'true' : undefined}
                className={`flex min-h-[56px] items-center gap-2 rounded-lg px-1 py-2 transition-all duration-150 ${
                  isDragging
                    ? 'z-10 scale-[1.01] bg-[var(--bg-subtle)] ring-1 ring-[var(--border-strong)] shadow-sm'
                    : ''
                }`}
              >
                <button
                  type="button"
                  aria-label={`Drag to reorder ${scraper.displayName}`}
                  onPointerDown={(e) => handleHandlePointerDown(scraper.id, e)}
                  onPointerMove={(e) => handleHandlePointerMove(scraper.id, e)}
                  onPointerUp={handleHandlePointerEnd}
                  onPointerCancel={handleHandlePointerEnd}
                  className="-ml-1 flex h-11 w-9 shrink-0 touch-none cursor-grab items-center justify-center rounded-md text-[var(--fg-faint)] transition-colors hover:text-[var(--fg-secondary)] active:cursor-grabbing active:text-[var(--fg)]"
                >
                  <GripVertical strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                </button>

                <span className="w-6 shrink-0 font-mono text-[12px] tabular-nums text-[var(--fg-muted)]">
                  {String(idx + 1).padStart(2, '0')}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-[var(--fg)]">
                    {scraper.displayName}
                  </p>
                  {scraper.sourceAlias && scraper.sourceAlias !== scraper.displayName ? (
                    <p className="truncate text-[12px] text-[var(--fg-muted)]">
                      {scraper.sourceAlias}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center">
                  {idx > 0 ? (
                    <button
                      type="button"
                      onClick={() => onReorder(moveItem(ids, idx, 0))}
                      aria-label={`Move ${scraper.displayName} to top`}
                      className="flex h-10 w-9 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]"
                    >
                      <ArrowUpToLine
                        strokeWidth={1.75}
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onReorder(moveItem(ids, idx, idx - 1))}
                    aria-label={`Move ${scraper.displayName} up`}
                    className="flex h-10 w-9 items-center justify-center rounded-md text-[var(--fg-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] disabled:opacity-25"
                  >
                    <ChevronUp strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    disabled={idx === orderedScrapers.length - 1}
                    onClick={() => onReorder(moveItem(ids, idx, idx + 1))}
                    aria-label={`Move ${scraper.displayName} down`}
                    className="flex h-10 w-9 items-center justify-center rounded-md text-[var(--fg-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] disabled:opacity-25"
                  >
                    <ChevronDown strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemove(scraper.id)}
                    aria-label={`Remove ${scraper.displayName}`}
                    className="flex h-10 w-9 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]"
                  >
                    <X strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ResponsiveSheet>
  );
}
