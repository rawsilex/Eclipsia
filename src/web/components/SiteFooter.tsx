import { Link } from '@tanstack/react-router';
import { Heart } from 'lucide-react';
import { SUPPORT_URL, TELEGRAM_URL, UPSTREAM_REPO_URL } from '../api';
import { BrandMark } from './BrandMark';

interface SiteFooterProps {
  compactBottomPadding?: boolean;
}

export function SiteFooter({ compactBottomPadding = false }: SiteFooterProps) {
  return (
    <footer
      className={`border-t border-[var(--border)] bg-[var(--bg)] ${
        compactBottomPadding ? 'pb-24 lg:pb-8' : 'pb-10'
      }`}
    >
      <div className="mx-auto flex max-w-[1200px] flex-col gap-3.5 px-4 pt-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[var(--fg-muted)]">
          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[var(--fg-secondary)]">
            <BrandMark size={14} />
            <span>Eclipsia</span>
          </span>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <span>Open-source Nuvio plugins (AGPL-3.0)</span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-[var(--fg-muted)]"
        >
          <Link to="/" search={{}} className="transition-colors hover:text-[var(--fg)]">
            Builder
          </Link>
          <Link to="/setup" className="transition-colors hover:text-[var(--fg)]">
            Setup
          </Link>
          <Link to="/about" className="transition-colors hover:text-[var(--fg)]">
            About
          </Link>
          <Link to="/dmca" className="transition-colors hover:text-[var(--fg)]">
            DMCA
          </Link>
          <a
            href={UPSTREAM_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[var(--fg)]"
          >
            Source Code
          </a>
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[var(--fg)]"
          >
            Telegram
          </a>
          <a
            href={SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
          >
            <Heart strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Support</span>
          </a>
        </nav>
      </div>
    </footer>
  );
}
