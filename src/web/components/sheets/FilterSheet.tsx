import * as Switch from '@radix-ui/react-switch';
import { getLanguageLabel, type NormalizedContentType } from '../../../shared/normalize';
import type { ConfigMode } from '../../../shared/schema';
import { ResponsiveSheet } from '../ResponsiveSheet';

interface FilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableLanguages: readonly string[];
  availableFormats: readonly string[];
  selectedLang: string;
  selectedType: NormalizedContentType | '';
  selectedFormat: string;
  onLangChange: (lang: string) => void;
  onTypeChange: (type: NormalizedContentType | '') => void;
  onFormatChange: (fmt: string) => void;
  label: string;
  onLabelChange: (label: string) => void;
  mode: ConfigMode;
  onModeChange: (mode: ConfigMode) => void;
  autoHideBdix: boolean;
  onAutoHideBdixChange: (value: boolean) => void;
  autoHideIos: boolean;
  onAutoHideIosChange: (value: boolean) => void;
  autoHideSetup: boolean;
  onAutoHideSetupChange: (value: boolean) => void;
  matchedCount: number;
  onResetFilters: () => void;
}

export function FilterSheet({
  open,
  onOpenChange,
  availableLanguages,
  availableFormats,
  selectedLang,
  selectedType,
  selectedFormat,
  onLangChange,
  onTypeChange,
  onFormatChange,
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
  matchedCount,
  onResetFilters,
}: FilterSheetProps) {
  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Filters & preferences"
      description="Narrow the list by language, type, or device compatibility."
      footer={
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-[44px] rounded-lg px-3 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
          >
            Reset filters
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[var(--cta-bg)] px-4 text-[13.5px] font-medium text-[var(--cta-fg)] transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
          >
            Show {matchedCount} {matchedCount === 1 ? 'source' : 'sources'}
          </button>
        </div>
      }
    >
      <div className="divide-y divide-[var(--border)]">
        <div className="space-y-4 pb-5 lg:hidden">
          <div>
            <label
              htmlFor="mobile-profile-label"
              className="block text-[12.5px] text-[var(--fg-secondary)]"
            >
              Lineup name <span className="text-[var(--fg-muted)]">(optional)</span>
            </label>
            <input
              id="mobile-profile-label"
              type="text"
              maxLength={32}
              value={label}
              onChange={(e) => onLabelChange(e.target.value)}
              placeholder="Phone, Living Room TV, Anime..."
              className="mt-1.5 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--fg)] placeholder:text-[var(--fg-faint)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-[12.5px] text-[var(--fg-secondary)]">
              How new releases behave
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1">
              <button
                type="button"
                onClick={() => onModeChange('include')}
                aria-pressed={mode === 'include'}
                className={`h-9 rounded-md text-[13px] font-medium transition-colors ${
                  mode === 'include'
                    ? 'bg-[var(--bg-elevated)] text-[var(--fg)] shadow-xs'
                    : 'text-[var(--fg-muted)]'
                }`}
              >
                Only my picks
              </button>
              <button
                type="button"
                onClick={() => onModeChange('exclude')}
                aria-pressed={mode === 'exclude'}
                className={`h-9 rounded-md text-[13px] font-medium transition-colors ${
                  mode === 'exclude'
                    ? 'bg-[var(--bg-elevated)] text-[var(--fg)] shadow-xs'
                    : 'text-[var(--fg-muted)]'
                }`}
              >
                All except hidden
              </button>
            </div>
            <p className="mt-1.5 text-[12px] text-[var(--fg-muted)]">
              {mode === 'include'
                ? 'Only the sources you turn on appear, in your exact order.'
                : 'New Eclipsia plugins join automatically unless you turn them off.'}
            </p>
          </div>
        </div>

        <div className="space-y-3.5 py-4 first:pt-0">
          <p className="text-[12.5px] font-medium text-[var(--fg-secondary)]">Smart filters</p>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13.5px] text-[var(--fg)]">Hide BDIX</p>
              <p className="text-[12px] text-[var(--fg-muted)]">Bangladesh ISP-only servers</p>
            </div>
            <Switch.Root
              checked={autoHideBdix}
              onCheckedChange={onAutoHideBdixChange}
              aria-label="Hide BDIX sources"
              className="relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 data-[state=checked]:bg-[var(--accent)] data-[state=unchecked]:bg-[var(--switch-off)]"
            >
              <Switch.Thumb className="pointer-events-none block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-[var(--switch-thumb)] shadow-xs transition-transform duration-150 data-[state=checked]:translate-x-[20px]" />
            </Switch.Root>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13.5px] text-[var(--fg)]">Hide Non-iOS</p>
              <p className="text-[12px] text-[var(--fg-muted)]">
                Skip sources unavailable on iPhone &amp; iPad
              </p>
            </div>
            <Switch.Root
              checked={autoHideIos}
              onCheckedChange={onAutoHideIosChange}
              aria-label="Hide non-iOS sources"
              className="relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 data-[state=checked]:bg-[var(--accent)] data-[state=unchecked]:bg-[var(--switch-off)]"
            >
              <Switch.Thumb className="pointer-events-none block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-[var(--switch-thumb)] shadow-xs transition-transform duration-150 data-[state=checked]:translate-x-[20px]" />
            </Switch.Root>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13.5px] text-[var(--fg)]">Hide Needs Setup</p>
              <p className="text-[12px] text-[var(--fg-muted)]">
                Skip sources that need extra keys or logins
              </p>
            </div>
            <Switch.Root
              checked={autoHideSetup}
              onCheckedChange={onAutoHideSetupChange}
              aria-label="Hide sources that need setup"
              className="relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 data-[state=checked]:bg-[var(--accent)] data-[state=unchecked]:bg-[var(--switch-off)]"
            >
              <Switch.Thumb className="pointer-events-none block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-[var(--switch-thumb)] shadow-xs transition-transform duration-150 data-[state=checked]:translate-x-[20px]" />
            </Switch.Root>
          </div>
        </div>

        <div className="py-4">
          <p className="text-[12.5px] font-medium text-[var(--fg-secondary)]">Content type</p>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {(
              [
                { value: '', label: 'All' },
                { value: 'movie', label: 'Movies' },
                { value: 'tv', label: 'TV Shows' },
              ] as const
            ).map((opt) => {
              const active = selectedType === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onTypeChange(opt.value)}
                  aria-pressed={active}
                  className={`min-h-[40px] rounded-lg border text-[13px] font-medium transition-colors active:scale-[0.98] ${
                    active
                      ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--fg)]'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="py-4">
          <p className="text-[12.5px] font-medium text-[var(--fg-secondary)]">Stream format</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onFormatChange('')}
              aria-pressed={selectedFormat === ''}
              className={`min-h-[38px] rounded-lg border px-3 text-[13px] font-medium transition-colors active:scale-[0.98] ${
                selectedFormat === ''
                  ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--fg)]'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-secondary)] hover:text-[var(--fg)]'
              }`}
            >
              Any
            </button>
            {availableFormats.map((fmt) => {
              const active = selectedFormat === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => onFormatChange(active ? '' : fmt)}
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-lg border px-3 font-mono text-[12.5px] uppercase transition-colors active:scale-[0.98] ${
                    active
                      ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--fg)]'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                  }`}
                >
                  {fmt}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4">
          <p className="text-[12.5px] font-medium text-[var(--fg-secondary)]">Language</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onLangChange('')}
              aria-pressed={selectedLang === ''}
              className={`min-h-[38px] rounded-lg border px-3 text-[13px] font-medium transition-colors active:scale-[0.98] ${
                selectedLang === ''
                  ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--fg)]'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-secondary)] hover:text-[var(--fg)]'
              }`}
            >
              Any
            </button>
            {availableLanguages.map((lang) => {
              const active = selectedLang === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onLangChange(active ? '' : lang)}
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-lg border px-3 text-[13px] transition-colors active:scale-[0.98] ${
                    active
                      ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--fg)]'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                  }`}
                >
                  {getLanguageLabel(lang)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ResponsiveSheet>
  );
}
