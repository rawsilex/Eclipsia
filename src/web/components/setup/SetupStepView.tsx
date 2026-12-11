import { Link } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Heart,
  HelpCircle,
  KeyRound,
  Send,
} from 'lucide-react';
import { useState } from 'react';
import { SUPPORT_URL, TELEGRAM_URL } from '../../api';
import type { SetupDeviceGuide, SetupMethod, SetupStepItem } from '../../data/setupDevices';
import { type NuvioPushOption, NuvioPushPanel } from '../NuvioPushPanel';

interface SetupStepViewProps {
  device: SetupDeviceGuide;
  method: SetupMethod;
  stepIndex: number;
  pushOptions: readonly NuvioPushOption[];
  onBackToPicker: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function SetupStepView({
  device,
  method,
  stepIndex,
  pushOptions,
  onBackToPicker,
  onPrev,
  onNext,
}: SetupStepViewProps) {
  const [troubleshootOpen, setTroubleshootOpen] = useState(false);
  const [copiedManual, setCopiedManual] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const steps = method.steps;
  const step: SetupStepItem | undefined = steps[stepIndex];
  if (!step) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const activeOption = pushOptions[0] ?? null;

  async function copyManualUrl() {
    if (!activeOption) return;
    try {
      await navigator.clipboard.writeText(activeOption.url);
      setCopiedManual(true);
      window.setTimeout(() => setCopiedManual(false), 2000);
    } catch {
      return;
    }
  }

  async function copySnippet(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      return;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
        <button
          type="button"
          onClick={onBackToPicker}
          className="inline-flex min-h-[36px] min-w-0 items-center gap-1.5 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
        >
          <ArrowLeft strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {device.methods.length > 1 ? 'Change method' : 'All devices'}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1" aria-hidden="true">
            {steps.map((item, idx) => (
              <span
                key={item.id}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  idx === stepIndex
                    ? 'w-5 bg-[var(--fg)]'
                    : idx < stepIndex
                      ? 'w-2 bg-[var(--accent)]'
                      : 'w-2 bg-[var(--border-strong)]'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-[11.5px] tabular-nums text-[var(--fg-muted)]">
            {stepIndex + 1} / {steps.length}
          </span>
        </div>
      </div>

      <article className="md:rounded-2xl md:border md:border-[var(--border)] md:bg-[var(--bg-elevated)] md:p-6">
        <div className="space-y-1">
          <p className="text-[12px] text-[var(--fg-muted)]">
            {device.label} · {method.label}
          </p>
          {step.kind === 'tmdb' ? (
            <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--advisory)]">
              <KeyRound strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Required for accurate titles &amp; reliable streams</span>
            </p>
          ) : null}
        </div>

        <h1 className="mt-2 text-[22px] font-semibold leading-[1.2] tracking-[-0.025em] text-[var(--fg)] sm:text-[24px]">
          {step.title}
        </h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--fg-secondary)]">
          {step.summary}
        </p>

        {step.pathCrumbs && step.pathCrumbs.length > 0 ? (
          <p className="mt-4 border-l-2 border-[var(--border-strong)] pl-3 text-[13px] font-medium leading-relaxed text-[var(--fg)]">
            {step.pathCrumbs.map((crumb, idx) => (
              <span key={crumb}>
                {idx > 0 ? (
                  <span className="mx-1.5 font-normal text-[var(--fg-faint)]" aria-hidden="true">
                    →
                  </span>
                ) : null}
                <span>{crumb}</span>
              </span>
            ))}
          </p>
        ) : null}

        {step.bullets && step.bullets.length > 0 ? (
          <ol className="mt-5 space-y-3 text-[14px] leading-relaxed text-[var(--fg-secondary)]">
            {step.bullets.map((bullet, idx) => (
              <li key={bullet} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] font-mono text-[11px] font-medium text-[var(--fg-secondary)]">
                  {idx + 1}
                </span>
                <span>{bullet}</span>
              </li>
            ))}
          </ol>
        ) : null}

