import { Check, CloudUpload, ExternalLink, Lock, LogOut } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { NUVIO_WEB_SYNC_URL } from '../api';
import {
  ensureFreshNuvioToken,
  fetchNuvioProfiles,
  loadNuvioSession,
  type NuvioProfile,
  type NuvioSession,
  pushPluginToNuvioProfile,
  signInNuvio,
  signOutNuvio,
  signUpNuvio,
} from '../lib/nuvioAccount';

export interface NuvioPushOption {
  id: string;
  label: string;
  pluginName: string;
  url: string;
}

interface NuvioPushPanelProps {
  options: readonly NuvioPushOption[];
  defaultOptionId?: string;
  compact?: boolean;
  onPushed?: () => void;
}

export function NuvioPushPanel({
  options,
  defaultOptionId,
  compact = false,
  onPushed,
}: NuvioPushPanelProps) {
  const [session, setSession] = useState<NuvioSession | null>(() => loadNuvioSession());
  const [profiles, setProfiles] = useState<NuvioProfile[]>([]);
  const [selectedProfileIndex, setSelectedProfileIndex] = useState<number>(1);
  const [selectedOptionId, setSelectedOptionId] = useState<string>(
    defaultOptionId ?? options[0]?.id ?? '',
  );
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; message: string } | null>(null);
  const authLockRef = useRef(false);
  const pushLockRef = useRef(false);

  const activeOption = options.find((o) => o.id === selectedOptionId) ?? options[0] ?? null;

  useEffect(() => {
    if (defaultOptionId && options.some((o) => o.id === defaultOptionId)) {
      setSelectedOptionId(defaultOptionId);
    }
  }, [defaultOptionId, options]);

  useEffect(() => {
    let cancelled = false;
    async function hydrateProfiles() {
      if (!session) {
        setProfiles([]);
        return;
      }
      const token = await ensureFreshNuvioToken();
      if (!token) {
        if (!cancelled) setSession(null);
        return;
      }
      try {
        const list = await fetchNuvioProfiles(token);
        if (!cancelled) {
          setProfiles(list);
          setSelectedProfileIndex(list[0]?.profile_index ?? 1);
        }
      } catch {
        if (!cancelled) {
          setProfiles([{ profile_index: 1, name: 'Default Profile' }]);
          setSelectedProfileIndex(1);
        }
      }
    }
    void hydrateProfiles();
    return () => {
      cancelled = true;
    };
  }, [session]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy || authLockRef.current) return;
    if (!email.trim() || password.length < 6) {
      setStatus({
        tone: 'error',
        message: 'Enter your email and a password of at least 6 characters.',
      });
      return;
    }
    authLockRef.current = true;
    setBusy(true);
    setStatus(null);
    try {
      if (authMode === 'signup') {
        const result = await signUpNuvio(email, password);
        if (result.session) {
          setSession(result.session);
          setPassword('');
        } else {
          setStatus({
            tone: 'ok',
            message: 'Account created. Confirm your email from Nuvio, then sign in below.',
          });
          setAuthMode('signin');
        }
      } else {
        const nextSession = await signInNuvio(email, password);
        setSession(nextSession);
        setPassword('');
      }
    } catch (err) {
      setStatus({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to reach Nuvio right now.',
      });
    } finally {
      setBusy(false);
      authLockRef.current = false;
    }
  }

  async function handlePush() {
    if (!activeOption || pushing || pushLockRef.current) return;
    pushLockRef.current = true;
    setPushing(true);
    setStatus(null);
    try {
      const token = await ensureFreshNuvioToken();
      if (!token) {
        setSession(null);
        setStatus({ tone: 'error', message: 'Your session expired. Sign in again to push.' });
        return;
      }
      const result = await pushPluginToNuvioProfile({
        token,
        profileIndex: selectedProfileIndex,
        manifestUrl: activeOption.url,
        pluginName: activeOption.pluginName,
      });
      setStatus({
        tone: 'ok',
        message:
          result.status === 'already-present'
            ? `${activeOption.pluginName} is already synced to this Nuvio profile.`
            : `Sent! ${activeOption.pluginName} is now in your Nuvio account. Open Nuvio to sync.`,
      });
      onPushed?.();
    } catch (err) {
      setStatus({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not push to Nuvio right now.',
      });
    } finally {
      setPushing(false);
      pushLockRef.current = false;
    }
  }

  async function handleSignOut() {
    await signOutNuvio();
    setSession(null);
    setProfiles([]);
    setStatus(null);
  }

  return (
    <div className="space-y-3.5">
      {options.length > 1 ? (
        <div>
          <label
            htmlFor="nuvio-push-lineup"
            className="block text-[12px] font-medium text-[var(--fg-secondary)]"
          >
            Lineup to send
          </label>
          <select
            id="nuvio-push-lineup"
            value={activeOption?.id ?? ''}
            onChange={(e) => setSelectedOptionId(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-base text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none sm:text-[13.5px]"
          >
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {session ? (
        <div className="space-y-3 md:rounded-xl md:border md:border-[var(--border)] md:bg-[var(--bg)] md:p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11.5px] text-[var(--fg-muted)]">Signed in to Nuvio</p>
              <p className="truncate text-[13.5px] font-medium text-[var(--fg)]">
                {session.user?.email ?? 'Nuvio account'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 text-[12px] font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              <LogOut strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>

          {profiles.length > 0 ? (
            <div>
              <label
                htmlFor="nuvio-account-profile"
                className="block text-[12px] font-medium text-[var(--fg-secondary)]"
              >
                Nuvio profile
              </label>
              <select
                id="nuvio-account-profile"
                value={selectedProfileIndex}
                onChange={(e) => setSelectedProfileIndex(Number(e.target.value) || 1)}
                className="mt-1 h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-base text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none sm:text-[13.5px]"
              >
                {profiles.map((p) => (
                  <option key={p.profile_index} value={p.profile_index}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <button
            type="button"
            disabled={pushing || !activeOption}
            onClick={() => void handlePush()}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-4 text-[13.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
          >
            {status?.tone === 'ok' ? (
              <Check strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
            ) : (
              <CloudUpload strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{pushing ? 'Sending to Nuvio...' : 'Push Eclipsia to Nuvio'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3 md:rounded-xl md:border md:border-[var(--border)] md:bg-[var(--bg)] md:p-3.5">
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-1">
            {(
              [
                { id: 'signin', label: 'Sign In' },
                { id: 'signup', label: 'Create Account' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setAuthMode(tab.id);
                  setStatus(null);
                }}
                aria-pressed={authMode === tab.id}
                className={`min-h-[34px] rounded-md text-[12.5px] font-medium transition-colors ${
                  authMode === tab.id
                    ? 'bg-[var(--bg-subtle)] text-[var(--fg)]'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-2.5" noValidate>
            <div className={compact ? 'grid grid-cols-1 gap-2 sm:grid-cols-2' : 'space-y-2.5'}>
              <div>
                <label
                  htmlFor="nuvio-auth-email"
                  className="block text-[12px] font-medium text-[var(--fg-secondary)]"
                >
                  Nuvio email
                </label>
                <input
                  id="nuvio-auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-base text-[var(--fg)] placeholder:text-[var(--fg-faint)] focus:border-[var(--border-strong)] focus:outline-none sm:text-[13.5px]"
                />
              </div>
              <div>
                <label
                  htmlFor="nuvio-auth-password"
                  className="block text-[12px] font-medium text-[var(--fg-secondary)]"
                >
                  Password
                </label>
                <input
                  id="nuvio-auth-password"
                  type="password"
                  autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-base text-[var(--fg)] placeholder:text-[var(--fg-faint)] focus:border-[var(--border-strong)] focus:outline-none sm:text-[13.5px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg)] px-4 text-[13.5px] font-medium text-[var(--cta-fg)] transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
            >
              <CloudUpload strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              <span>
                {busy
                  ? authMode === 'signup'
                    ? 'Creating Nuvio account...'
                    : 'Signing in...'
                  : authMode === 'signup'
                    ? 'Create Account & Continue'
                    : 'Sign In to Push Directly'}
              </span>
            </button>
          </form>
        </div>
      )}

      {status ? (
        <p
          role="status"
          className={`rounded-lg border px-3 py-2 text-[12.5px] leading-relaxed ${
            status.tone === 'error'
              ? 'border-[var(--advisory-border)] bg-[var(--advisory-bg)] text-[var(--advisory)]'
              : 'border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]'
          }`}
        >
          {status.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--fg-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Lock strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Connects directly to Nuvio — Eclipsia never sees or stores your password.</span>
        </span>
        <a
          href={NUVIO_WEB_SYNC_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)]"
        >
          <span>Open nuvio.tv instead</span>
          <ExternalLink strokeWidth={1.75} className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
