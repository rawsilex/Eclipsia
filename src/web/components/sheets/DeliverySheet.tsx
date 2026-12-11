import { Check, Copy, ExternalLink, Heart, Share2 } from 'lucide-react';
import { useState } from 'react';
import type { UpstreamManifest } from '../../../shared/schema';
import { buildManifestUrl, buildSecretEditUrl, NUVIO_WEB_SYNC_URL, SUPPORT_URL } from '../../api';
import { ResponsiveSheet } from '../ResponsiveSheet';
import { type DeliveryCopyField, DeliveryTabs } from './DeliveryTabs';

interface DeliverySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  configId: string | null;
  editToken: string | null;
  wasUpdated: boolean;
  compiledManifest: UpstreamManifest | null;
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export function DeliverySheet({
  open,
  onOpenChange,
  configId,
  editToken,
  wasUpdated,
  compiledManifest,
}: DeliverySheetProps) {
  const [copiedField, setCopiedField] = useState<DeliveryCopyField | null>(null);
  const [webSyncNotice, setWebSyncNotice] = useState(false);

  if (!configId || !compiledManifest) {
    return null;
  }

  const manifestUrl = buildManifestUrl(configId);
  const shortDisplayUrl = manifestUrl.replace(/^https?:\/\//, '');
  const secretEditUrl = editToken ? buildSecretEditUrl(configId, editToken) : null;

  function flashCopied(field: DeliveryCopyField) {
    setCopiedField(field);
    window.setTimeout(() => {
      setCopiedField((current) => (current === field ? null : current));
    }, 2200);
  }

  async function handleCopy(field: 'url' | 'edit' | 'json', text: string) {
    if (await copyText(text)) {
      flashCopied(field);
    }
  }

  async function handleShare(field: 'share-url' | 'share-edit', title: string, url: string) {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    if (await copyText(url)) {
      flashCopied(field);
    }
  }

  function handleCopyAndWebSync() {
    void copyText(manifestUrl);
    setWebSyncNotice(true);
    window.setTimeout(() => setWebSyncNotice(false), 6000);
  }

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title={wasUpdated ? 'Your Eclipsia lineup is updated' : 'Your Eclipsia link is ready'}
      description={`${compiledManifest.name} · ${compiledManifest.scrapers.length} sources · v${compiledManifest.version}`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        <div className="space-y-2.5">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5">
            <p className="break-all select-all font-mono text-[12.5px] leading-snug text-[var(--fg)]">
              {manifestUrl}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleCopy('url', manifestUrl)}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-4 text-[14px] font-medium text-[var(--cta-fg)] transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
          >
            {copiedField === 'url' ? (
              <>
                <Check strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                <span>Copied Nuvio Link</span>
              </>
            ) : (
              <>
                <Copy strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                <span>Copy Nuvio Link</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
            <a
              href={NUVIO_WEB_SYNC_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCopyAndWebSync}
              className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-[13px] font-medium text-[var(--fg)] transition-all duration-150 hover:bg-[var(--bg-hover)] active:scale-[0.98]"
            >
              <span>Copy &amp; Open nuvio.tv</span>
              <ExternalLink
                strokeWidth={1.75}
                className="h-3.5 w-3.5 opacity-75"
                aria-hidden="true"
              />
            </a>
            <button
              type="button"
              onClick={() => void handleShare('share-url', compiledManifest.name, manifestUrl)}
              className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] active:scale-[0.98]"
            >
              {copiedField === 'share-url' ? (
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
                  <Share2 strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>

          {webSyncNotice ? (
            <p
              role="status"
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[12.5px] leading-relaxed text-[var(--fg-secondary)]"
            >
              Link copied — paste it under{' '}
              <span className="font-medium text-[var(--fg)]">Plugins</span> on{' '}
              <span className="font-medium text-[var(--fg)]">nuvio.tv</span> to sync across every
              screen.
            </p>
          ) : (
            <p className="text-[12.5px] leading-relaxed text-[var(--fg-muted)]">
              {wasUpdated
                ? 'Changes are live now. Inside Nuvio, open Settings → Plugins and tap Refresh.'
                : 'Push directly to your Nuvio account below, or paste this link once in Nuvio — future edits update automatically.'}
            </p>
          )}
        </div>

        <DeliveryTabs
          configId={configId}
          manifestUrl={manifestUrl}
          shortDisplayUrl={shortDisplayUrl}
          secretEditUrl={secretEditUrl}
          compiledManifest={compiledManifest}
          copiedField={copiedField}
          onCopy={(field, text) => void handleCopy(field, text)}
          onShare={(field, title, url) => void handleShare(field, title, url)}
          onCloseSheet={() => onOpenChange(false)}
        />

        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Heart
                strokeWidth={1.75}
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fg-muted)]"
                aria-hidden="true"
              />
              <p className="text-[12.5px] leading-relaxed text-[var(--fg-secondary)]">
                Built independently for the Nuvio community — 100% free, no ads, no tracking.
              </p>
            </div>
            <a
              href={SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[34px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[12.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              Support via CoinSend →
            </a>
          </div>
        </div>
      </div>
    </ResponsiveSheet>
  );
}
