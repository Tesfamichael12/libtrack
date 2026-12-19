'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  CircleDollarSign,
  Repeat2,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Alert, StatusBadge } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatCurrency, formatDate, formatShortDate, initials } from '@/lib/format';
import type {
  Fine,
  FineReportRow,
  LoanReportRow,
  PatronProfile,
  ReportOverview,
  Reservation,
  UserRole,
} from '@/lib/types';

const moduleCards: Array<{
  title: string;
  patronTitle?: string;
  href: string;
  description: string;
  icon: typeof BookOpen;
  roles: UserRole[];
  service: string;
}> = [
  {
    title: 'Catalog',
    href: '/catalog',
    description: 'Search books and inspect physical copies',
    icon: BookOpen,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'catalog-service',
  },
  {
    title: 'Patrons',
    patronTitle: 'My Membership',
    href: '/patrons',
    description: 'Profiles, eligibility, and membership status',
    icon: Users,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'patron-service',
  },
  {
    title: 'Circulation',
    href: '/circulation',
    description: 'Check out, return, renew, and manage holds',
    icon: Repeat2,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'circulation-service',
  },
  {
    title: 'Fines & Payments',
    href: '/fines',
    description: 'Assess, waive, and sandbox payments',
    icon: CircleDollarSign,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'fine-service',
  },
  {
    title: 'Notifications',
    href: '/notifications',
    description: 'Event-driven in-app and mock email notices',
    icon: Bell,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'notification-service',
  },
  {
    title: 'Reports',
    href: '/reports',
    description: 'Role-restricted loan and fine reports',
    icon: BarChart3,
    roles: ['LIBRARIAN', 'ADMIN'],
    service: 'report-service',
  },
];

interface NoticeItem {
  text: string;
  status: string;
}

