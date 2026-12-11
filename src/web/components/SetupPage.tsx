import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  CloudUpload,
  Monitor,
  Smartphone,
  Terminal,
  Tv,
} from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import {
  buildManifestUrl,
  fetchUpstream,
  NUVIO_HOME_URL,
  OFFICIAL_FULL_MANIFEST_URL,
} from '../api';
import { SETUP_DEVICES, type SetupDeviceGuide, type SetupDeviceId } from '../data/setupDevices';
import { useSavedProfiles } from '../hooks/useSavedProfiles';
import { type NuvioPushOption, NuvioPushPanel } from './NuvioPushPanel';
import { SiteFooter } from './SiteFooter';
import { SetupStepView } from './setup/SetupStepView';
import { TopBar } from './TopBar';

const LazySavedSheet = lazy(() =>
  import('./sheets/SavedSheet').then((m) => ({ default: m.SavedSheet })),
);

function DeviceIcon({ id }: { id: SetupDeviceId }) {
  switch (id) {
    case 'android-mobile':
    case 'ios':
      return <Smartphone strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />;
    case 'android-tv':
    case 'webos':
    case 'tizen':
      return <Tv strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />;
    case 'linux':
      return <Terminal strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />;
    default:
      return <Monitor strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />;
  }
}

