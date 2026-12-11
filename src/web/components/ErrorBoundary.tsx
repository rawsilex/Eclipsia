import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[eclipsia] render error', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4 text-[var(--fg)]">
        <div className="w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center">
          <AlertTriangle className="mx-auto h-6 w-6 text-[var(--advisory)]" aria-hidden="true" />
          <h1 className="mt-3.5 text-[16px] font-semibold tracking-[-0.015em]">
            Something went wrong
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--fg-secondary)]">
            Eclipsia hit an unexpected interface error. Your saved manifest profiles remain safe in
            this browser.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-4 text-[13.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reload Eclipsia</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
