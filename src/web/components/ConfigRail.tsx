import * as Switch from '@radix-ui/react-switch';
import { AlertTriangle, ArrowUpDown, ExternalLink, Gauge, RotateCcw, Zap } from 'lucide-react';
import type { ConfigMode } from '../../shared/schema';
import type { DraftDiff } from '../hooks/useWorkspaceDraft';

interface ConfigRailProps {
  label: string;
  onLabelChange: (value: string) => void;
  mode: ConfigMode;
  onModeChange: (mode: ConfigMode) => void;
  autoHideBdix: boolean;
  onAutoHideBdixChange: (value: boolean) => void;
  autoHideIos: boolean;
  onAutoHideIosChange: (value: boolean) => void;
  autoHideSetup: boolean;
  onAutoHideSetupChange: (value: boolean) => void;
  activeCount: number;
  totalCount: number;
  upstreamName: string;
  ctaLabel: string;
  isSaving: boolean;
  canSave: boolean;
  hasUnsavedChanges: boolean;
  draftDiff: DraftDiff | null;
  existingConfigId: string | null;
  onOpenOrder: () => void;
  onOpenCurrentDelivery: () => void;
  onDiscardChanges: () => void;
  onClearAll: () => void;
  onSubmit: () => void;
}

function getSpeedCue(count: number) {
  if (count === 0) {
    return {
      label: 'Pick at least 1 source',
      tone: 'text-[var(--advisory)]',
      icon: AlertTriangle,
    };
  }
  if (count <= 20) {
    return { label: 'Fast & snappy in Nuvio', tone: 'text-[var(--accent)]', icon: Zap };
  }
  if (count <= 34) {
    return { label: 'Balanced speed', tone: 'text-[var(--fg-secondary)]', icon: Gauge };
  }
  return {
    label: 'Slower on phones & TV sticks',
    tone: 'text-[var(--advisory)]',
    icon: AlertTriangle,
  };
}

