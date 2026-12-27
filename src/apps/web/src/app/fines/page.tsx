'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CreditCard, HandCoins, RotateCcw } from 'lucide-react';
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
import { formatCurrency, formatShortDate } from '@/lib/format';
import type { Fine, FineReportRow, Payment } from '@/lib/types';

export default function FinesPage() {
  const { token, user } = useAuth();
  const staff = user?.role === 'LIBRARIAN' || user?.role === 'ADMIN';

  const [fines, setFines] = useState<Fine[]>([]);
  const [reportFines, setReportFines] = useState<FineReportRow[]>([]);
  const [lastPaymentReference, setLastPaymentReference] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [assessForm, setAssessForm] = useState({
    loanId: '',
    patronId: '',
    overdueDays: '1',
    reason: '',
  });

  async function loadFines() {
    if (!token) return;
    setError('');
    setLoading(true);
    try {
      if (staff) {
        const params = new URLSearchParams();
        if (statusFilter) params.set('status', statusFilter);
        const [data, reportData] = await Promise.all([
          apiRequest<Fine[]>(
            `/fines${params.toString() ? `?${params.toString()}` : ''}`,
            { token },
          ),
          apiRequest<FineReportRow[]>('/reports/fines', { token }).catch(
            () => [] as FineReportRow[],
          ),
        ]);
        setFines(data);
        setReportFines(reportData);
      } else {
        const data = await apiRequest<Fine[]>('/fines/me', { token });
        setFines(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load fines.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) void loadFines();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, staff]);

  async function handleAssess(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const fine = await apiRequest<Fine>('/fines/assess', {
        method: 'POST',
        token,
        body: {
          loanId: assessForm.loanId.trim(),
          patronId: assessForm.patronId.trim(),
          overdueDays: Number(assessForm.overdueDays),
          reason: assessForm.reason.trim() || undefined,
        },
      });
      setSuccess(`Fine assessed: ${formatCurrency(fine.amount)}.`);
      setAssessForm({ loanId: '', patronId: '', overdueDays: '1', reason: '' });
      await loadFines();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assess fine.');
    } finally {
      setBusy(false);
    }
  }

  async function waiveFine(id: string) {
    if (!token) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/fines/${id}/waive`, { method: 'POST', token });
      setSuccess('Fine waived.');
      await loadFines();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to waive fine.');
    } finally {
      setBusy(false);
    }
  }

  async function payFine(fineId: string) {
    if (!token) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const payment = await apiRequest<Payment>('/payments/initiate', {
        method: 'POST',
        token,
        body: { fineId },
      });
      const confirmation = await apiRequest<{ payment: Payment; fine: Fine }>(
        `/payments/${encodeURIComponent(payment.reference)}/confirm`,
        { method: 'POST', token },
      );
      setLastPaymentReference(confirmation.payment.reference);
      setSuccess(
        `Sandbox payment ${confirmation.payment.reference} succeeded for ${formatCurrency(
          confirmation.payment.amount,
        )}.`,
      );
      await loadFines();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed.');
    } finally {
      setBusy(false);
    }
  }

  const pendingFines = fines.filter((fine) => fine.status === 'PENDING');
  const paidFines = fines.filter((fine) => fine.status === 'PAID');
  const outstanding = pendingFines.reduce((sum, fine) => sum + Number(fine.amount), 0);
  const collected = paidFines.reduce((sum, fine) => sum + Number(fine.amount), 0);
  const latestPayment =
    reportFines.find((fine) => !!fine.paymentReference) ??
    (paidFines.length
      ? {
          fineId: paidFines[0].id,
          amount: paidFines[0].amount,
          status: paidFines[0].status,
          paymentReference: lastPaymentReference || null,
          patronName: 'Patron payment',
        }
      : null);

  function patronForFine(fineId: string): { name: string; email: string } {
    const row = reportFines.find((item) => item.fineId === fineId);
    if (row) return { name: row.patronName, email: row.patronEmail };
    return { name: 'Patron', email: '—' };
  }

  if (!staff) {
    return (
      <AppShell title="Fines & Sandbox Payments">
        <PageHeader
          eyebrow="FINES · FINE-SERVICE"
          title="My fines"
          subtitle="Review fines and complete a deterministic sandbox payment."
          aside={
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-label-mono text-label-mono text-quiet-ink">
                SANDBOX ONLY · NO REAL FUNDS
              </span>
              <Button variant="secondary" onClick={() => void loadFines()}>
                <RotateCcw className="h-4 w-4" strokeWidth={2} />
                Refresh
              </Button>
            </div>
          }
        />
        {error ? <Alert kind="error">{error}</Alert> : null}
        {success ? <Alert kind="success">{success}</Alert> : null}

        <div className="border-y border-quiet-border py-3 font-label-mono text-label-mono text-quiet-ink">
          {pendingFines.length} PENDING FINE{pendingFines.length === 1 ? '' : 'S'} ·{' '}
          {formatCurrency(outstanding)} OUTSTANDING · {paidFines.length} PAID
        </div>

        <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-section-title text-section-title text-library-ink">Fines</h2>
              <span className="font-label-mono text-label-mono text-quiet-ink">
                {fines.length} {fines.length === 1 ? 'RECORD' : 'RECORDS'}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-quiet-border bg-warm-surface">
              {loading ? (
                <div className="px-5 py-6 font-label-mono text-label-mono text-quiet-ink">
                  LOADING FINES…
                </div>
              ) : fines.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No fines found"
                    description="Fines appear here after overdue returns are assessed."
                  />
                </div>
              ) : (
                <table className="w-full min-w-[560px] border-collapse text-left">
                  <thead className="border-b border-quiet-border bg-surface-container-low font-label-mono text-label-mono text-quiet-ink">
                    <tr>
                      <th className="px-4 py-3.5 font-medium">AMOUNT</th>
                      <th className="px-4 py-3.5 font-medium">REASON</th>
                      <th className="px-4 py-3.5 font-medium">ASSESSED</th>
                      <th className="px-4 py-3.5 font-medium">STATUS</th>
                      <th className="px-4 py-3.5 text-right font-medium">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-quiet-border font-body text-body">
                    {fines.map((fine) => (
                      <tr key={fine.id} className="align-middle hover:bg-pure-surface">
                        <td className="whitespace-nowrap px-4 py-4 font-semibold text-library-ink">
                          {formatCurrency(fine.amount)}
                        </td>
                        <td className="px-4 py-4 text-quiet-ink">{fine.reason}</td>
                        <td className="whitespace-nowrap px-4 py-4 font-label-mono text-label-mono text-quiet-ink">
                          {formatShortDate(fine.assessedAt)}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={fine.status} />
                        </td>
                        <td className="px-4 py-4 text-right">
                          {fine.status === 'PENDING' ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() => void payFine(fine.id)}
                              className="whitespace-nowrap"
                            >
                              <CreditCard className="h-3.5 w-3.5" strokeWidth={2} />
                              Pay sandbox
                            </Button>
                          ) : (
                            <span className="font-label-mono text-label-mono text-quiet-ink">
                              Closed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <p className="border-t border-quiet-border pt-4 font-body text-body text-quiet-ink">
              Payments are simulated end-to-end. No card details are collected and no real funds
              move.
            </p>
          </div>

          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
              <p className="font-label-mono text-label-mono text-quiet-ink">HOW IT WORKS</p>
              <h2 className="mt-1 font-section-title text-section-title text-library-ink">
                Sandbox settlement
              </h2>
              <div className="mt-4 divide-y divide-quiet-border border-t border-quiet-border">
                {[
                  'Review your pending fine',
                  'Choose Pay sandbox',
                  'Receive a mock reference and receipt in Notifications',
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

            <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
              <h2 className="border-b border-quiet-border pb-4 font-section-title text-section-title text-library-ink">
                Payment history
              </h2>
              {paidFines.length === 0 ? (
                <div className="pt-4">
                  <p className="font-body text-body font-medium text-library-ink">
                    No paid fines yet
                  </p>
                  <p className="mt-1 font-body text-body text-quiet-ink">
                    Completed sandbox payments will appear here with their mock reference.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-quiet-border">
                  {paidFines.map((fine) => (
                    <div key={fine.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-body text-sm text-library-ink">{fine.reason}</p>
                        <p className="mt-0.5 font-label-mono text-label-mono text-quiet-ink">
                          {formatShortDate(fine.paidAt)} · {lastPaymentReference || 'sandbox'}
                        </p>
                      </div>
                      <span className="font-label-mono text-label-mono text-success-pine">
                        {formatCurrency(fine.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <p className="font-label-mono text-label-mono text-quiet-ink">
              Synthetic data only — no real personal or payment data.
            </p>
          </aside>
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell title="Fines & Sandbox Payments">
      <PageHeader
        eyebrow="FINES · FINE-SERVICE"
        title="Fines & payments"
        subtitle="Assess overdue fines, waive penalties, and monitor sandbox payments."
        aside={
          <span className="font-label-mono text-label-mono text-quiet-ink">
            SANDBOX ONLY · NO REAL FUNDS
          </span>
        }
      />

      {error ? <Alert kind="error">{error}</Alert> : null}
      {success ? <Alert kind="success">{success}</Alert> : null}

      <div className="border-y border-quiet-border py-3 font-label-mono text-label-mono text-quiet-ink">
        {fines.length} FINES ASSESSED · {pendingFines.length} PENDING · {paidFines.length} PAID ·{' '}
        {formatCurrency(outstanding)} OUTSTANDING
      </div>

      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between border-b border-quiet-border pb-4">
            <h2 className="font-section-title text-section-title text-library-ink">
              Assess overdue fine
            </h2>
            <span className="font-label-mono text-label-mono text-quiet-ink">
              MANUAL ASSESSMENT
            </span>
          </div>
          <form className="space-y-4" onSubmit={handleAssess}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Loan ID (UUID)">
                <Input
                  required
                  value={assessForm.loanId}
                  onChange={(event) =>
                    setAssessForm({ ...assessForm, loanId: event.target.value })
                  }
                  placeholder="e.g. 00000000-0000-4000-8000-000000000041"
                />
              </Field>
              <Field label="Patron ID (UUID)">
                <Input
                  required
                  value={assessForm.patronId}
                  onChange={(event) =>
                    setAssessForm({ ...assessForm, patronId: event.target.value })
                  }
                  placeholder="e.g. 00000000-0000-4000-8000-000000000011"
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Overdue days">
                <Input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={assessForm.overdueDays}
                  onChange={(event) =>
                    setAssessForm({ ...assessForm, overdueDays: event.target.value })
                  }
                />
              </Field>
              <Field label="Reason">
                <Input
                  value={assessForm.reason}
                  onChange={(event) =>
                    setAssessForm({ ...assessForm, reason: event.target.value })
                  }
                  placeholder="Overdue fine"
                />
              </Field>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-quiet-border pt-4">
              <p className="font-body text-sm text-quiet-ink">
                Rate: 10.00 ETB per overdue day · sandbox calculation only.
              </p>
              <Button type="submit" disabled={busy}>
                <HandCoins className="h-4 w-4" strokeWidth={2} />
                {busy ? 'Saving…' : 'Assess'}
              </Button>
            </div>
          </form>
        </div>

        <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between border-b border-quiet-border pb-4">
            <h2 className="font-section-title text-section-title text-library-ink">
              Sandbox ledger
            </h2>
            <span className="font-label-mono text-label-mono text-quiet-ink">SUMMARY</span>
          </div>
          <div className="divide-y divide-quiet-border">
            <div className="flex items-start justify-between gap-4 pb-4">
              <div>
                <p className="font-body text-body font-medium text-library-ink">
                  Outstanding · {formatCurrency(outstanding)}
                </p>
                <p className="mt-1 font-body text-sm text-quiet-ink">
                  {pendingFines.length} pending fine{pendingFines.length === 1 ? '' : 's'}
                </p>
              </div>
              <span className="font-label-mono text-label-mono text-warning-ochre">PENDING</span>
            </div>
            <div className="flex items-start justify-between gap-4 py-4">
              <div>
                <p className="font-body text-body font-medium text-library-ink">
                  Collected · {formatCurrency(collected)}
                </p>
                <p className="mt-1 font-body text-sm text-quiet-ink">
                  {paidFines.length} paid
                </p>
              </div>
              <span className="font-label-mono text-label-mono text-success-pine">SETTLED</span>
            </div>
            <div className="flex items-start justify-between gap-4 py-4">
              <div className="min-w-0">
                <p className="truncate font-body text-body font-medium text-library-ink">
                  Latest payment ·{' '}
                  {latestPayment?.paymentReference
                    ? latestPayment.paymentReference
                    : 'No payment yet'}
                </p>
                <p className="mt-1 font-label-mono text-label-mono text-quiet-ink">
                  {latestPayment
                    ? `${formatCurrency(latestPayment.amount)} · sandbox · SUCCESS`
                    : 'Recorded after a sandbox settlement'}
                </p>
              </div>
              {latestPayment ? <StatusBadge status="SUCCESS" /> : null}
            </div>
          </div>
          <p className="mt-4 border-t border-quiet-border pt-4 font-body text-sm text-quiet-ink">
            No card details are collected; settlements use the configured sandbox provider (mock
            default or Stripe test mode). No real money moves.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h2 className="font-section-title text-section-title text-library-ink">Fines</h2>
            <span className="font-label-mono text-label-mono text-quiet-ink">
              {fines.length} RECORDS
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter fines by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-44"
            >
              <option value="">All statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="PAID">PAID</option>
              <option value="WAIVED">WAIVED</option>
            </Select>
            <Button variant="secondary" onClick={() => void loadFines()}>
              <RotateCcw className="h-4 w-4" strokeWidth={2} />
              Refresh
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-quiet-border bg-warm-surface">
          {loading ? (
            <div className="px-5 py-6 font-label-mono text-label-mono text-quiet-ink">
              LOADING FINES…
            </div>
          ) : fines.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No fines found"
                description="Fines appear here after overdue returns are assessed."
              />
            </div>
          ) : (
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead className="border-b border-quiet-border bg-surface-container-low font-label-mono text-label-mono text-quiet-ink">
                <tr>
                  <th className="px-4 py-3.5 font-medium">PATRON</th>
                  <th className="px-4 py-3.5 font-medium">AMOUNT</th>
                  <th className="px-4 py-3.5 font-medium">REASON</th>
                  <th className="px-4 py-3.5 font-medium">ASSESSED</th>
                  <th className="px-4 py-3.5 font-medium">STATUS</th>
                  <th className="px-4 py-3.5 text-right font-medium">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-quiet-border font-body text-body">
                {fines.map((fine) => {
                  const patron = patronForFine(fine.id);
                  const reportRow = reportFines.find((item) => item.fineId === fine.id);
                  return (
                    <tr key={fine.id} className="align-middle hover:bg-pure-surface">
                      <td className="px-4 py-4">
                        <p className="font-body text-body font-semibold text-library-ink">
                          {patron.name}
                        </p>
                        <p className="mt-0.5 font-body text-sm text-quiet-ink">{patron.email}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-library-ink">
                        {formatCurrency(fine.amount)}
                      </td>
                      <td className="px-4 py-4 text-quiet-ink">{fine.reason}</td>
                      <td className="whitespace-nowrap px-4 py-4 font-label-mono text-label-mono text-quiet-ink">
                        {formatShortDate(fine.assessedAt)}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={fine.status} />
                      </td>
                      <td className="px-4 py-4 text-right">
                        {fine.status === 'PENDING' ? (
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() => void payFine(fine.id)}
                            >
                              <CreditCard className="h-3.5 w-3.5" strokeWidth={2} />
                              Pay sandbox
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={busy}
                              onClick={() => void waiveFine(fine.id)}
                            >
                              Waive
                            </Button>
                          </div>
                        ) : (
                          <div>
                            <span className="font-label-mono text-label-mono text-quiet-ink">
                              Closed
                            </span>
                            {reportRow?.paymentReference ? (
                              <p className="mt-1 font-label-mono text-label-mono text-quiet-ink">
                                {reportRow.paymentReference}
                              </p>
                            ) : null}
                          </div>
                        )}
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