export default function DashboardPage() {
  const { token, user } = useAuth();
  const staff = user?.role === 'LIBRARIAN' || user?.role === 'ADMIN';

  const [overview, setOverview] = useState<ReportOverview | null>(null);
  const [patron, setPatron] = useState<PatronProfile | null>(null);
  const [patronFines, setPatronFines] = useState<Fine[]>([]);
  const [unread, setUnread] = useState(0);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !user) return;
    let cancelled = false;
    const isStaff = user.role === 'LIBRARIAN' || user.role === 'ADMIN';

    async function load() {
      setLoading(true);
      setError('');
      try {
        if (isStaff) {
          const [overviewData, loanRows, fineRows, reservationRows] = await Promise.all([
            apiRequest<ReportOverview>('/reports/overview', { token }),
            apiRequest<LoanReportRow[]>('/reports/loans', { token }),
            apiRequest<FineReportRow[]>('/reports/fines', { token }),
            apiRequest<Reservation[]>('/reservations', { token }),
          ]);
          if (cancelled) return;
          setOverview(overviewData);
          const items: NoticeItem[] = [];
          loanRows
            .filter((loan) => loan.overdueDays > 0 && loan.status !== 'RETURNED')
            .slice(0, 2)
            .forEach((loan) => {
              items.push({
                text: `${loan.bookTitle} · ${loan.barcode} — ${loan.patronName} · Due ${loan.overdueDays} day(s) ago`,
                status: 'OVERDUE',
              });
            });
          fineRows
            .filter((fine) => fine.status === 'PENDING')
            .slice(0, 2)
            .forEach((fine) => {
              items.push({
                text: `Pending fine · ${formatCurrency(fine.amount)} — ${fine.reason} · ${fine.patronName}`,
                status: 'PENDING',
              });
            });
          reservationRows
            .filter((reservation) => reservation.status === 'PENDING' || reservation.status === 'READY')
            .slice(0, 2)
            .forEach((reservation) => {
              items.push({
                text: `Hold request · Queue position ${reservation.queuePosition ?? '—'} · ${reservation.status}`,
                status: reservation.status,
              });
            });
          setNotices(items.slice(0, 3));
        } else {
          const [profile, unreadCount, fines] = await Promise.all([
            apiRequest<PatronProfile>('/patrons/me', { token }),
            apiRequest<{ unread: number }>('/notifications/unread-count', { token }),
            apiRequest<Fine[]>('/fines/me', { token }),
          ]);
          if (cancelled) return;
          setPatron(profile);
          setUnread(unreadCount.unread);
          setPatronFines(fines);
          const items: NoticeItem[] = [];
          fines
            .filter((fine) => fine.status === 'PENDING')
            .forEach((fine) => {
              items.push({
                text: `${formatCurrency(fine.amount)} — ${fine.reason}`,
                status: 'PENDING',
              });
            });
          if (unreadCount.unread > 0) {
            items.push({
              text: `Unread notices · ${unreadCount.unread} event notification(s) waiting`,
              status: 'ACTIVE',
            });
          }
          setNotices(items);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [token, user]);

  const displayName = user?.fullName || user?.name || 'member';
  const badges = initials(displayName);
  const role = user?.role ?? 'PATRON';
  const isPatron = role === 'PATRON';
  const visibleCards = moduleCards.filter((card) => card.roles.includes(role));
  const outstandingFines = patronFines.filter((fine) => fine.status === 'PENDING');
  const outstandingFineAmount = outstandingFines.reduce(
    (sum, fine) => sum + Number(fine.amount),
    0,
  );
  const today = formatDate(new Date().toISOString());
  const userIdLabel = user?.id ? `${user.id.slice(0, 8)}…${user.id.slice(-4)}` : '—';

  return (
    <AppShell title="Dashboard">
      {error ? <Alert kind="error">{error}</Alert> : null}

      <section className="flex flex-col justify-between gap-4 border-b border-quiet-border pb-6 md:flex-row md:items-end">
        <div className="space-y-2">
          <div className="font-label-mono text-label-mono text-burnt-sienna">
            OVERVIEW · FOLIO 01
          </div>
          <h2 className="font-page-title text-page-title text-library-ink">
            Welcome, {displayName}.
          </h2>
          <p className="max-w-2xl font-body text-body text-quiet-ink">
            {isPatron
              ? 'Your library at a glance — membership, fines, notices, and services.'
              : 'Your library at a glance — catalog, membership, circulation, fines, and reports.'}
          </p>
        </div>
        <div className="shrink-0 font-label-mono text-label-mono text-quiet-ink md:text-right">
          {today}
        </div>
      </section>

      {/* Asymmetric Bento Row */}
      <section className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 overflow-hidden rounded-xl border border-quiet-border bg-warm-surface shadow-[0_10px_28px_rgba(18,33,27,0.04)] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-quiet-border px-6 py-4">
            <h2 className="font-section-title text-section-title text-library-ink">
              {isPatron ? 'At your desk' : 'At the desk today'}
            </h2>
            <span
              className={`font-label-mono text-label-mono ${
                isPatron ? 'text-burnt-sienna' : 'text-quiet-ink'
              }`}
            >
              {isPatron
                ? `${notices.length} ${notices.length === 1 ? 'THING' : 'THINGS'} NEED ATTENTION`
                : `${notices.length} ${notices.length === 1 ? 'NOTICE' : 'NOTICES'}`}
            </span>
          </div>

          {loading ? (
            <div className="px-6 py-8 font-label-mono text-label-mono text-quiet-ink">
              LOADING DESK SUMMARY…
            </div>
          ) : notices.length ? (
            <div className="divide-y divide-quiet-border">
              {notices.map((notice) => (
                <div
                  key={`${notice.status}-${notice.text}`}
                  className="flex items-start justify-between gap-4 px-6 py-4 transition-colors duration-150 hover:bg-pure-surface"
                >
                  <p className="font-body text-body text-library-ink">{notice.text}</p>
                  <StatusBadge status={notice.status} />
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-8">
              <p className="font-body text-body text-quiet-ink">
                {isPatron
                  ? 'Nothing needs your attention right now. Your account is clear.'
                  : 'The desk is clear — no overdue loans, pending fines, or open holds.'}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 border-t border-quiet-border bg-surface-container-low px-6 py-4">
            {isPatron ? (
              <>
                {outstandingFines.length > 0 ? (
                  <Link
                    href="/fines"
                    className="inline-flex items-center gap-2 rounded-xl bg-burnt-sienna px-4 py-2 font-body text-body font-medium text-warm-surface transition-colors duration-150 hover:bg-sienna-deep active:translate-y-px"
                  >
                    Pay sandbox fine
                  </Link>
                ) : (
                  <Link
                    href="/catalog"
                    className="inline-flex items-center gap-2 rounded-xl bg-burnt-sienna px-4 py-2 font-body text-body font-medium text-warm-surface transition-colors duration-150 hover:bg-sienna-deep active:translate-y-px"
                  >
                    Browse catalog
                  </Link>
                )}
                <Link
                  href="/circulation"
                  className="font-body text-body text-quiet-ink underline decoration-quiet-border underline-offset-4 transition-colors duration-150 hover:text-library-ink hover:decoration-library-ink"
                >
                  View circulation
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/circulation"
                  className="inline-flex items-center gap-2 rounded-xl bg-burnt-sienna px-4 py-2 font-body text-body font-medium text-warm-surface transition-colors duration-150 hover:bg-sienna-deep active:translate-y-px"
                >
                  Open circulation
                </Link>
                <Link
                  href="/reports"
                  className="font-body text-body text-quiet-ink underline decoration-quiet-border underline-offset-4 transition-colors duration-150 hover:text-library-ink hover:decoration-library-ink"
                >
                  View reports
                </Link>
              </>
            )}
          </div>
        </div>

        {isPatron ? (
          <div className="col-span-12 space-y-5 rounded-xl border border-quiet-border bg-warm-surface p-6 shadow-[0_10px_28px_rgba(18,33,27,0.04)] lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-label-mono text-label-mono text-quiet-ink">YOUR MEMBERSHIP</span>
              {patron ? <StatusBadge status={patron.status} /> : null}
            </div>
            {patron ? (
              <>
                <div className="flex items-center gap-4 pt-1">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pine-night font-section-title text-section-title text-warm-surface">
                    {initials(patron.fullName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-section-title text-section-title text-library-ink">
                      {patron.fullName}
                    </h3>
                    <p className="truncate font-body text-body text-quiet-ink">{patron.email}</p>
                  </div>
                  <span className="hidden font-label-mono text-label-mono text-quiet-ink sm:block">
                    {patron.membershipNumber}
                  </span>
                </div>
                <div className="divide-y divide-quiet-border border-t border-quiet-border">
                  {[
                    { label: 'Membership', value: patron.status },
                    {
                      label: 'Expires',
                      value: patron.expiresAt ? formatShortDate(patron.expiresAt) : 'No expiry',
                    },
                    { label: 'Unread notices', value: String(unread) },
                    { label: 'Pending fines', value: String(outstandingFines.length) },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between py-3">
                      <span className="font-body text-body text-quiet-ink">{row.label}</span>
                      <span className="font-label-mono text-label-mono text-library-ink">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
                <Link
                  href="/patrons"
                  className="inline-flex items-center gap-2 font-body text-body text-quiet-ink transition-colors duration-150 hover:text-burnt-sienna"
                >
                  Open my membership
                  <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
                </Link>
              </>
            ) : (
              <p className="font-label-mono text-label-mono text-quiet-ink">
                {loading ? 'LOADING MEMBERSHIP…' : 'No membership profile found.'}
              </p>
            )}
          </div>
        ) : (
          <div className="col-span-12 space-y-5 rounded-xl border border-quiet-border bg-warm-surface p-6 shadow-[0_10px_28px_rgba(18,33,27,0.04)] lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-label-mono text-label-mono text-quiet-ink">LIBRARY ACCESS</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-wash px-2.5 py-1 font-label-mono text-label-mono text-success-pine">
                <span className="h-1.5 w-1.5 rounded-full bg-success-pine" />
                active
              </span>
            </div>
            <div className="flex items-center gap-4 pt-1">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pine-night font-section-title text-section-title text-warm-surface">
                {badges}
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-section-title text-section-title text-library-ink">
                    {displayName}
                  </h3>
                  <span className="rounded-lg border border-quiet-border bg-surface-container px-2 py-0.5 font-label-mono text-label-mono text-library-ink">
                    {role}
                  </span>
                </div>
                <div className="mt-1 truncate font-label-mono text-label-mono text-quiet-ink">
                  User ID {userIdLabel}
                </div>
              </div>
            </div>
            <div className="border-t border-quiet-border pt-4">
              <p className="font-body text-body text-quiet-ink">
                {role === 'ADMIN'
                  ? 'Synthetic admin workspace · all modules available'
                  : 'Synthetic librarian workspace · circulation and reports enabled'}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Ledger metric tiles */}
      {isPatron ? (
        <section className="grid grid-cols-1 divide-y divide-quiet-border rounded-xl border border-quiet-border bg-warm-surface md:grid-cols-4 md:divide-x md:divide-y-0">
          {[
            {
              label: 'MEMBERSHIP STATUS',
              value: patron?.status ?? '—',
              detail: patron ? `Expires ${formatShortDate(patron.expiresAt)}` : 'Loading…',
              accent: false,
              compact: false,
            },
            {
              label: 'PENDING FINES',
              value: formatCurrency(outstandingFineAmount),
              detail: `${outstandingFines.length} pending`,
              accent: outstandingFines.length > 0,
              compact: false,
            },
            {
              label: 'UNREAD NOTICES',
              value: String(unread),
              detail: 'Event notices',
              accent: false,
              compact: false,
            },
            {
              label: 'MEMBERSHIP NO.',
              value: patron?.membershipNumber ?? '—',
              detail: 'Borrower record',
              accent: false,
              compact: true,
            },
          ].map((tile) => (
            <div key={tile.label} className="flex flex-col justify-between gap-2 px-5 py-4">
              <div className="font-label-mono text-label-mono text-quiet-ink">{tile.label}</div>
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`${
                    tile.compact
                      ? 'font-section-title text-section-title'
                      : 'font-page-title text-page-title'
                  } ${tile.accent ? 'text-burnt-sienna' : 'text-library-ink'}`}
                >
                  {tile.value}
                </span>
                <span className="text-right font-body text-xs text-quiet-ink">{tile.detail}</span>
              </div>
            </div>
          ))}
        </section>
      ) : (
        <section className="grid grid-cols-1 divide-y divide-quiet-border rounded-xl border border-quiet-border bg-warm-surface md:grid-cols-4 md:divide-x md:divide-y-0">
          <div className="flex flex-col justify-between gap-2 px-5 py-4">
            <div className="font-label-mono text-label-mono text-quiet-ink">CATALOG TITLES</div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-page-title text-page-title text-library-ink">
                {overview?.totalBooks ?? '—'}
              </span>
              <span className="text-right font-body text-body text-quiet-ink">
                {overview
                  ? `${overview.totalCopies} copies · ${overview.availableCopies} available`
                  : 'Loading…'}
              </span>
            </div>
          </div>
          <div className="flex flex-col justify-between gap-2 px-5 py-4">
            <div className="font-label-mono text-label-mono text-quiet-ink">ACTIVE PATRONS</div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-page-title text-page-title text-library-ink">
                {overview?.totalPatrons ?? '—'}
              </span>
              <span className="text-right font-body text-body text-quiet-ink">
                {overview
                  ? `${overview.activePatrons} active · ${overview.suspendedPatrons} suspended`
                  : 'Loading…'}
              </span>
            </div>
          </div>
          <div className="flex flex-col justify-between gap-2 px-5 py-4">
            <div className="font-label-mono text-label-mono text-quiet-ink">ACTIVE LOANS</div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-page-title text-page-title text-library-ink">
                {overview?.activeLoans ?? '—'}
              </span>
              <span
                className={`text-right font-body text-body ${
                  overview && overview.overdueLoans > 0
                    ? 'text-danger-oxblood'
                    : 'text-quiet-ink'
                }`}
              >
                {overview ? `${overview.overdueLoans} overdue` : 'Loading…'}
              </span>
            </div>
          </div>
          <div className="flex flex-col justify-between gap-2 px-5 py-4">
            <div className="font-label-mono text-label-mono text-quiet-ink">UNPAID FINES</div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-page-title text-page-title text-library-ink">
                {overview ? formatCurrency(overview.unpaidFineAmount) : '—'}
              </span>
              <span className="text-right font-body text-body text-quiet-ink">
                {overview
                  ? `${overview.unpaidFines} pending · ${formatCurrency(overview.collectedFineAmount)} collected`
                  : 'Loading…'}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Module Index */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-section-title text-section-title text-library-ink">Module Index</h2>
          <span className="font-label-mono text-label-mono text-quiet-ink">
            {visibleCards.length} SERVICES{isPatron ? ' AVAILABLE' : ''}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleCards.map((card) => {
            const Icon = card.icon;
            const label = isPatron && card.patronTitle ? card.patronTitle : card.title;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex items-center justify-between gap-4 rounded-xl border border-quiet-border bg-warm-surface p-5 transition-colors duration-150 hover:border-strong-border hover:bg-pure-surface active:translate-y-px"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-quiet-border bg-surface-container text-burnt-sienna">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-section-title text-section-title text-library-ink">
                        {label}
                      </span>
                      <span className="font-label-mono text-label-mono lowercase text-quiet-ink">
                        {card.service}
                      </span>
                    </div>
                    <p className="mt-1 font-body text-body text-quiet-ink">
                      {isPatron && card.title === 'Circulation'
                        ? 'Reserve a book and join the hold queue'
                        : isPatron && card.title === 'Fines & Payments'
                          ? 'Review fines and pay in sandbox'
                          : isPatron && card.title === 'Notifications'
                            ? 'Overdue, payment, and welcome notices'
                            : card.description}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="h-[18px] w-[18px] shrink-0 text-quiet-ink transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-burnt-sienna"
                  strokeWidth={1.8}
                />
              </Link>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