export function SetupPage() {
  const navigate = useNavigate();
  const [savedOpen, setSavedOpen] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState<SetupDeviceId | null>(null);
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [quickPushOpen, setQuickPushOpen] = useState(false);

  const { savedProfiles, removeProfile, exportProfilesJson, importProfilesJson } =
    useSavedProfiles();

  const upstreamQuery = useQuery({
    queryKey: ['upstream'],
    queryFn: fetchUpstream,
    staleTime: 60_000,
  });
  const upstream = upstreamQuery.data ?? null;

  const pushOptions: NuvioPushOption[] = [
    ...savedProfiles.map((profile) => ({
      id: `saved:${profile.id}`,
      label: `${profile.label ?? 'My Eclipsia lineup'} (Custom · /m/${profile.id})`,
      pluginName: profile.label ? `Eclipsia · ${profile.label}` : 'Eclipsia',
      url: buildManifestUrl(profile.id),
    })),
    {
      id: 'official-full',
      label: 'Full Eclipsia Plugin Pack (All 51+ sources)',
      pluginName: 'Eclipsia',
      url: OFFICIAL_FULL_MANIFEST_URL,
    },
  ];

  const activeDevice: SetupDeviceGuide | null = selectedDeviceId
    ? (SETUP_DEVICES.find((d) => d.id === selectedDeviceId) ?? null)
    : null;
  const activeMethod = activeDevice
    ? (activeDevice.methods.find((m) => m.id === selectedMethodId) ??
      (activeDevice.methods.length === 1 ? activeDevice.methods[0] : null))
    : null;

  function goBuilder() {
    void navigate({ to: '/', search: {} });
  }

  function pickDevice(device: SetupDeviceGuide) {
    setQuickPushOpen(false);
    setSelectedDeviceId(device.id);
    setSelectedMethodId(device.methods.length === 1 ? (device.methods[0]?.id ?? null) : null);
    setStepIndex(0);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function handleBackToPicker() {
    if (activeDevice && activeDevice.methods.length > 1 && selectedMethodId) {
      setSelectedMethodId(null);
      setStepIndex(0);
      return;
    }
    setSelectedDeviceId(null);
    setSelectedMethodId(null);
    setStepIndex(0);
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] text-[var(--fg)]">
      <TopBar
        activePage="setup"
        upstreamVersion={upstream?.manifest.version ?? null}
        upstreamFetchedAt={upstream?.fetchedAt ?? null}
        isStale={upstream?.isStale ?? false}
        savedCount={savedProfiles.length}
        onHome={goBuilder}
        onOpenSaved={() => setSavedOpen(true)}
      />

      <main className="mx-auto w-full max-w-[880px] flex-1 px-4 pt-5 pb-16 sm:px-6 sm:pt-9">
        {!activeDevice ? (
          <header className="pb-6 md:border-b md:border-[var(--border)]">
            <div className="flex items-center justify-between gap-2">
              <Link
                to="/"
                search={{}}
                className="inline-flex min-h-[34px] items-center gap-1.5 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
              >
                <ArrowLeft strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Builder</span>
              </Link>
              <a
                href={NUVIO_HOME_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[11.5px] text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
              >
                nuvio.tv
              </a>
            </div>

            <h1 className="mt-3 text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--fg)] sm:text-[34px]">
              Set up Nuvio &amp; Eclipsia in minutes.
            </h1>
            <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-[var(--fg-secondary)] sm:text-[15.5px]">
              Pick your device below for exact download links, the quick TMDB key step, and one-tap
              sync straight into your Nuvio account.
            </p>
          </header>
        ) : null}

        <div className={activeDevice ? '' : 'md:pt-7'}>
          {!activeDevice ? (
            <div className="space-y-6">
              <div className="-mx-4 border-y border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-4 sm:-mx-6 sm:px-6 md:mx-0 md:rounded-2xl md:border md:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--fg)]">
                      Already have Nuvio installed?
                    </p>
                    <p className="mt-0.5 text-[13px] text-[var(--fg-secondary)]">
                      Jump straight to pushing Eclipsia into your Nuvio account — no URL typing.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickPushOpen((cur) => !cur)}
                    aria-expanded={quickPushOpen}
                    className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-4 text-[13px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
                  >
                    <CloudUpload strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                    <span>{quickPushOpen ? 'Hide Direct Push' : 'Jump to Adding Plugins'}</span>
                  </button>
                </div>

                {quickPushOpen ? (
                  <div className="mt-4 border-t border-[var(--border)] pt-4">
                    <NuvioPushPanel options={pushOptions} compact />
                  </div>
                ) : null}
              </div>

              <div>
                <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                  Step 1 · Choose your device
                </p>
                <div className="-mx-4 mt-2.5 divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--bg-elevated)] sm:mx-0 sm:mt-3 sm:grid sm:grid-cols-2 sm:gap-2.5 sm:divide-y-0 sm:border-0 sm:bg-transparent lg:grid-cols-3">
                  {SETUP_DEVICES.map((device) => (
                    <button
                      key={device.id}
                      type="button"
                      onClick={() => pickDevice(device)}
                      className="group flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-[var(--bg-hover)] active:bg-[var(--bg-subtle)] sm:min-h-[78px] sm:rounded-xl sm:border sm:border-[var(--border)] sm:bg-[var(--bg-elevated)] sm:py-3.5 sm:hover:border-[var(--border-strong)] sm:active:scale-[0.99]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-secondary)] transition-colors group-hover:text-[var(--fg)]">
                          <DeviceIcon id={device.id} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14.5px] font-semibold tracking-[-0.01em] text-[var(--fg)]">
                            {device.label}
                          </p>
                          <p className="truncate text-[12.5px] text-[var(--fg-muted)]">
                            {device.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        strokeWidth={1.75}
                        className="h-4 w-4 shrink-0 text-[var(--fg-faint)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--fg-secondary)]"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : !activeMethod ? (
            <div className="space-y-5">
              <button
                type="button"
                onClick={handleBackToPicker}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
              >
                <ArrowLeft strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Choose a different device</span>
              </button>

              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[var(--fg)] sm:text-[26px]">
                  Install Nuvio on {activeDevice.label}
                </h1>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--fg-secondary)]">
                  {activeDevice.intro}
                </p>
              </div>

              <div className="-mx-4 divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--bg-elevated)] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-3 sm:divide-y-0 sm:border-0 sm:bg-transparent">
                {activeDevice.methods.map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => {
                      setSelectedMethodId(method.id);
                      setStepIndex(0);
                      window.scrollTo({ top: 0, behavior: 'instant' });
                    }}
                    className="group flex w-full flex-col justify-between px-4 py-4 text-left transition-colors duration-150 hover:bg-[var(--bg-hover)] sm:rounded-xl sm:border sm:border-[var(--border)] sm:bg-[var(--bg-elevated)] sm:p-4 sm:hover:border-[var(--border-strong)] sm:active:scale-[0.99]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-semibold text-[var(--fg)]">
                          {method.label}
                        </span>
                        {method.tag ? (
                          <span className="font-mono text-[11px] font-medium text-[var(--accent)]">
                            {method.tag}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--fg-secondary)]">
                        {method.description}
                      </p>
                    </div>
                    <span className="mt-3.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--fg)]">
                      <span>Continue</span>
                      <ArrowRight
                        strokeWidth={1.75}
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <SetupStepView
              device={activeDevice}
              method={activeMethod}
              stepIndex={stepIndex}
              pushOptions={pushOptions}
              onBackToPicker={handleBackToPicker}
              onPrev={() => {
                setStepIndex((i) => Math.max(0, i - 1));
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
              onNext={() => {
                setStepIndex((i) => Math.min(activeMethod.steps.length - 1, i + 1));
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
            />
          )}
        </div>
      </main>

      <SiteFooter />

      {savedOpen ? (
        <Suspense fallback={null}>
          <LazySavedSheet
            open={savedOpen}
            onOpenChange={setSavedOpen}
            profiles={savedProfiles}
            activeConfigId={null}
            onSelectProfile={(id) => void navigate({ to: '/edit/$id', params: { id }, search: {} })}
            onCreateNew={goBuilder}
            onRemoveProfile={removeProfile}
            onExportProfiles={exportProfilesJson}
            onImportProfiles={importProfilesJson}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
