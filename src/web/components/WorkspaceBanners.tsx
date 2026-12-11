import { Check, Copy, CopyPlus, QrCode, RotateCcw, Undo2, X } from 'lucide-react';
import { useState } from 'react';
import { getLanguageLabel } from '../../shared/normalize';
import type { ConfigMode } from '../../shared/schema';
import { buildManifestUrl } from '../api';
import type { DraftDiff, DraftState, WorkspaceFilters } from '../hooks/useWorkspaceDraft';

interface EditHeaderBarProps {
  configId: string;
  label: string;
  hasUnsavedChanges: boolean;
  draftDiff: DraftDiff | null;
  onDiscardChanges: () => void;
  onOpenDelivery: () => void;
}

export function EditHeaderBar({
  configId,
  label,
  hasUnsavedChanges,
  draftDiff,
  onDiscardChanges,
  onOpenDelivery,
}: EditHeaderBarProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildManifestUrl(configId));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      return;
    }
  }

  return (
    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <p className="truncate text-[14.5px] font-semibold tracking-[-0.01em] text-[var(--fg)]">
          {label.trim() || 'Eclipsia lineup'}
        </p>
        <span className="font-mono text-[12px] text-[var(--fg-muted)]">/m/{configId}</span>
        {hasUnsavedChanges ? (
          <button
            type="button"
            onClick={onDiscardChanges}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--advisory)] transition-opacity hover:opacity-80 lg:hidden"
          >
            <RotateCcw strokeWidth={1.75} className="h-3 w-3" aria-hidden="true" />
            <span>
              {draftDiff?.summary ? `${draftDiff.summary} · Discard` : 'Unsaved · Discard'}
            </span>
          </button>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-[12.5px] font-medium text-[var(--fg-secondary)] transition-all duration-150 hover:border-[var(--border-strong)] hover:text-[var(--fg)] active:scale-[0.98]"
        >
          {copied ? (
            <>
              <Check
                strokeWidth={1.75}
                className="h-3.5 w-3.5 text-[var(--accent)]"
                aria-hidden="true"
              />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy link</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onOpenDelivery}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-[12.5px] font-medium text-[var(--fg-secondary)] transition-all duration-150 hover:border-[var(--border-strong)] hover:text-[var(--fg)] active:scale-[0.98]"
        >
          <QrCode strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Send &amp; QR</span>
        </button>
      </div>
    </div>
  );
}

interface StatusBannersProps {
  configId: string | null;
  isReadOnlyEdit: boolean;
  canSave: boolean;
  isSaving: boolean;
  errorBanner: string | null;
  undoMessage: string | null;
  droppedCount: number;
  upstreamUpdateNotice: { fromVersion: string; toVersion: string } | null;
  onDismissUpstreamUpdate: () => void;
  onForkCopy: () => void;
  onUndo: () => void;
  onDismissUndo: () => void;
}