        {step.codeSnippet ? (
          <div className="mt-5 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] md:bg-[var(--bg)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2 text-[11.5px] text-[var(--fg-muted)]">
              <span className="font-mono">Terminal</span>
              <button
                type="button"
                onClick={() => void copySnippet(step.codeSnippet ?? '')}
                className="inline-flex items-center gap-1 font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)]"
              >
                {copiedCode ? (
                  <>
                    <Check strokeWidth={1.75} className="h-3 w-3 text-[var(--accent)]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy strokeWidth={1.75} className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto p-3.5 font-mono text-[12px] leading-relaxed text-[var(--fg)]">
              {step.codeSnippet}
            </pre>
          </div>
        ) : null}

        {step.links && step.links.length > 0 ? (
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            {step.links.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-[13.5px] font-medium transition-all duration-150 active:scale-[0.98] sm:justify-start ${
                  item.primary
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:opacity-90'
                    : 'border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--fg)] hover:bg-[var(--bg-hover)] md:bg-[var(--bg)]'
                }`}
              >
                {item.primary ? (
                  <Download strokeWidth={1.75} className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ExternalLink
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span className="flex flex-col text-left leading-tight">
                  <span>{item.label}</span>
                  {item.sublabel ? (
                    <span className="text-[11px] font-normal opacity-75">{item.sublabel}</span>
                  ) : null}
                </span>
              </a>
            ))}
          </div>
        ) : null}

        {step.kind === 'push' ? (
          <div className="mt-6 space-y-5">
            <NuvioPushPanel options={pushOptions} />

            {activeOption ? (
              <div className="border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-medium text-[var(--fg)]">
                    Prefer pasting manually?
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyManualUrl()}
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[12px] font-medium text-[var(--fg)] hover:bg-[var(--bg-hover)]"
                  >
                    {copiedManual ? (
                      <>
                        <Check strokeWidth={1.75} className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy strokeWidth={1.75} className="h-3.5 w-3.5" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 break-all font-mono text-[11.5px] text-[var(--fg-muted)]">
                  {activeOption.url}
                </p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--fg-muted)]">
                  Paste under{' '}
                  <span className="text-[var(--fg-secondary)]">
                    Nuvio → Settings → Plugins → Add Repository
                  </span>
                  .{' '}
                  <Link
                    to="/"
                    search={{}}
                    className="font-medium text-[var(--fg)] underline-offset-2 hover:underline"
                  >
                    Customize in Builder
                  </Link>
                  .
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        {step.note ? (
          <p className="mt-5 border-t border-[var(--border)] pt-3.5 text-[13px] leading-relaxed text-[var(--fg-muted)]">
            {step.note}
          </p>
        ) : null}
      </article>

      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={isFirst ? onBackToPicker : onPrev}
          className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 text-[13.5px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] active:scale-[0.98]"
        >
          <ArrowLeft strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        {isLast ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[13.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              <Send strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Telegram</span>
            </a>
            <Link
              to="/"
              search={{}}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-4 text-[13.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90"
            >
              <span>Customize Sources</span>
              <ArrowRight strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-5 text-[13.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
          >
            <span>Next step</span>
            <ArrowRight strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {isLast ? (
        <div className="border-t border-[var(--border)] pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Heart
                strokeWidth={1.75}
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fg-muted)]"
                aria-hidden="true"
              />
              <p className="text-[13px] leading-relaxed text-[var(--fg-secondary)]">
                All set! Eclipsia is built independently and stays 100% free with zero ads. If this
                setup saved you time, you can support ongoing plugin maintenance on CoinSend.
              </p>
            </div>
            <a
              href={SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[12.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              Support via CoinSend →
            </a>
          </div>
        </div>
      ) : null}

      {device.troubleshooting.length > 0 ? (
        <div className="-mx-4 border-y border-[var(--border)] bg-[var(--bg-elevated)] sm:-mx-6 md:mx-0 md:overflow-hidden md:rounded-xl md:border">
          <button
            type="button"
            onClick={() => setTroubleshootOpen((cur) => !cur)}
            aria-expanded={troubleshootOpen}
            className="flex min-h-[50px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-hover)] sm:px-6 md:px-4"
          >
            <span className="inline-flex items-center gap-2">
              <HelpCircle
                strokeWidth={1.75}
                className="h-4 w-4 text-[var(--fg-muted)]"
                aria-hidden="true"
              />
              <span>Something not working?</span>
            </span>
            <ChevronDown
              strokeWidth={1.75}
              className={`h-4 w-4 text-[var(--fg-muted)] transition-transform duration-150 ${
                troubleshootOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {troubleshootOpen ? (
            <div className="divide-y divide-[var(--border)] border-t border-[var(--border)] px-4 sm:px-6 md:px-4">
              {device.troubleshooting.map((item) => (
                <div key={item.question} className="py-3.5 text-[13px]">
                  <p className="font-medium text-[var(--fg)]">{item.question}</p>
                  <p className="mt-1 leading-relaxed text-[var(--fg-secondary)]">{item.answer}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
