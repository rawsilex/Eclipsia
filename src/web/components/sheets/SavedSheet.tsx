import { Check, Copy, Download, Heart, Plus, Smartphone, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, useRef, useState } from 'react';
import { buildManifestUrl, type SavedProfile, SUPPORT_URL } from '../../api';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { ResponsiveSheet } from '../ResponsiveSheet';

interface SavedSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profiles: readonly SavedProfile[];
  activeConfigId: string | null;
  onSelectProfile: (id: string) => void;
  onCreateNew: () => void;
  onRemoveProfile: (id: string) => void;
  onExportProfiles: () => string;
  onImportProfiles: (
    rawJson: string,
  ) => { ok: true; importedCount: number } | { ok: false; error: string };
}

function formatUpdatedAt(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function SavedSheet({
  open,
  onOpenChange,
  profiles,
  activeConfigId,
  onSelectProfile,
  onCreateNew,
  onRemoveProfile,
  onExportProfiles,
  onImportProfiles,
}: SavedSheetProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [importDraft, setImportDraft] = useState('');
  const [backupStatus, setBackupStatus] = useState<{
    tone: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  async function handleCopy(id: string) {
    try {
      await navigator.clipboard.writeText(buildManifestUrl(id));
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1800);
    } catch {
      return;
    }
  }

  async function handleCopyBackup() {
    try {
      await navigator.clipboard.writeText(onExportProfiles());
      setBackupStatus({ tone: 'ok', message: 'Backup JSON copied to clipboard.' });
    } catch {
      setBackupStatus({ tone: 'error', message: 'Clipboard unavailable — use Download.' });
    }
  }

  function handleDownloadBackup() {
    const json = onExportProfiles();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'eclipsia-lineups-backup.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupStatus({ tone: 'ok', message: 'Downloaded backup JSON.' });
  }

  function handleImportSubmit(raw: string) {
    if (!raw.trim()) {
      setBackupStatus({ tone: 'error', message: 'Paste a backup JSON file first.' });
      return;
    }
    const result = onImportProfiles(raw);
    if (!result.ok) {
      setBackupStatus({ tone: 'error', message: result.error });
      return;
    }
    setImportDraft('');
    setBackupStatus({
      tone: 'ok',
      message: `Imported ${result.importedCount} ${
        result.importedCount === 1 ? 'lineup' : 'lineups'
      } onto this device.`,
    });
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      handleImportSubmit(text);
    } catch {
      setBackupStatus({ tone: 'error', message: 'Could not read selected file.' });
    }
  }

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Saved lineups"
      description="Stored privately in this browser — zero accounts or cookies."
      footer={
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onCreateNew();
              }}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[13.5px] font-medium text-[var(--fg)] transition-all duration-150 hover:bg-[var(--bg-hover)] active:scale-[0.98]"
            >
              <Plus strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              <span>New lineup</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBackupOpen((cur) => !cur);
                setBackupStatus(null);
              }}
              aria-expanded={backupOpen}
              className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] active:scale-[0.98]"
            >
              <Upload strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Backup / Import</span>
            </button>
          </div>

          {!isInstalled && (isInstallable || isIOS) ? (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[12.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)]">
                  <Smartphone strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Install Eclipsia on your home screen</span>
                </span>
                {isInstallable ? (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="font-medium text-[var(--fg)] underline-offset-2 hover:underline"
                  >
                    Install
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowIosGuide((cur) => !cur)}
                    className="font-medium text-[var(--fg)] underline-offset-2 hover:underline"
                  >
                    {showIosGuide ? 'Hide' : 'How'}
                  </button>
                )}
              </div>
              {showIosGuide && isIOS ? (
                <p className="mt-1.5 text-[12px] text-[var(--fg-muted)]">
                  In Safari, tap Share → Add to Home Screen for full-screen native launch.
                </p>
              ) : null}
            </div>
          ) : null}

          <a
            href={SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg text-[12.5px] text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
          >
            <Heart strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Support Eclipsia</span>
          </a>
        </div>
      }
    >
      <div className="space-y-4">
        {profiles.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-[14px] font-medium text-[var(--fg)]">No saved lineups yet</p>
            <p className="mt-1 text-[13px] text-[var(--fg-muted)]">
              Create your Nuvio link in the Builder, or import a JSON backup from another device.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {profiles.map((profile) => {
              const isCurrent = profile.id === activeConfigId;
              const count = profile.snapshot?.activeCount;
              return (
                <div
                  key={profile.id}
                  className="flex min-h-[60px] items-center justify-between gap-2 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      onSelectProfile(profile.id);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="truncate text-[14.5px] font-medium text-[var(--fg)]">
                        {profile.label ?? 'Eclipsia lineup'}
                      </span>
                      {isCurrent ? (
                        <span className="shrink-0 text-[11.5px] font-medium text-[var(--accent)]">
                          Active
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 font-mono text-[12px] tabular-nums text-[var(--fg-muted)]">
                      /m/{profile.id}
                      {typeof count === 'number' ? ` · ${count} sources` : ''} ·{' '}
                      {formatUpdatedAt(profile.updatedAt)}
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => void handleCopy(profile.id)}
                      aria-label={`Copy Nuvio link for ${profile.label ?? profile.id}`}
                      className="flex h-11 w-11 items-center justify-center rounded-md text-[var(--fg-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] active:scale-[0.95]"
                    >
                      {copiedId === profile.id ? (
                        <Check
                          strokeWidth={1.75}
                          className="h-4 w-4 text-[var(--accent)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveProfile(profile.id)}
                      aria-label={`Remove ${profile.label ?? profile.id} from this device`}
                      className="flex h-11 w-11 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] active:scale-[0.95]"
                    >
                      <Trash2 strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {backupOpen ? (
          <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12.5px] font-medium text-[var(--fg)]">
                Move saved lineups to another device
              </p>
              {profiles.length > 0 ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyBackup()}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-[11.5px] font-medium text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                  >
                    <Copy strokeWidth={1.75} className="h-3 w-3" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-[11.5px] font-medium text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                  >
                    <Download strokeWidth={1.75} className="h-3 w-3" aria-hidden="true" />
                    <span>Download</span>
                  </button>
                </div>
              ) : null}
            </div>

            <textarea
              rows={3}
              value={importDraft}
              onChange={(e) => setImportDraft(e.target.value)}
              placeholder='Paste exported JSON backup ({"format":"eclipsia-profiles-v1",...})'
              aria-label="Import lineups JSON"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 font-mono text-[12px] text-[var(--fg)] placeholder:text-[var(--fg-faint)] focus:border-[var(--border-strong)] focus:outline-none"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleImportSubmit(importDraft)}
                className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-[var(--cta-bg)] px-3 text-[12.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
              >
                Import JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-[12.5px] font-medium text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
              >
                <Upload strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Load file</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleFileUpload(e)}
                className="sr-only"
              />
            </div>

            {backupStatus ? (
              <p
                role="status"
                className={`text-[12px] ${
                  backupStatus.tone === 'error' ? 'text-[var(--advisory)]' : 'text-[var(--accent)]'
                }`}
              >
                {backupStatus.message}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </ResponsiveSheet>
  );
}
