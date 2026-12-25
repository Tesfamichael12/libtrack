'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { BookMarked, RotateCcw, Undo2 } from 'lucide-react';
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
import { formatShortDate } from '@/lib/format';
import type { Book, Loan, PatronProfile, Reservation, ReservationStatus } from '@/lib/types';

export default function CirculationPage() {
  const { token, user } = useAuth();
  const staff = user?.role === 'LIBRARIAN' || user?.role === 'ADMIN';

  const [loans, setLoans] = useState<Loan[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [patrons, setPatrons] = useState<PatronProfile[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const [loanFilter, setLoanFilter] = useState('');
  const [borrowForm, setBorrowForm] = useState({ patronId: '', copyId: '', dueDays: '14' });
  const [reservationForm, setReservationForm] = useState({ bookId: '', patronId: '' });

  async function loadData() {
    if (!token || !staff) return;
    setLoadingData(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (loanFilter) params.set('status', loanFilter);
      const [loanData, reservationData, bookData, patronData] = await Promise.all([
        apiRequest<Loan[]>(`/loans${params.toString() ? `?${params.toString()}` : ''}`, { token }),
        apiRequest<Reservation[]>('/reservations', { token }).catch(() => [] as Reservation[]),
        apiRequest<Book[]>('/books', { token }).catch(() => [] as Book[]),
        apiRequest<PatronProfile[]>('/patrons', { token }).catch(() => [] as PatronProfile[]),
      ]);
      setLoans(loanData);
      setReservations(reservationData);
      setBooks(bookData);
      setPatrons(patronData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load circulation data.');
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    if (token && staff) void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, staff]);

  async function runAction(action: () => Promise<unknown>, successMessage: string) {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
      setSuccess(successMessage);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleBorrow(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    await runAction(
      () =>
        apiRequest('/loans', {
          method: 'POST',
          token,
          body: {
            patronId: borrowForm.patronId.trim(),
            copyId: borrowForm.copyId.trim(),
            dueDays: Number(borrowForm.dueDays) || 14,
          },
        }),
      'Book copy checked out.',
    );
    setBorrowForm({ patronId: '', copyId: '', dueDays: '14' });
  }

  async function handleReservation(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await apiRequest('/reservations', {
        method: 'POST',
        token,
        body: {
          bookId: reservationForm.bookId.trim(),
          patronId: staff ? reservationForm.patronId.trim() || undefined : undefined,
        },
      });
      setSuccess('Reservation created.');
      setReservationForm({ bookId: '', patronId: '' });
      if (staff) await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create reservation.');
    } finally {
      setBusy(false);
    }
  }

  async function returnLoan(id: string) {
    if (!token) return;
    await runAction(
      () => apiRequest(`/loans/${id}/return`, { method: 'POST', token }),
      'Loan returned and copy restored to available.',
    );
  }

  async function renewLoan(id: string) {
    if (!token) return;
    await runAction(
      () => apiRequest(`/loans/${id}/renew`, { method: 'POST', token }),
      'Loan renewed.',
    );
  }

  async function updateReservation(id: string, action: 'ready' | 'cancel') {
    if (!token) return;
    await runAction(
      () => apiRequest(`/reservations/${id}/${action}`, { method: 'PATCH', token }),
      action === 'ready' ? 'Reservation marked ready for pickup.' : 'Reservation cancelled.',
    );
  }

  function copyInfo(copyId: string): { barcode: string; title: string } {
    for (const book of books) {
      const copy = book.copies?.find((item) => item.id === copyId);
      if (copy) return { barcode: copy.barcode, title: book.title };
    }
    return { barcode: `${copyId.slice(0, 8)}…`, title: 'Physical copy' };
  }

  function patronLabel(patronId: string): { name: string; membership: string } {
    const patron = patrons.find((item) => item.id === patronId);
    if (patron) return { name: patron.fullName, membership: patron.membershipNumber };
    return { name: `${patronId.slice(0, 8)}…`, membership: 'Patron record' };
  }

  function bookTitle(bookId: string): string {
    return books.find((book) => book.id === bookId)?.title ?? `${bookId.slice(0, 8)}…`;
  }

  if (!staff) {
    return (
      <AppShell title="Circulation">
        <PageHeader
          eyebrow="CIRCULATION · CIRCULATION-SERVICE"
          title="Circulation & holds"
          subtitle="Reserve a book from the LibTrack catalog."
          aside={<span className="font-label-mono text-label-mono text-quiet-ink">PATRON VIEW</span>}
        />
        {error ? <Alert kind="error">{error}</Alert> : null}
        {success ? <Alert kind="success">{success}</Alert> : null}

        <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 shadow-[0_10px_28px_rgba(18,33,27,0.04)] lg:col-span-7">
            <div className="mb-5 flex items-center justify-between border-b border-quiet-border pb-4">
              <h2 className="font-section-title text-section-title text-library-ink">
                Reserve a book
              </h2>
              <span className="font-label-mono text-label-mono text-quiet-ink">HOLD REQUEST</span>
            </div>
            <form className="space-y-4" onSubmit={handleReservation}>
              <Field label="Book ID" hint="Copy a book UUID from the catalog or ask library staff.">
                <Input
                  required
                  value={reservationForm.bookId}
                  onChange={(event) =>
                    setReservationForm({ ...reservationForm, bookId: event.target.value })
                  }
                  placeholder="e.g. 00000000-0000-4000-8000-000000000023"
                />
              </Field>
              <Button type="submit" disabled={busy}>
                <BookMarked className="h-4 w-4" strokeWidth={2} />
                {busy ? 'Reserving…' : 'Place reservation'}
              </Button>
            </form>
            <p className="mt-6 border-t border-quiet-border pt-4 font-body text-body text-quiet-ink">
              Holds join the queue in request order. You will be notified when a copy is READY for
              pickup.
            </p>
          </div>

          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-quiet-border bg-warm-surface p-6">
              <div className="mb-4 flex items-center justify-between border-b border-quiet-border pb-4">
                <h2 className="font-section-title text-section-title text-library-ink">
                  How holds work
                </h2>
                <span className="font-label-mono text-label-mono text-burnt-sienna">FIFO QUEUE</span>
              </div>
              <div className="divide-y divide-quiet-border">
                {[
                  'Reserve any title from the catalog',
                  'Your queue position is assigned automatically',
                  'Pick up within the pickup window once READY',
                ].map((step, index) => (
                  <div key={step} className="flex gap-4 py-4">
                    <span className="shrink-0 font-label-mono text-label-mono text-burnt-sienna">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="font-body text-body text-library-ink">{step}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-pine-mist bg-pine-mist/80 p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-quiet-border bg-warm-surface text-pine-night">
                  <BookMarked className="h-[18px] w-[18px]" strokeWidth={1.8} />
                </span>
                <div>
                  <h2 className="font-section-title text-section-title text-library-ink">
                    No active holds
                  </h2>
                  <p className="mt-1 font-body text-body text-quiet-ink">
                    Reservations you place will appear in your notifications and at the circulation
                    desk.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </section>
      </AppShell>
    );
  }

  const activeLoans = loans.filter((loan) => loan.status !== 'RETURNED');
  const overdueLoans = activeLoans.filter((loan) => loan.overdueDays > 0);
  const activeReservations = reservations.filter(
    (reservation) => reservation.status === 'PENDING' || reservation.status === 'READY',
  );

  return (
    <AppShell title="Circulation">
      <PageHeader
        eyebrow="CIRCULATION · CIRCULATION-SERVICE"
        title="Circulation & holds"
        subtitle="Issue loans, process returns/renewals, and manage reservations."
        aside={
          <span className="font-label-mono text-label-mono text-quiet-ink">
            STAFF VIEW · LIBRARIAN / ADMIN
          </span>
        }
      />

      {error ? <Alert kind="error">{error}</Alert> : null}
      {success ? <Alert kind="success">{success}</Alert> : null}

      <div className="border-y border-quiet-border py-3 font-label-mono text-label-mono text-quiet-ink">
        {activeLoans.length} ACTIVE LOANS · {overdueLoans.length} OVERDUE ·{' '}
        {activeReservations.length} ACTIVE HOLD{activeReservations.length === 1 ? '' : 'S'}
      </div>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between border-b border-quiet-border pb-4">
            <h2 className="font-section-title text-section-title text-library-ink">Borrow copy</h2>
            <span className="font-label-mono text-label-mono text-quiet-ink">LOAN ISSUE</span>
          </div>
          <form className="space-y-4" onSubmit={handleBorrow}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Patron ID" hint="Enter the patron UUID from the directory.">
                <Input
                  required
                  value={borrowForm.patronId}
                  onChange={(event) =>
                    setBorrowForm({ ...borrowForm, patronId: event.target.value })
                  }
                  placeholder="e.g. 00000000-0000-4000-8000-000000000011"
                />
              </Field>
              <Field label="Copy ID" hint="Barcode-linked physical copy UUID.">
                <Input
                  required
                  value={borrowForm.copyId}
                  onChange={(event) => setBorrowForm({ ...borrowForm, copyId: event.target.value })}
                  placeholder="e.g. 00000000-0000-4000-8000-000000000031"
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
              <Field label="Due days">
                <Input
                  type="number"
                  min={1}
                  max={60}
                  value={borrowForm.dueDays}
                  onChange={(event) =>
                    setBorrowForm({ ...borrowForm, dueDays: event.target.value })
                  }
                  className="sm:max-w-[180px]"
                />
              </Field>
              <Button type="submit" disabled={busy} className="sm:justify-self-start">
                <BookMarked className="h-4 w-4" strokeWidth={2} />
                {busy ? 'Saving…' : 'Borrow copy'}
              </Button>
            </div>
          </form>
        </div>

        <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 lg:col-span-5">
          <div className="mb-5 flex items-center justify-between border-b border-quiet-border pb-4">
            <h2 className="font-section-title text-section-title text-library-ink">
              Create reservation
            </h2>
            <span className="font-label-mono text-label-mono text-quiet-ink">HOLD QUEUE</span>
          </div>
          <form className="space-y-4" onSubmit={handleReservation}>
            <Field label="Patron ID">
              <Input
                required
                value={reservationForm.patronId}
                onChange={(event) =>
                  setReservationForm({ ...reservationForm, patronId: event.target.value })
                }
                placeholder="e.g. 00000000-0000-4000-8000-000000000012"
              />
            </Field>
            <Field label="Book ID" hint="Places the patron at the next available queue position.">
              <Input
                required
                value={reservationForm.bookId}
                onChange={(event) =>
                  setReservationForm({ ...reservationForm, bookId: event.target.value })
                }
                placeholder="e.g. 00000000-0000-4000-8000-000000000023"
              />
            </Field>
            <Button
              type="submit"
              variant="secondary"
              disabled={busy}
              className="border-pine-night text-pine-night hover:bg-pine-night hover:text-warm-surface"
            >
              <BookMarked className="h-4 w-4" strokeWidth={2} />
              {busy ? 'Saving…' : 'Create reservation'}
            </Button>
          </form>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h2 className="font-section-title text-section-title text-library-ink">Loans</h2>
            <span className="font-label-mono text-label-mono text-quiet-ink">
              {loans.length} RECORDS
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Select
              aria-label="Filter loans by status"
              value={loanFilter}
              onChange={(event) => setLoanFilter(event.target.value)}
              className="w-44"
            >
              <option value="">All statuses</option>
              <option value="CHECKED_OUT">CHECKED_OUT</option>
              <option value="RENEWED">RENEWED</option>
              <option value="RETURNED">RETURNED</option>
              <option value="OVERDUE">OVERDUE</option>
            </Select>
            <Button variant="secondary" onClick={() => void loadData()}>
              <RotateCcw className="h-4 w-4" strokeWidth={2} />
              Refresh
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-quiet-border bg-warm-surface">
          {loadingData ? (
            <div className="px-5 py-6 font-label-mono text-label-mono text-quiet-ink">
              LOADING LOANS…
            </div>
          ) : loans.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No loans found"
                description="Borrow a copy using the form above."
              />
            </div>
          ) : (
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead className="border-b border-quiet-border bg-surface-container-low font-label-mono text-label-mono text-quiet-ink">
                <tr>
                  <th className="px-5 py-3.5 font-medium">COPY</th>
                  <th className="px-5 py-3.5 font-medium">PATRON</th>
                  <th className="px-5 py-3.5 font-medium">DUE</th>
                  <th className="px-5 py-3.5 font-medium">STATUS</th>
                  <th className="px-5 py-3.5 text-right font-medium">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-quiet-border font-body text-body">
                {loans.map((loan) => {
                  const copy = copyInfo(loan.copyId);
                  const patron = patronLabel(loan.patronId);
                  const late = loan.overdueDays > 0 && loan.status !== 'RETURNED';
                  return (
                    <tr key={loan.id} className="align-middle transition-colors duration-150 hover:bg-pure-surface">
                      <td className="px-5 py-4">
                        <p className="font-label-mono text-label-mono text-library-ink">
                          {copy.barcode}
                        </p>
                        <p className="mt-1 font-body text-sm text-quiet-ink">{copy.title}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-body text-body text-library-ink">{patron.name}</p>
                        <p className="mt-1 font-label-mono text-label-mono text-quiet-ink">
                          {patron.membership}
                        </p>
                      </td>
                      <td className={`px-5 py-4 font-label-mono text-label-mono ${late ? 'text-burnt-sienna' : 'text-quiet-ink'}`}>
                        {loan.status === 'RETURNED' && loan.returnedAt
                          ? `RETURNED ${formatShortDate(loan.returnedAt)}`
                          : `DUE ${formatShortDate(loan.dueAt)}${late ? ` · ${loan.overdueDays}d late` : ''}`}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={loan.status} />
                        {late ? (
                          <p className="mt-1 font-label-mono text-label-mono text-burnt-sienna">
                            {loan.overdueDays}d late
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          {loan.status !== 'RETURNED' ? (
                            <>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled={busy}
                                onClick={() => void returnLoan(loan.id)}
                              >
                                <Undo2 className="h-3.5 w-3.5" strokeWidth={2} />
                                Return
                              </Button>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled={busy}
                                onClick={() => void renewLoan(loan.id)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                                Renew
                              </Button>
                            </>
                          ) : (
                            <span className="font-label-mono text-label-mono text-quiet-ink">
                              Closed
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline gap-3">
          <h2 className="font-section-title text-section-title text-library-ink">Reservations</h2>
          <span className="font-label-mono text-label-mono text-quiet-ink">
            {reservations.length} {reservations.length === 1 ? 'RECORD' : 'RECORDS'}
          </span>
        </div>
        <div className="overflow-x-auto rounded-xl border border-quiet-border bg-warm-surface">
          {loadingData ? (
            <div className="px-5 py-6 font-label-mono text-label-mono text-quiet-ink">
              LOADING RESERVATIONS…
            </div>
          ) : reservations.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No reservations found" />
            </div>
          ) : (
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead className="border-b border-quiet-border bg-surface-container-low font-label-mono text-label-mono text-quiet-ink">
                <tr>
                  <th className="px-5 py-3.5 font-medium">BOOK</th>
                  <th className="px-5 py-3.5 font-medium">PATRON</th>
                  <th className="px-5 py-3.5 font-medium">QUEUE</th>
                  <th className="px-5 py-3.5 font-medium">STATUS</th>
                  <th className="px-5 py-3.5 text-right font-medium">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-quiet-border font-body text-body">
                {reservations.map((reservation) => {
                  const patron = patronLabel(reservation.patronId);
                  const open = (['PENDING', 'READY'] as ReservationStatus[]).includes(
                    reservation.status as ReservationStatus,
                  );
                  return (
                    <tr key={reservation.id} className="align-middle transition-colors duration-150 hover:bg-pure-surface">
                      <td className="px-5 py-4">
                        <p className="font-body text-body font-medium text-library-ink">
                          {bookTitle(reservation.bookId)}
                        </p>
                        <p className="mt-1 font-label-mono text-label-mono text-quiet-ink">
                          Seeded hold
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-body text-body text-library-ink">{patron.name}</p>
                        <p className="mt-1 font-label-mono text-label-mono text-quiet-ink">
                          {patron.membership}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-body text-body text-library-ink">
                        {reservation.queuePosition ?? '—'}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={reservation.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          {open ? (
                            <>
                              {reservation.status === 'PENDING' ? (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => void updateReservation(reservation.id, 'ready')}
                                >
                                  Mark ready
                                </Button>
                              ) : null}
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                disabled={busy}
                                onClick={() => void updateReservation(reservation.id, 'cancel')}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <span className="font-label-mono text-label-mono text-quiet-ink">
                              Closed
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </AppShell>
  );
}
