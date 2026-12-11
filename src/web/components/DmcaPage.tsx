import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  FileCode2,
  Scale,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { fetchUpstream, UPSTREAM_REPO_URL } from '../api';
import { useSavedProfiles } from '../hooks/useSavedProfiles';
import { SiteFooter } from './SiteFooter';
import { TopBar } from './TopBar';

const LazySavedSheet = lazy(() =>
  import('./sheets/SavedSheet').then((m) => ({ default: m.SavedSheet })),
);

export function DmcaPage() {
  const navigate = useNavigate();
  const [savedOpen, setSavedOpen] = useState(false);
  const { savedProfiles, removeProfile, exportProfilesJson, importProfilesJson } =
    useSavedProfiles();

  const upstreamQuery = useQuery({
    queryKey: ['upstream'],
    queryFn: fetchUpstream,
    staleTime: 60_000,
  });
  const upstream = upstreamQuery.data ?? null;

  function goBuilder() {
    void navigate({ to: '/', search: {} });
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] text-[var(--fg)]">
      <TopBar
        activePage="dmca"
        upstreamVersion={upstream?.manifest.version ?? null}
        upstreamFetchedAt={upstream?.fetchedAt ?? null}
        isStale={upstream?.isStale ?? false}
        savedCount={savedProfiles.length}
        onHome={goBuilder}
        onOpenSaved={() => setSavedOpen(true)}
      />

      <main className="mx-auto w-full max-w-[820px] flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
        <header className="border-b border-[var(--border)] pb-7">
          <Link
            to="/about"
            className="inline-flex min-h-[34px] items-center gap-1.5 text-[13px] font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg)]"
          >
            <ArrowLeft strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to About</span>
          </Link>

          <p className="mt-4 font-mono text-[11.5px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
            Legal, DMCA &amp; Open-Source License
          </p>
          <h1 className="mt-2 text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--fg)] sm:text-[34px]">
            DMCA Notice &amp; Legal Information
          </h1>
          <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-[var(--fg-secondary)]">
            Eclipsia is free, open-source plugin software. We do not host, store, upload, proxy, or
            stream any video, audio, or copyrighted media files.
          </p>
        </header>

        <div className="divide-y divide-[var(--border)]">
          <section className="py-7">
            <div className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)]">
                <ShieldOff strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-2.5">
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--fg)]">
                  Plain-Language Summary
                </h2>
                <p className="text-[14px] leading-relaxed text-[var(--fg-secondary)]">
                  Eclipsia develops open-source plugin scripts and a configuration service for the
                  Nuvio media player. Nothing hosted on Eclipsia servers contains movies, television
                  shows, anime, or media streams. All playback resolution occurs locally on the
                  user’s device against independent, publicly accessible third-party websites.
                </p>
              </div>
            </div>
          </section>

          <section className="py-7">
            <div className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)]">
                <Scale strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-3">
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--fg)]">
                  DMCA Notice (17 U.S.C. §§ 1201–1205 &amp; 17 U.S.C. § 512)
                </h2>
                <p className="text-[14px] leading-relaxed text-[var(--fg-secondary)]">
                  Eclipsia plugins function solely as standard client-side web parsers — analogous
                  to an automated web browser — that retrieve publicly reachable links from
                  independent third-party hosting providers unaffiliated with Eclipsia or Nuvio.
                </p>
                <div className="border-l-2 border-[var(--border-strong)] pl-4 text-[13.5px] leading-relaxed text-[var(--fg-secondary)] md:rounded-xl md:border md:border-l md:border-[var(--border)] md:bg-[var(--bg-elevated)] md:p-4">
                  <ul className="space-y-2.5">
                    <li>
                      <strong className="font-medium text-[var(--fg)]">No Hosted Content:</strong>{' '}
                      Eclipsia does not host, cache, distribute, re-broadcast, or exercise control
                      over any media content referenced by third-party websites.
                    </li>
                    <li>
                      <strong className="font-medium text-[var(--fg)]">
                        No Circumvention (17 U.S.C. §§ 1201–1205):
                      </strong>{' '}
                      Eclipsia software does not bypass DRM, decrypt protected commercial streams,
                      or break technological access controls.
                    </li>
                    <li>
                      <strong className="font-medium text-[var(--fg)]">
                        Directing Takedown Notices (17 U.S.C. § 512):
                      </strong>{' '}
                      Because Eclipsia maintainers and Nuvio developers cannot remove files hosted
                      on external websites, copyright takedown requests must be directed to the
                      third-party website operators, file hosts, or hosting providers actually
                      serving the disputed material.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section className="py-7">
            <div className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)]">
                <BookOpen strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-2.5">
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--fg)]">
                  Educational &amp; Informational Disclaimer
                </h2>
                <p className="text-[14px] leading-relaxed text-[var(--fg-secondary)]">
                  Eclipsia is published for educational, interoperability, and software research
                  purposes and is provided strictly &ldquo;as is&rdquo; without warranty of any
                  kind, express or implied. Maintainers assume no liability for how independent
                  third-party sites operate or how end users configure client software. Users are
                  solely responsible for ensuring their use of any third-party source complies with
                  applicable local laws and copyright regulations.
                </p>
              </div>
            </div>
          </section>

          <section className="py-7">
            <div className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)]">
                <ShieldCheck strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-2.5">
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--fg)]">
                  Zero-Tracking Privacy
                </h2>
                <p className="text-[14px] leading-relaxed text-[var(--fg-secondary)]">
                  Eclipsia uses zero advertising networks, zero tracking cookies, and zero
                  behavioral analytics. Saving a custom lineup stores only your anonymous lineup ID,
                  plugin rule selection, and a one-way cryptographic hash of your private edit key.
                  Optional Nuvio Account sync communicates directly from your browser to Nuvio’s
                  official servers — Eclipsia servers never receive or store your Nuvio credentials.
                </p>
              </div>
            </div>
          </section>

          <section className="pt-7">
            <div className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)]">
                <FileCode2 strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-3">
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--fg)]">
                  Open-Source License
                </h2>
                <p className="text-[14px] leading-relaxed text-[var(--fg-secondary)]">
                  Eclipsia plugins and source code are released under the{' '}
                  <strong className="font-medium text-[var(--fg)]">
                    GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later)
                  </strong>
                  . You are free to inspect, fork, and audit the full source code on Codeberg.
                </p>
                <a
                  href={UPSTREAM_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[13px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--bg-hover)]"
                >
                  <span>Inspect source code on Codeberg</span>
                  <ExternalLink
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 opacity-75"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </section>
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