export function StatusBanners({
  configId,
  isReadOnlyEdit,
  canSave,
  isSaving,
  errorBanner,
  undoMessage,
  droppedCount,
  upstreamUpdateNotice,
  onDismissUpstreamUpdate,
  onForkCopy,
  onUndo,
  onDismissUndo,
}: StatusBannersProps) {
  return (
    <>
      {upstreamUpdateNotice ? (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-[12.5px]">
          <p className="text-[var(--fg-secondary)]">
            Eclipsia updated{' '}
            <span className="font-mono text-[var(--fg)]">v{upstreamUpdateNotice.fromVersion}</span>{' '}
            → <span className="font-mono text-[var(--fg)]">v{upstreamUpdateNotice.toVersion}</span>{' '}
            — presets and plugins refreshed automatically.
          </p>
          <button
            type="button"
            onClick={onDismissUpstreamUpdate}
            aria-label="Dismiss update notice"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]"
          >
            <X strokeWidth={1.75} className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {isReadOnlyEdit && configId ? (
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[13px]">
          <p className="text-[var(--fg-secondary)]">
            Viewing <span className="font-mono text-[var(--fg)]">/m/{configId}</span> in read-only
            mode on this device.
          </p>
          <button
            type="button"
            onClick={onForkCopy}
            disabled={!canSave || isSaving}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 text-[12.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-40"
          >
            <CopyPlus strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save as New Copy</span>
          </button>
        </div>
      ) : null}

      {errorBanner ? (
        <div
          role="alert"
          className="mb-3.5 rounded-xl border border-[var(--advisory-border)] bg-[var(--advisory-bg)] px-3.5 py-2.5 text-[13px] text-[var(--advisory)]"
        >
          {errorBanner}
        </div>
      ) : null}

      {undoMessage ? (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-[13px]">
          <span className="text-[var(--fg-secondary)]">{undoMessage}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              <Undo2 strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={onDismissUndo}
              aria-label="Dismiss notification"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              <X strokeWidth={1.75} className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      {droppedCount > 0 ? (
        <p className="mb-3 text-[12.5px] text-[var(--fg-muted)]">
          {droppedCount} retired {droppedCount === 1 ? 'plugin was' : 'plugins were'} removed
          automatically.
        </p>
      ) : null}
    </>
  );
}

interface TabletControlsBarProps {
  draft: DraftState;
  onToggleBdix: () => void;
  onToggleIos: () => void;
  onToggleSetup: () => void;
  onModeChange: (mode: ConfigMode) => void;
}

export function TabletControlsBar({
  draft,
  onToggleBdix,
  onToggleIos,
  onToggleSetup,
  onModeChange,
}: TabletControlsBarProps) {
  const filters = [
    { label: 'Hide BDIX', active: draft.autoHideBdix, onToggle: onToggleBdix },
    { label: 'Hide Non-iOS', active: draft.autoHideIos, onToggle: onToggleIos },
    { label: 'Hide Setup', active: draft.autoHideSetup, onToggle: onToggleSetup },
  ] as const;

  return (
    <div className="hidden items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 md:flex lg:hidden">
      <div className="flex flex-wrap items-center gap-1.5">
        {filters.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.onToggle}
            aria-pressed={item.active}
            className={`min-h-[34px] whitespace-nowrap rounded-lg border px-2.5 text-[12.5px] font-medium transition-colors ${
              item.active
                ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--fg)]'
                : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="inline-flex shrink-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-[12.5px]">
        {(
          [
            { value: 'include', label: 'Only picks' },
            { value: 'exclude', label: 'All except' },
          ] as const
        ).map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => onModeChange(item.value)}
            aria-pressed={draft.mode === item.value}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              draft.mode === item.value
                ? 'bg-[var(--bg-elevated)] text-[var(--fg)] shadow-xs'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ActiveFilterChipsProps {
  filters: WorkspaceFilters;
  onFiltersChange: (patch: Partial<WorkspaceFilters>) => void;
  onResetFilters: () => void;
}

export function ActiveFilterChips({
  filters,
  onFiltersChange,
  onResetFilters,
}: ActiveFilterChipsProps) {
  if (!filters.lang && !filters.type && !filters.fmt) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
      {filters.lang ? (
        <button
          type="button"
          onClick={() => onFiltersChange({ lang: '' })}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          <span>Language: {getLanguageLabel(filters.lang)}</span>
          <X className="h-3 w-3 opacity-70" aria-hidden="true" />
        </button>
      ) : null}
      {filters.type ? (
        <button
          type="button"
          onClick={() => onFiltersChange({ type: '' })}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          <span>Type: {filters.type === 'movie' ? 'Movies' : 'TV Shows'}</span>
          <X className="h-3 w-3 opacity-70" aria-hidden="true" />
        </button>
      ) : null}
      {filters.fmt ? (
        <button
          type="button"
          onClick={() => onFiltersChange({ fmt: '' })}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 font-mono uppercase text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          <span>{filters.fmt}</span>
          <X className="h-3 w-3 opacity-70" aria-hidden="true" />
        </button>
      ) : null}
      <button
        type="button"
        onClick={onResetFilters}
        className="px-1.5 text-[12px] text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
      >
        Clear
      </button>
    </div>
  );
}
