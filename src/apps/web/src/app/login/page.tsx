'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { Alert } from '@/components/ui';
import { useAuth } from '@/lib/auth-context';

const demoAccounts = [
  { role: 'Admin', email: 'admin@libtrack.test' },
  { role: 'Librarian', email: 'librarian@libtrack.test' },
  { role: 'Patron (overdue)', email: 'patron@libtrack.test' },
  { role: 'Patron (eligible)', email: 'abebe@libtrack.test' },
];

const inputClass =
  'w-full rounded-xl border border-strong-border bg-pure-surface px-3.5 py-2.5 font-body text-body text-library-ink placeholder:text-quiet-ink/60 transition-colors duration-150 focus:border-burnt-sienna focus:outline-none focus:ring-2 focus:ring-burnt-sienna/20';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState('admin@libtrack.test');
  const [password, setPassword] = useState('LibTrack@2026');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [loading, user, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  function selectDemoAccount(nextEmail: string) {
    setEmail(nextEmail);
    setPassword('LibTrack@2026');
  }

  return (
    <main className="flex min-h-dvh w-full flex-col bg-reading-paper font-body text-body text-library-ink antialiased selection:bg-burnt-sienna selection:text-warm-surface lg:flex-row">
      {/* Left 42% Panel: Pine Night */}
      <section className="flex w-full flex-col justify-between gap-12 bg-pine-night p-10 text-warm-surface lg:w-[42%] xl:p-14">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <svg
              aria-hidden="true"
              className="h-7 w-7 shrink-0 text-warm-surface"
              fill="none"
              viewBox="0 0 28 28"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M14 3L24 7V14.5C24 20.1 19.7 24.7 14 26C8.3 24.7 4 20.1 4 14.5V7L14 3Z"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.75"
              />
              <path
                d="M9.5 10.5H13.5V18.5H9.5V10.5Z"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
              <path
                d="M14.5 10.5H18.5V18.5H14.5V10.5Z"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
              <path d="M14 10.5V18.5" stroke="#B44A28" strokeLinecap="round" strokeWidth="1.75" />
            </svg>
            <span className="font-section-title text-section-title tracking-tight text-warm-surface">
              LibTrack
            </span>
          </div>
          <p className="font-label-mono text-label-mono text-mist-muted">
            GROUP 8 · CAMPUS LIBRARY
          </p>
        </div>

        <div className="my-auto flex flex-col gap-8 py-4">
          <div className="flex flex-col gap-4 rounded-xl border border-pine-soft bg-pine-night p-6">
            <div className="flex h-20 items-end gap-2.5 border-b border-pine-soft pb-3">
              <div className="h-16 w-6 rounded-lg bg-pine-soft" />
              <div className="h-12 w-8 rounded-lg bg-sage-wash" />
              <div className="h-16 w-5 rounded-lg bg-burnt-sienna" />
              <div className="h-14 w-10 rounded-lg bg-pine-soft" />
              <div className="h-10 w-6 rounded-lg bg-ochre-thread" />
              <div className="h-16 flex-1 rounded-lg border border-pine-soft" />
              <div className="h-14 w-7 rounded-lg bg-sage-wash" />
            </div>
            <div className="flex h-16 items-end gap-2.5 border-b border-pine-soft pb-3">
              <div className="h-10 w-12 rounded-lg bg-pine-soft" />
              <div className="h-12 w-5 rounded-lg bg-ochre-thread" />
              <div className="h-12 w-9 rounded-lg bg-pine-soft" />
              <div className="h-8 flex-1 rounded-lg border border-pine-soft" />
              <div className="h-12 w-6 rounded-lg bg-burnt-sienna" />
              <div className="h-10 w-8 rounded-lg bg-sage-wash" />
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="font-label-mono text-label-mono text-mist-muted">STACKS · A–Z</span>
              <span className="font-label-mono text-label-mono text-mist-muted">FOLIO ARCHIVE</span>
            </div>
          </div>
          <h1 className="font-page-title text-page-title text-warm-surface">
            Every due date, in its place.
          </h1>
        </div>

        <div className="border-t border-pine-soft pt-4">
          <p className="font-label-mono text-label-mono text-mist-muted">
            Synthetic data only — no real personal or payment data.
          </p>
        </div>
      </section>

      {/* Right 58% Panel: Reading Paper */}
      <section className="flex w-full flex-col items-end justify-start bg-reading-paper p-10 lg:w-[58%] xl:p-16">
        <div className="flex w-full max-w-[520px] flex-col gap-6">
          <div className="rounded-xl border border-quiet-border bg-warm-surface p-8 xl:p-10">
            <div className="mb-8 flex flex-col gap-2">
              <p className="font-label-mono text-label-mono text-quiet-ink">ACCESS · FOLIO 01</p>
              <h2 className="font-page-title text-page-title text-library-ink">Welcome back.</h2>
              <p className="font-body text-body text-quiet-ink">
                Sign in to LibTrack Campus Library.
              </p>
            </div>

            <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-body text-body font-medium text-library-ink"
                  htmlFor="email"
                >
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@libtrack.test"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-body text-body font-medium text-library-ink"
                  htmlFor="password"
                >
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={inputClass}
                />
              </div>

              {error ? <Alert kind="error">{error}</Alert> : null}

              <button
                type="submit"
                disabled={busy}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-burnt-sienna px-5 py-3 font-body text-body font-medium text-warm-surface transition-all duration-150 hover:bg-sienna-deep active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{busy ? 'Signing in…' : 'Sign in'}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-quiet-border pt-5">
              <Link
                href="/register"
                className="font-body text-body text-quiet-ink transition-colors duration-150 hover:text-library-ink"
              >
                New to LibTrack? Create an account
              </Link>
              <Link
                href="/"
                className="shrink-0 font-body text-body text-quiet-ink transition-colors duration-150 hover:text-library-ink"
              >
                Back to home
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-quiet-border bg-warm-surface">
            <div className="border-b border-quiet-border bg-surface-container-low px-6 py-3.5">
              <p className="font-label-mono text-label-mono text-quiet-ink">
                SYNTHETIC DEMO ACCOUNTS · PASSWORD LIBTRACK@2026
              </p>
            </div>
            <div className="divide-y divide-quiet-border">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => selectDemoAccount(account.email)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-3.5 text-left transition-all duration-150 hover:bg-surface-container-low active:translate-y-px"
                >
                  <span className="font-body text-body font-semibold text-library-ink">
                    {account.role}
                  </span>
                  <span className="font-label-mono text-label-mono text-quiet-ink">
                    {account.email}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