export function ConfigRail({
  label,
  onLabelChange,
  mode,
  onModeChange,
  autoHideBdix,
  onAutoHideBdixChange,
  autoHideIos,
  onAutoHideIosChange,
  autoHideSetup,
  onAutoHideSetupChange,
  activeCount,
  totalCount,
  upstreamName,
  ctaLabel,
  isSaving,
  canSave,
  hasUnsavedChanges,
  draftDiff,
  existingConfigId,
  onOpenOrder,
  onOpenCurrentDelivery,
  onDiscardChanges,
  onClearAll,
  onSubmit,
}: ConfigRailProps) {
  const cleanLabel = label.trim();
  const ratio = totalCount > 0 ? Math.min(100, Math.round((activeCount / totalCount) * 100)) : 0;
  const speedCue = getSpeedCue(activeCount);
  const SpeedIcon = speedCue.icon;

  return (
    <aside className="sticky top-[68px] hidden w-[348px] shrink-0 self-start lg:block xl:w-[360px]">
      <div
        className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5"
        style={{ boxShadow: 'var(--rail-shadow)' }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--fg)]">
            Your lineup
          </h2>
          <span className="font-mono text-[14px] font-medium tabular-nums text-[var(--fg)]">
            {activeCount}
            <span className="text-[var(--fg-muted)]"> / {totalCount}</span>
          </span>
        </div>

        <div className="mt-2.5">
          <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className="h-full origin-left rounded-full transition-transform duration-200 transition-snappy"
              style={{
                transform: `scaleX(${ratio / 100})`,
                backgroundColor:
                  activeCount > 34 || activeCount === 0 ? 'var(--advisory)' : 'var(--accent)',
              }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px]">
            <span className={`inline-flex items-center gap-1.5 ${speedCue.tone}`}>
              <SpeedIcon strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{speedCue.label}</span>
            </span>
            {hasUnsavedChanges && existingConfigId ? (
              <button
                type="button"
                onClick={onDiscardChanges}
                className="inline-flex shrink-0 items-center gap-1 font-mono text-[11.5px] font-medium text-[var(--advisory)] transition-opacity hover:opacity-80"
              >
                <RotateCcw strokeWidth={1.75} className="h-3 w-3" aria-hidden="true" />
                <span>{draftDiff?.summary ?? 'Discard'}</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 space-y-4 border-t border-[var(--border)] pt-4">
          <div>
            <label
              htmlFor="desktop-profile-label"
              className="block text-[12px] font-medium text-[var(--fg-secondary)]"
            >
              Lineup name <span className="font-normal text-[var(--fg-muted)]">(optional)</span>
            </label>
            <input
              id="desktop-profile-label"
              type="text"
              maxLength={32}
              value={label}
              onChange={(e) => onLabelChange(e.target.value)}
              placeholder="Phone, Living Room TV, Anime..."
              className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[13.5px] text-[var(--fg)] placeholder:text-[var(--fg-faint)] transition-colors hover:border-[var(--border-strong)] focus:border-[var(--border-strong)] focus:outline-none"
            />
            <p className="mt-1 truncate font-mono text-[11.5px] text-[var(--fg-muted)]">
              Shows in Nuvio as: {cleanLabel ? `${upstreamName} · ${cleanLabel}` : upstreamName}
            </p>
          </div>

          <div>
            <span className="block text-[12px] font-medium text-[var(--fg-secondary)]">
              How new releases behave
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1">
              <button
                type="button"
                onClick={() => onModeChange('include')}
                aria-pressed={mode === 'include'}
                className={`h-8 rounded-md text-[12.5px] font-medium transition-colors duration-150 ${
                  mode === 'include'
                    ? 'bg-[var(--bg-elevated)] text-[var(--fg)] shadow-xs'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                Only my picks
              </button>
              <button
                type="button"
                onClick={() => onModeChange('exclude')}
                aria-pressed={mode === 'exclude'}
                className={`h-8 rounded-md text-[12.5px] font-medium transition-colors duration-150 ${
                  mode === 'exclude'
                    ? 'bg-[var(--bg-elevated)] text-[var(--fg)] shadow-xs'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                All except hidden
              </button>
            </div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--fg-muted)]">
              {mode === 'include'
                ? 'Only the sources you turn on appear, in your exact order.'
                : 'New Eclipsia plugins join automatically unless you turn them off.'}
            </p>
          </div>

          <div className="space-y-3 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-[var(--fg)]">Hide BDIX</p>
                <p className="text-[12px] text-[var(--fg-muted)]">Bangladesh ISP-only servers</p>
              </div>
              <Switch.Root
                checked={autoHideBdix}
                onCheckedChange={onAutoHideBdixChange}
                aria-label="Hide BDIX sources"
                className="relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] data-[state=checked]:bg-[var(--accent)] data-[state=unchecked]:bg-[var(--switch-off)]"
              >
                <Switch.Thumb className="pointer-events-none block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-[var(--switch-thumb)] shadow-xs transition-transform duration-150 data-[state=checked]:translate-x-[20px]" />
              </Switch.Root>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-[var(--fg)]">Hide Non-iOS</p>
                <p className="text-[12px] text-[var(--fg-muted)]">
                  Skip sources unavailable on iPhone &amp; iPad
                </p>
              </div>
              <Switch.Root
                checked={autoHideIos}
                onCheckedChange={onAutoHideIosChange}
                aria-label="Hide non-iOS sources"
                className="relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] data-[state=checked]:bg-[var(--accent)] data-[state=unchecked]:bg-[var(--switch-off)]"
              >
                <Switch.Thumb className="pointer-events-none block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-[var(--switch-thumb)] shadow-xs transition-transform duration-150 data-[state=checked]:translate-x-[20px]" />
              </Switch.Root>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-[var(--fg)]">Hide Needs Setup</p>
                <p className="text-[12px] text-[var(--fg-muted)]">
                  Skip sources that need extra keys or logins
                </p>
              </div>
              <Switch.Root
                checked={autoHideSetup}
                onCheckedChange={onAutoHideSetupChange}
                aria-label="Hide sources that need setup"
                className="relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] data-[state=checked]:bg-[var(--accent)] data-[state=unchecked]:bg-[var(--switch-off)]"
              >
                <Switch.Thumb className="pointer-events-none block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-[var(--switch-thumb)] shadow-xs transition-transform duration-150 data-[state=checked]:translate-x-[20px]" />
              </Switch.Root>
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onOpenOrder}
                disabled={activeCount === 0}
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-3 text-[13px] font-medium text-[var(--fg)] transition-all duration-150 hover:border-[var(--border-strong)] active:scale-[0.98] disabled:opacity-40"
              >
                <ArrowUpDown strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Priority order</span>
              </button>
              <button
                type="button"
                onClick={onClearAll}
                disabled={activeCount === 0}
                className="h-9 rounded-lg px-2.5 text-[12.5px] font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] disabled:opacity-40"
              >
                Reset
              </button>
            </div>

            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSave || isSaving}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-4 text-[14px] font-medium text-[var(--cta-fg)] transition-all duration-150 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>{isSaving ? 'Saving...' : ctaLabel}</span>
              {!isSaving ? (
                <kbd className="hidden rounded border border-current/20 px-1.5 py-0.5 font-mono text-[10.5px] opacity-65 xl:inline">
                  ⌘S
                </kbd>
              ) : null}
            </button>

            {existingConfigId ? (
              <button
                type="button"
                onClick={onOpenCurrentDelivery}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-medium text-[var(--fg-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]"
              >
                <ExternalLink strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Send to Nuvio &amp; QR code</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <p className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2 text-[11px] text-[var(--fg-faint)]">
        <span>
          <kbd className="font-mono text-[var(--fg-muted)]">↑↓</kbd> Navigate
        </span>
        <span>
          <kbd className="font-mono text-[var(--fg-muted)]">Space</kbd> Toggle
        </span>
        <span>
          <kbd className="font-mono text-[var(--fg-muted)]">↵</kbd> Inspect
        </span>
        <span>
          <kbd className="font-mono text-[var(--fg-muted)]">/</kbd> Search
        </span>
      </p>
    </aside>
  );
}
