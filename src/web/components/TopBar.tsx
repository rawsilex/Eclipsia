import { Link } from '@tanstack/react-router';
import { Heart, Moon, Sun } from 'lucide-react';
import { SUPPORT_URL } from '../api';
import { useTheme } from '../hooks/useTheme';
import { BrandMark } from './BrandMark';

export type TopBarPage = 'builder' | 'setup' | 'about' | 'dmca' | 'none';

interface TopBarProps {
  activePage: TopBarPage;
  upstreamVersion: string | null;
  upstreamFetchedAt?: number | null;
  isStale: boolean;
  savedCount: number;
  onHome: () => void;
  onOpenSaved: () => void;
}

function formatSyncFreshness(fetchedAt: number | null | undefined, isStale: boolean): string {
  if (isStale) return 'Showing recent cached catalog';
  if (!fetchedAt) return 'Catalog up to date';
  const mins = Math.max(0, Math.floor((Date.now() - fetchedAt) / 60_000));
  if (mins < 1) return 'Catalog checked just now';
  if (mins < 60) return `Catalog checked ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `Catalog checked ${hrs}h ago`;
}

export function TopBar({
  activePage,
  upstreamVersion,
  upstreamFetchedAt,
  isStale,
  savedCount,
  onHome,
  onOpenSaved,
}: TopBarProps) {
  const { theme, toggleTheme } = useTheme();
  const freshnessTooltip = upstreamVersion
    ? `Eclipsia v${upstreamVersion} · ${formatSyncFreshness(upstreamFetchedAt, isStale)}`
    : undefined;

  return (
    <header className="sticky top-0 z-30 h-12 select-none border-b border-[var(--border)] bg-[var(--bg-backdrop)] backdrop-blur-md pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-12 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onHome}
            className="flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap text-[15px] font-semibold tracking-[-0.02em] text-[var(--fg)] transition-opacity duration-150 hover:opacity-80 active:scale-[0.98]"
          >
            <BrandMark size={17} />
            <span>Eclipsia</span>
          </button>
          {upstreamVersion ? (
            <span
              title={freshnessTooltip}
              className="hidden font-mono text-[11.5px] tabular-nums text-[var(--fg-muted)] sm:inline"
            >
              v{upstreamVersion}
            </span>
          ) : null}
        </div>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          <button
            type="button"
            onClick={onHome}
            aria-current={activePage === 'builder' ? 'page' : undefined}
            className={`flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 ${
              activePage === 'builder'
                ? 'bg-[var(--bg-subtle)] text-[var(--fg)]'
                : 'text-[var(--fg-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]'
            }`}
          >
            Builder
          </button>
          <Link
            to="/setup"
            aria-current={activePage === 'setup' ? 'page' : undefined}
            className={`flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 ${
              activePage === 'setup'
                ? 'bg-[var(--bg-subtle)] text-[var(--fg)]'
                : 'text-[var(--fg-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]'
            }`}
          >
            Setup
          </Link>
          <Link
            to="/about"
            aria-current={activePage === 'about' ? 'page' : undefined}
            className={`flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 ${
              activePage === 'about'
                ? 'bg-[var(--bg-subtle)] text-[var(--fg)]'
                : 'text-[var(--fg-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]'
            }`}
          >
            About
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-0.5 md:gap-1">
          <Link
            to="/setup"
            aria-current={activePage === 'setup' ? 'page' : undefined}
            className={`flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-lg px-2 text-[13px] font-medium transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] active:scale-[0.98] md:hidden ${
              activePage === 'setup' ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
            }`}
          >
            Setup
          </Link>

          <button
            type="button"
            onClick={onOpenSaved}
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] active:scale-[0.98] md:min-h-[34px] md:px-2.5"
          >
            <span>Saved</span>
            {savedCount > 0 ? (
              <span className="font-mono text-[11.5px] tabular-nums text-[var(--fg-muted)]">
                {savedCount}
              </span>
            ) : null}
          </button>

          <Link
            to="/about"
            aria-current={activePage === 'about' ? 'page' : undefined}
            className={`flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-lg px-2 text-[13px] font-medium transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] active:scale-[0.98] md:hidden ${
              activePage === 'about' ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
            }`}
          >
            About
          </Link>

          <a
            href={SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group hidden min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] md:inline-flex"
          >
            <Heart
              strokeWidth={1.75}
              className="h-3.5 w-3.5 text-[var(--fg-muted)] transition-all duration-150 group-hover:scale-110 group-hover:text-rose-500"
              aria-hidden="true"
            />
            <span>Support</span>
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="-mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--fg-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] active:scale-[0.96] md:mr-0 md:h-9 md:w-9"
          >
            {theme === 'dark' ? (
              <Sun strokeWidth={1.75} className="h-[17px] w-[17px]" aria-hidden="true" />
            ) : (
              <Moon strokeWidth={1.75} className="h-[17px] w-[17px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
