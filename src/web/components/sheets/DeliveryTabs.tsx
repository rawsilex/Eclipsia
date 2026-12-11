import * as Tabs from '@radix-ui/react-tabs';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Check, Copy, Download, KeyRound, QrCode, Share2 } from 'lucide-react';
import type { UpstreamManifest } from '../../../shared/schema';
import { NuvioPushPanel } from '../NuvioPushPanel';
import { downloadQrPngCard, QrCodeSvg } from '../QrCodeSvg';

export type DeliveryCopyField = 'url' | 'edit' | 'json' | 'share-url' | 'share-edit';

interface DeliveryTabsProps {
  configId: string;
  manifestUrl: string;
  shortDisplayUrl: string;
  secretEditUrl: string | null;
  compiledManifest: UpstreamManifest;
  copiedField: DeliveryCopyField | null;
  onCopy: (field: 'url' | 'edit' | 'json', text: string) => void;
  onShare: (field: 'share-url' | 'share-edit', title: string, url: string) => void;
  onCloseSheet: () => void;
}

export function DeliveryTabs({
  configId,
  manifestUrl,
  shortDisplayUrl,
  secretEditUrl,
  compiledManifest,
  copiedField,
  onCopy,
  onShare,
  onCloseSheet,
}: DeliveryTabsProps) {
  const serializedJson = JSON.stringify(compiledManifest, null, 2);
  const byteSizeKb = (
    new TextEncoder().encode(JSON.stringify(compiledManifest)).length / 1024
  ).toFixed(1);

  function handleDownloadQrPng() {
    downloadQrPngCard({
      value: manifestUrl,
      title: compiledManifest.name,
      shortUrl: shortDisplayUrl,
      filename: `eclipsia-${configId}-qr.png`,
    });
  }

  return (
    <Tabs.Root defaultValue="push" className="pt-1">
      <Tabs.List className="grid grid-cols-4 gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1">
        {(
          [
            { value: 'push', label: 'Push' },
            { value: 'qr', label: 'TV QR' },
            { value: 'edit', label: 'Edit Link' },
            { value: 'json', label: 'JSON' },
          ] as const
        ).map((tab) => (
          <Tabs.Trigger
            key={tab.value}
            value={tab.value}
            className="flex min-h-[36px] items-center justify-center whitespace-nowrap rounded-md px-2 text-[12.5px] font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] data-[state=active]:bg-[var(--bg-elevated)] data-[state=active]:text-[var(--fg)] data-[state=active]:shadow-xs"
          >
            {tab.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      <Tabs.Content value="push" className="space-y-3 pt-3.5 focus:outline-none">
        <NuvioPushPanel
          compact
          options={[
            {
              id: configId,
              label: compiledManifest.name,
              pluginName: compiledManifest.name,
              url: manifestUrl,
            },
          ]}
        />
        <Link
          to="/setup"
          onClick={onCloseSheet}
          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
        >
          <span>New to Nuvio? Open the 7-device Setup Guide</span>
          <ArrowRight strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </Tabs.Content>

      <Tabs.Content value="qr" className="pt-3.5 focus:outline-none">
        <div className="flex flex-col items-center text-center">
          <QrCodeSvg value={manifestUrl} size={176} label={`Eclipsia QR code for ${manifestUrl}`} />
          <p className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-[var(--fg)]">
            <QrCode
              strokeWidth={1.75}
              className="h-3.5 w-3.5 text-[var(--fg-secondary)]"
              aria-hidden="true"
            />
            <span>Scan for Android TV / Fire TV</span>
          </p>
          <p className="mt-1 max-w-xs text-[12px] text-[var(--fg-muted)]">
            High-resilience Eclipsia QR — scan with your phone or TV remote app, or download a crisp
            PNG card.
          </p>
          <button
            type="button"
            onClick={handleDownloadQrPng}
            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 text-[12.5px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] active:scale-[0.98]"
          >
            <Download strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save Branded QR PNG</span>
          </button>
        </div>
      </Tabs.Content>

      <Tabs.Content value="edit" className="space-y-3 pt-3.5 focus:outline-none">
        {secretEditUrl ? (
          <>
            <div className="flex items-start gap-2.5 text-[13px] text-[var(--fg-secondary)]">
              <KeyRound
                strokeWidth={1.75}
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fg-muted)]"
                aria-hidden="true"
              />
              <p>
                Keep this link private. Open it on another phone or computer to edit this lineup
                later — your secret stays safely inside the browser link.
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5">
              <p className="break-all select-all font-mono text-[12px] text-[var(--fg-secondary)]">
                {secretEditUrl}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onCopy('edit', secretEditUrl)}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-[13.5px] font-medium text-[var(--fg)] transition-all duration-150 hover:bg-[var(--bg-hover)] active:scale-[0.98]"
              >
                {copiedField === 'edit' ? (
                  <>
                    <Check
                      strokeWidth={1.75}
                      className="h-4 w-4 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                    <span>Copied Secret Edit Link</span>
                  </>
                ) : (
                  <>
                    <Copy strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                    <span>Copy Secret Edit Link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  onShare('share-edit', `${compiledManifest.name} Edit Link`, secretEditUrl)
                }
                aria-label="Share secret edit link"
                className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] active:scale-[0.98]"
              >
                {copiedField === 'share-edit' ? (
                  <Check
                    strokeWidth={1.75}
                    className="h-4 w-4 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Share2 strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Share</span>
              </button>
            </div>
          </>
        ) : (
          <p className="text-[13px] text-[var(--fg-muted)]">
            This device does not have the edit key for this link. Tap Save as New Copy to create an
            editable version you control.
          </p>
        )}
      </Tabs.Content>

      <Tabs.Content value="json" className="space-y-2.5 pt-3.5 focus:outline-none">
        <div className="flex items-center justify-between text-[12px] text-[var(--fg-muted)]">
          <span className="font-mono tabular-nums">
            {compiledManifest.scrapers.length} sources · {byteSizeKb} KB
          </span>
          <button
            type="button"
            onClick={() => onCopy('json', serializedJson)}
            className="font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
          >
            {copiedField === 'json' ? 'Copied JSON' : 'Copy JSON'}
          </button>
        </div>
        <pre className="max-h-56 select-text overflow-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-[11.5px] leading-relaxed text-[var(--fg-secondary)]">
          {serializedJson}
        </pre>
      </Tabs.Content>
    </Tabs.Root>
  );
}
