import { ArrowUpDown } from 'lucide-react';
import type { ConfigMode } from '../../shared/schema';
import type { DraftDiff } from '../hooks/useWorkspaceDraft';

interface ActionDockProps {
  activeCount: number;
  totalCount: number;
  mode: ConfigMode;
  ctaLabel: string;
  isSaving: boolean;
  canSave: boolean;
  hasUnsavedChanges: boolean;
  draftDiff: DraftDiff | null;
  onOpenOrder: () => void;
  onSubmit: () => void;
}

export function ActionDock({
  activeCount,
  totalCount,
  mode,
  ctaLabel,
  isSaving,
  canSave,
  hasUnsavedChanges,
  draftDiff,
  onOpenOrder,
  onSubmit,
}: ActionDockProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 select-none border-t border-[var(--border)] bg-[var(--bg-backdrop)] backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:inset-x-6 md:bottom-4 md:mx-auto md:max-w-xl md:rounded-2xl md:border md:pb-0 md:shadow-lg lg:hidden">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4">
        <button
          type="button"
          onClick={onOpenOrder}
          disabled={activeCount === 0}
          className="-ml-2 flex min-h-[44px] min-w-0 items-center gap-2 rounded-lg px-2 text-left transition-colors hover:bg-[var(--bg-hover)] active:scale-[0.98] disabled:opacity-45"
        >
          <span className="font-mono text-[14px] font-medium tabular-nums text-[var(--fg)]">
            {activeCount}
            <span className="text-[var(--fg-muted)]"> / {totalCount}</span>
          </span>
          <span className="text-[var(--fg-faint)]" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1 text-[13px] text-[var(--fg-secondary)]">
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{mode === 'include' ? 'Order' : 'Priority'}</span>
          </span>
          {hasUnsavedChanges ? (
            <span className="hidden font-mono text-[11.5px] font-medium text-[var(--advisory)] sm:inline">
              · {draftDiff?.summary ?? 'Unsaved'}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSave || isSaving}
          className="flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[var(--cta-bg)] px-4 text-[13.5px] font-medium text-[var(--cta-fg)] transition-all duration-150 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSaving ? 'Saving...' : ctaLabel}
        </button>
      </div>
    </div>
  );
}
