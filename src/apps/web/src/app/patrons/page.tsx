'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Search, UserPlus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  StatusBadge,
} from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatCurrency, formatDate, formatShortDate, initials } from '@/lib/format';
import type { Fine, PatronEligibility, PatronProfile, PatronStatus } from '@/lib/types';

const PATRON_STATUSES: PatronStatus[] = ['ACTIVE', 'SUSPENDED', 'EXPIRED'];

export default function PatronsPage() {
  const { token, user } = useAuth();
  const isPatron = user?.role === 'PATRON';
  const staff = user?.role === 'LIBRARIAN' || user?.role === 'ADMIN';

  const [profile, setProfile] = useState<PatronProfile | null>(null);
  const [patronFines, setPatronFines] = useState<Fine[]>([]);
  const [patrons, setPatrons] = useState<PatronProfile[]>([]);
  const [eligibility, setEligibility] = useState<PatronEligibility | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [createForm, setCreateForm] = useState({
    userId: '',
    fullName: '',
    email: '',
    phone: '',
  });

  async function loadPatronProfile() {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const [data, fines] = await Promise.all([
        apiRequest<PatronProfile>('/patrons/me', { token }),
        apiRequest<Fine[]>('/fines/me', { token }).catch(() => [] as Fine[]),
      ]);
      setProfile(data);
      setPatronFines(fines);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load patron profile.');
    } finally {
      setLoading(false);
    }
  }

  async function loadPatrons(filters?: { q?: string; status?: string }) {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      const currentQ = filters?.q ?? q;
      const currentStatus = filters?.status ?? status;
      if (currentQ.trim()) params.set('q', currentQ.trim());
      if (currentStatus) params.set('status', currentStatus);
      const suffix = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest<PatronProfile[]>(`/patrons${suffix}`, { token });
      setPatrons(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load patrons.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token || !user) return;
    if (isPatron) void loadPatronProfile();
    if (staff) void loadPatrons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user]);

  async function handleSearch(event: FormEvent) {
    event.preventDefault();
    await loadPatrons({ q, status });
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const created = await apiRequest<PatronProfile>('/patrons', {
        method: 'POST',
        token,
        body: {
          userId: createForm.userId.trim(),
          fullName: createForm.fullName || undefined,
          email: createForm.email || undefined,
          phone: createForm.phone || undefined,
        },
      });
      setSuccess(`Patron ${created.fullName} (${created.membershipNumber}) created.`);
      setCreateForm({ userId: '', fullName: '', email: '', phone: '' });
      await loadPatrons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create patron.');
    } finally {
      setBusy(false);
    }
  }

  async function checkEligibility(patronId: string) {
    if (!token) return;
    setError('');
    try {
      const data = await apiRequest<PatronEligibility>(`/patrons/${patronId}/eligibility`, {
        token,
      });
      setEligibility(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check eligibility.');
    }
  }

  async function updateStatus(patronId: string, nextStatus: PatronStatus) {
    if (!token) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest<PatronProfile>(`/patrons/${patronId}`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      setSuccess(`Patron status updated to ${nextStatus}.`);
      await loadPatrons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update patron status.');
    }
  }

  if (isPatron) {
    const pendingFines = patronFines.filter((fine) => fine.status === 'PENDING');
    const outstanding = pendingFines.reduce((sum, fine) => sum + Number(fine.amount), 0);
    return (
      <AppShell title="My Membership">
        <PageHeader
          eyebrow="MEMBERSHIP · PATRON-SERVICE"
          title="My membership"
          subtitle="Your LibTrack library membership details."
          aside={
            <span className="font-label-mono text-label-mono text-quiet-ink">
              {formatDate(new Date().toISOString())}
            </span>
          }
        />

        {error ? <Alert kind="error">{error}</Alert> : null}

        {loading ? (
          <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 font-label-mono text-label-mono text-quiet-ink">
            LOADING MEMBERSHIP…
          </div>
        ) : profile ? (
          <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 shadow-[0_10px_28px_rgba(18,33,27,0.04)]">
                <div className="flex items-center justify-between gap-4 border-b border-quiet-border pb-4">
                  <span className="font-label-mono text-label-mono text-quiet-ink">
                    LIBTRACK CAMPUS LIBRARY · BORROWER RECORD
                  </span>
                  <StatusBadge status={profile.status} />
                </div>

                <div className="mt-6 flex items-start justify-between gap-4 border-b border-quiet-border pb-5">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pine-night font-section-title text-section-title text-warm-surface">
                      {initials(profile.fullName)}
                    </div>
                    <div>
                      <h2 className="font-section-title text-section-title text-library-ink">
                        {profile.fullName}
                      </h2>
                      <p className="mt-0.5 font-body text-body text-quiet-ink">{profile.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-label-mono text-label-mono text-quiet-ink">MEMBERSHIP NO.</p>
                    <p className="mt-1 font-section-title text-section-title tracking-tight text-library-ink">
                      {profile.membershipNumber}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-b border-quiet-border py-5">
                  <div>
                    <dt className="font-label-mono text-label-mono text-quiet-ink">PHONE</dt>
                    <dd className="mt-1.5 font-body text-body text-library-ink">
                      {profile.phone || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label-mono text-label-mono text-quiet-ink">EMAIL</dt>
                    <dd className="mt-1.5 break-all font-body text-body text-library-ink">
                      {profile.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label-mono text-label-mono text-quiet-ink">JOINED</dt>
                    <dd className="mt-1.5 font-body text-body text-library-ink">
                      {formatShortDate(profile.joinedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label-mono text-label-mono text-quiet-ink">EXPIRES</dt>
                    <dd className="mt-1.5 font-body text-body text-library-ink">
                      {profile.expiresAt ? formatShortDate(profile.expiresAt) : 'No expiry'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                  <div
                    aria-hidden="true"
                    className="h-10 w-56 max-w-full"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, #12211B 0 2px, transparent 2px 4px, #12211B 4px 7px, transparent 7px 9px, #12211B 9px 10px, transparent 10px 13px)',
                    }}
                  />
                  <span className="font-label-mono text-label-mono text-quiet-ink">
                    FOLIO · {profile.membershipNumber}
                  </span>
                </div>
              </div>
              <p className="mt-4 font-body text-body text-quiet-ink">
                Borrowing privileges are evaluated automatically against campus lending rules.
              </p>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-quiet-border bg-warm-surface">
                <div className="flex items-center justify-between border-b border-quiet-border bg-rose-paper px-5 py-4">
                  <h2 className="font-section-title text-section-title text-library-ink">
                    Current standing
                  </h2>
                  <span className="font-label-mono text-label-mono text-quiet-ink">
                    YOUR ACCOUNT
                  </span>
                </div>
                <div className="divide-y divide-quiet-border">
                  <div className="flex items-start justify-between gap-4 px-5 py-4">
                    <div>
                      <p className="font-body text-body text-library-ink">
                        {pendingFines.length > 0
                          ? `${pendingFines.length} pending fine${pendingFines.length === 1 ? '' : 's'}`
                          : 'No pending fines'}
                      </p>
                      <p className="mt-0.5 font-label-mono text-label-mono text-quiet-ink">
                        {pendingFines.length > 0
                          ? pendingFines.map((fine) => fine.reason).join(' · ')
                          : 'Your account is clear.'}
                      </p>
                    </div>
                    <span className="shrink-0 font-label-mono text-label-mono text-danger-oxblood">
                      {formatCurrency(outstanding)}
                    </span>
                  </div>
                  <div className="px-5 py-4">
                    <Link
                      href="/fines"
                      className="font-body text-body text-burnt-sienna underline underline-offset-4 transition-colors duration-150 hover:text-sienna-deep"
                    >
                      View fines →
                    </Link>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
                <h2 className="border-b border-quiet-border pb-4 font-section-title text-section-title text-library-ink">
                  How membership works
                </h2>
                <div className="divide-y divide-quiet-border">
                  {[
                    'Borrow up to 3 active items at a time',
                    'Standard loans are due after 14 days',
                    'Return or renew before the due date to avoid fines',
                  ].map((rule, index) => (
                    <div key={rule} className="flex gap-4 py-4">
                      <span className="shrink-0 font-label-mono text-label-mono text-burnt-sienna">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="font-body text-body text-library-ink">{rule}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <EmptyState title="No patron profile found" />
        )}
        <p className="pt-4 font-label-mono text-label-mono text-quiet-ink">
          Synthetic data only — no real personal or payment data.
        </p>
      </AppShell>
    );
  }

  const activeCount = patrons.filter((patron) => patron.status === 'ACTIVE').length;
  const suspendedCount = patrons.filter((patron) => patron.status === 'SUSPENDED').length;

  return (
    <AppShell title="Patron Management">
      <PageHeader
        eyebrow="PATRONS · PATRON-SERVICE"
        title="Patron management"
        subtitle="Register patron profiles, check eligibility, and manage membership status."
        aside={
          <span className="font-label-mono text-label-mono text-quiet-ink">
            STAFF VIEW · LIBRARIAN / ADMIN
          </span>
        }
      />

      {error ? <Alert kind="error">{error}</Alert> : null}
      {success ? <Alert kind="success">{success}</Alert> : null}

      <section className="rounded-xl border border-quiet-border bg-warm-surface p-6">
        <form className="grid grid-cols-1 items-end gap-4 md:grid-cols-12" onSubmit={handleSearch}>
          <div className="md:col-span-4">
            <label
              className="mb-1.5 block font-label-mono text-label-mono text-quiet-ink"
              htmlFor="patron-search"
            >
              Search patrons
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-quiet-ink"
                strokeWidth={2}
              />
              <Input
                id="patron-search"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Name, email, membership no."
                className="pl-10"
              />
            </div>
          </div>
          <div className="md:col-span-3">
            <label
              className="mb-1.5 block font-label-mono text-label-mono text-quiet-ink"
              htmlFor="patron-status"
            >
              Status
            </label>
            <Select
              id="patron-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">All statuses</option>
              {PATRON_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Button type="submit" className="w-full">
              <Search className="h-4 w-4" strokeWidth={2} />
              Search
            </Button>
          </div>
          <div className="font-label-mono text-label-mono text-quiet-ink md:col-span-3 md:whitespace-nowrap md:text-right">
            {patrons.length} PATRONS · {activeCount} ACTIVE · {suspendedCount} SUSPENDED
          </div>
        </form>
      </section>

      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-xl border border-quiet-border bg-warm-surface">
            <div className="hidden grid-cols-12 gap-3 border-b border-quiet-border bg-surface-container-low px-5 py-3.5 font-label-mono text-label-mono text-quiet-ink md:grid">
              <span className="col-span-4">PATRON</span>
              <span className="col-span-2">MEMBERSHIP</span>
              <span className="col-span-2">STATUS</span>
              <span className="col-span-4 text-right">ACTIONS</span>
            </div>

            {loading ? (
              <div className="px-5 py-6 font-label-mono text-label-mono text-quiet-ink">
                LOADING PATRONS…
              </div>
            ) : patrons.length === 0 ? (
              <div className="p-5">
                <EmptyState title="No patrons found" />
              </div>
            ) : (
              <div className="divide-y divide-quiet-border">
                {patrons.map((patron) => (
                  <div
                    key={patron.id}
                    className="grid grid-cols-1 items-start gap-3 px-5 py-4 transition-colors duration-150 hover:bg-pure-surface md:grid-cols-12 md:items-center"
                  >
                    <div className="md:col-span-4">
                      <p className="font-body text-body font-semibold text-library-ink">
                        {patron.fullName}
                      </p>
                      <p className="mt-0.5 break-all font-body text-sm text-quiet-ink">
                        {patron.email}
                      </p>
                      {patron.phone ? (
                        <p className="mt-0.5 font-label-mono text-label-mono text-quiet-ink">
                          {patron.phone}
                        </p>
                      ) : null}
                    </div>
                    <div className="font-label-mono text-label-mono text-library-ink md:col-span-2">
                      {patron.membershipNumber}
                    </div>
                    <div className="md:col-span-2">
                      <StatusBadge status={patron.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 md:col-span-4 md:justify-end">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void checkEligibility(patron.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                        Eligibility
                      </Button>
                      <select
                        aria-label={`Update status for ${patron.fullName}`}
                        className="rounded-lg border border-strong-border bg-pure-surface px-2 py-1.5 font-label-mono text-[11px] text-library-ink focus:border-burnt-sienna focus:outline-none focus:ring-2 focus:ring-burnt-sienna/20"
                        value={patron.status}
                        onChange={(event) =>
                          void updateStatus(patron.id, event.target.value as PatronStatus)
                        }
                      >
                        {PATRON_STATUSES.map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-section-title text-section-title text-library-ink">
                Eligibility check
              </h2>
              <CheckCircle2 className="h-4 w-4 text-quiet-ink" strokeWidth={1.8} />
            </div>
            {eligibility ? (
              <div className="mt-4 space-y-4">
                <div className="font-label-mono text-label-mono text-quiet-ink">
                  {eligibility.patron.fullName.toUpperCase()} ·{' '}
                  {eligibility.patron.membershipNumber}
                </div>
                <div>
                  <StatusBadge status={eligibility.eligible ? 'ACTIVE' : 'SUSPENDED'} />
                  <p className="mt-2 font-body text-body text-library-ink">
                    {eligibility.eligible ? 'Eligible to borrow' : 'Not eligible to borrow'}
                  </p>
                </div>
                <p className="border-t border-quiet-border pt-4 font-body text-body text-library-ink">
                  {eligibility.activeLoans}/{eligibility.maxActiveLoans} active loans ·{' '}
                  {eligibility.pendingFines} pending fine(s)
                </p>
                <p className="border-t border-quiet-border pt-4 font-body text-sm text-quiet-ink">
                  {eligibility.reasons.length
                    ? eligibility.reasons.join('; ')
                    : 'No blocks — membership active.'}
                </p>
              </div>
            ) : (
              <p className="mt-4 border-t border-quiet-border pt-4 font-body text-body text-quiet-ink">
                Select a patron&apos;s Eligibility button to check borrowing standing.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
            <div className="mb-4 border-b border-quiet-border pb-4">
              <h2 className="font-section-title text-section-title text-library-ink">
                Create patron profile
              </h2>
              <p className="mt-1 font-body text-sm text-quiet-ink">
                Connect an existing auth user to a library membership.
              </p>
            </div>
            <form className="space-y-3.5" onSubmit={handleCreate}>
              <Field label="Auth User ID" hint="Required existing user ID.">
                <Input
                  required
                  value={createForm.userId}
                  onChange={(event) => setCreateForm({ ...createForm, userId: event.target.value })}
                  placeholder="00000000-0000-0000-0000-000000000000"
                />
              </Field>
              <Field label="Full name">
                <Input
                  value={createForm.fullName}
                  onChange={(event) => setCreateForm({ ...createForm, fullName: event.target.value })}
                  placeholder="Dawit Tadesse"
                />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={createForm.email}
                  onChange={(event) => setCreateForm({ ...createForm, email: event.target.value })}
                  placeholder="dawit@libtrack.test"
                />
              </Field>
              <Field label="Phone">
                <Input
                  value={createForm.phone}
                  onChange={(event) => setCreateForm({ ...createForm, phone: event.target.value })}
                  placeholder="+251900000003"
                />
              </Field>
              <Button type="submit" className="w-full" disabled={busy}>
                <UserPlus className="h-4 w-4" strokeWidth={2} />
                {busy ? 'Creating…' : 'Create'}
              </Button>
            </form>
          </div>
        </aside>
      </section>
    </AppShell>
  );
}
