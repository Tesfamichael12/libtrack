'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { Alert } from '@/components/ui';
import { useAuth } from '@/lib/auth-context';

const inputClass =
  'min-h-[44px] w-full rounded-xl border border-strong-border bg-pure-surface px-3.5 py-2.5 font-body text-body text-library-ink placeholder:text-quiet-ink/60 transition-colors duration-150 focus:border-burnt-sienna focus:outline-none focus:ring-2 focus:ring-burnt-sienna/25';

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading, register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      await register(fullName.trim(), email.trim(), password);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh w-full flex-col bg-reading-paper font-body text-body text-library-ink antialiased selection:bg-burnt-sienna/15 selection:text-library-ink lg:flex-row">
      {/* Left 46%: Reading Paper Form Canvas */}
      <section className="flex w-full flex-col justify-between border-b border-quiet-border bg-reading-paper px-6 py-10 sm:px-12 lg:w-[46%] lg:border-b-0 lg:border-r lg:px-16 lg:py-14">
        <div className="w-full max-w-[560px]">
          <Link href="/" className="inline-flex items-center gap-2.5 focus:outline-none">
            <svg
              aria-hidden="true"
              className="h-[26px] w-[26px]"
              fill="none"
              viewBox="0 0 28 28"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect fill="#10261F" height="22" rx="1.5" width="6" x="2" y="3" />
              <rect fill="#173F34" height="19" rx="1.5" width="6" x="10" y="6" />
              <rect fill="#B44A28" height="21" rx="1.5" transform="rotate(6 18 4)" width="6" x="18" y="4" />
              <line stroke="#12211B" strokeLinecap="round" strokeWidth="1.5" x1="1" x2="27" y1="26" y2="26" />
            </svg>
            <span className="font-section-title text-section-title tracking-tight text-pine-night">
              LibTrack
            </span>
          </Link>

          <header className="mt-12">
            <p className="font-label-mono text-label-mono uppercase tracking-[0.08em] text-quiet-ink">
              NEW ACCOUNT
            </p>
            <h1 className="mt-2.5 font-page-title text-page-title text-library-ink">
              Create account.
            </h1>
            <p className="mt-2 font-body text-body text-quiet-ink">
              Register online as a new library patron.
            </p>
          </header>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
            <div>
              <label
                className="mb-1.5 block font-body text-[0.75rem] font-semibold text-library-ink"
                htmlFor="full-name"
              >
                Full name
              </label>
              <input
                id="full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your full name"
                className={inputClass}
              />
            </div>
            <div>
              <label
                className="mb-1.5 block font-body text-[0.75rem] font-semibold text-library-ink"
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
                placeholder="you@example.test"
                className={inputClass}
              />
            </div>
            <div>
              <label
                className="mb-1.5 block font-body text-[0.75rem] font-semibold text-library-ink"
                htmlFor="password"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className={inputClass}
              />
              <p className="mt-1.5 font-body text-[0.8125rem] text-quiet-ink">
                At least 8 characters · synthetic test accounts only.
              </p>
            </div>

            {error ? <Alert kind="error">{error}</Alert> : null}

            <div className="pt-1">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-burnt-sienna px-5 py-2.5 font-body text-body font-medium text-warm-surface transition-colors duration-150 hover:bg-sienna-deep focus:outline-none focus:ring-2 focus:ring-burnt-sienna/40 focus:ring-offset-2 focus:ring-offset-reading-paper active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              >
                <UserPlus className="h-[18px] w-[18px]" strokeWidth={2} />
                <span>{busy ? 'Creating account…' : 'Register'}</span>
              </button>
              <p className="mt-3 font-body text-[0.8125rem] text-quiet-ink">
                New accounts are created with the PATRON role.
              </p>
            </div>
          </form>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-quiet-border pt-6 font-body text-[0.875rem] text-quiet-ink">
            <p>
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-medium text-burnt-sienna underline underline-offset-4 transition-colors duration-150 hover:text-sienna-deep"
              >
                Sign in
              </Link>
            </p>
            <Link href="/" className="text-quiet-ink transition-colors duration-150 hover:text-library-ink">
              Back to home
            </Link>
          </div>
        </div>
      </section>

      {/* Right 54%: Pine Night Editorial Panel */}
      <aside className="flex w-full flex-col justify-between bg-pine-night px-6 py-10 text-pine-mist sm:px-12 lg:w-[54%] lg:px-16 lg:py-14">
        <div className="w-full max-w-[600px]">
          <div className="border-b border-pine-soft pb-10">
            <div className="flex h-36 items-end gap-2.5">
              <div className="flex h-32 w-10 flex-col justify-between rounded-t-lg border border-pine-mist/10 bg-pine-soft p-2">
                <span className="h-0.5 w-full bg-mist-muted/30" />
                <span className="h-0.5 w-4 bg-mist-muted/30" />
              </div>
              <div className="flex h-36 w-12 flex-col justify-between rounded-t-lg bg-burnt-sienna p-2.5">
                <span className="h-0.5 w-full bg-warm-surface/40" />
                <span className="h-0.5 w-full bg-warm-surface/40" />
              </div>
              <div className="flex h-24 w-8 flex-col justify-start rounded-t-lg bg-ochre-thread p-2">
                <span className="h-0.5 w-full bg-pine-night/30" />
              </div>
              <div className="flex h-28 w-11 flex-col justify-between rounded-t-lg bg-sage-wash p-2">
                <span className="h-0.5 w-full bg-pine-night/25" />
                <span className="h-0.5 w-5 bg-pine-night/25" />
              </div>
              <div className="ml-1 flex h-32 w-9 origin-bottom rotate-6 flex-col justify-between rounded-t-lg border border-pine-mist/15 bg-pine-soft p-2">
                <span className="h-0.5 w-full bg-ochre-thread/60" />
                <span className="h-0.5 w-3 bg-mist-muted/30" />
              </div>
            </div>
            <div className="h-px w-full bg-pine-mist/25" />
          </div>

          <div className="mt-10">
            <p className="font-label-mono text-label-mono uppercase tracking-[0.08em] text-mist-muted">
              PATRON REGISTRATION · FOLIO 02
            </p>
            <h2 className="mt-3 font-page-title text-page-title text-pine-mist">
              A library card for the digital shelf.
            </h2>
            <p className="mt-3 max-w-[460px] font-body text-body-lg text-mist-muted">
              Register online as a new library patron and start borrowing from the seeded
              collection.
            </p>
          </div>

          <ul className="mt-10 divide-y divide-pine-soft border-t border-pine-soft font-body text-body text-pine-mist">
            {[
              'Borrow from 4 seeded titles across 7 copies',
              'Place and manage holds',
              'Pay sandbox fines — no real funds',
            ].map((item, index) => (
              <li
                key={item}
                className={`flex items-center justify-between gap-4 py-4 ${
                  index === 2 ? 'border-b border-pine-soft' : ''
                }`}
              >
                <span>{item}</span>
                <span className="font-label-mono text-label-mono text-mist-muted/70">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <footer className="mt-12 flex items-center justify-between border-t border-pine-soft/70 pt-6">
          <p className="font-label-mono text-label-mono text-mist-muted/80">
            Group 8 · Synthetic data only.
          </p>
        </footer>
      </aside>
    </main>
  );
}
