'use client';

import { useEffect, useState } from 'react';
import { Download, FileBarChart, RotateCcw } from 'lucide-react';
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
import { formatCurrency, formatDateTime, formatShortDate } from '@/lib/format';
import type { FineReportRow, LoanReportRow, ReportOverview } from '@/lib/types';

export default function ReportsPage() {
  const { token, user } = useAuth();
  const staff = user?.role === 'LIBRARIAN' || user?.role === 'ADMIN';

  const [overview, setOverview] = useState<ReportOverview | null>(null);
  const [loans, setLoans] = useState<LoanReportRow[]>([]);
  const [fines, setFines] = useState<FineReportRow[]>([]);
  const [loanStatus, setLoanStatus] = useState('');
  const [fineStatus, setFineStatus] = useState('');
  const [patronId, setPatronId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportReportType, setExportReportType] = useState<'overview' | 'loans' | 'fines'>(
    'overview',
  );
  const [exportFormat, setExportFormat] = useState<'csv' | 'pdf' | 'xlsx'>('csv');

  async function loadReports() {
    if (!token || !staff) return;
    setLoading(true);
    setError('');
    try {
      const loanParams = new URLSearchParams();
      const fineParams = new URLSearchParams();
      if (loanStatus) loanParams.set('status', loanStatus);
      if (fineStatus) fineParams.set('status', fineStatus);
      if (patronId.trim()) {
        loanParams.set('patronId', patronId.trim());
        fineParams.set('patronId', patronId.trim());
      }

      const [overviewData, loanData, fineData] = await Promise.all([
        apiRequest<ReportOverview>('/reports/overview', { token }),
        apiRequest<LoanReportRow[]>(
          `/reports/loans${loanParams.toString() ? `?${loanParams.toString()}` : ''}`,
          { token },
        ),
        apiRequest<FineReportRow[]>(
          `/reports/fines${fineParams.toString() ? `?${fineParams.toString()}` : ''}`,
          { token },
        ),
      ]);
      setOverview(overviewData);
      setLoans(loanData);
      setFines(fineData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token && staff) void loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, staff]);

  async function exportReport() {
    if (!token) return;
    setExporting(true);
    setError('');
    try {
      const params = new URLSearchParams({ report: exportReportType, format: exportFormat });
      if (exportReportType === 'loans' && loanStatus) params.set('status', loanStatus);
      if (exportReportType === 'fines' && fineStatus) params.set('status', fineStatus);
      if (patronId.trim() && exportReportType !== 'overview') params.set('patronId', patronId.trim());

      const response = await fetch(`/api/reports/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        let message = `Export failed (${response.status})`;
        try {
          const body = (await response.json()) as { message?: string | string[] };
          if (Array.isArray(body.message)) message = body.message.join('; ');
          else if (body.message) message = body.message;
        } catch {
          // keep generic message
        }
        throw new Error(message);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `libtrack-${exportReportType}-report.${exportFormat}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export report.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <AppShell title="Reports">
      <PageHeader
        eyebrow="REPORTS · REPORT-SERVICE"
        title="Membership & fee reports"
        subtitle="Role-restricted operational overview, loan and fine reports, and export."
        aside={
          <>
            <span className="font-label-mono text-label-mono text-quiet-ink">
              LIBRARIAN / ADMIN ONLY
            </span>
            <Button
              variant="secondary"
              disabled={loading || !staff}
              onClick={() => void loadReports()}
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2} />
              Refresh
            </Button>
          </>
        }
      />

      {error ? <Alert kind="error">{error}</Alert> : null}

      {!staff ? (
        <EmptyState
          title="Reports are restricted"
          description="Only LIBRARIAN and ADMIN accounts can access report data."
        />
      ) : (
        <>
          <div className="border-y border-quiet-border py-3 font-label-mono text-label-mono text-quiet-ink">
            {overview
              ? `GENERATED ${formatDateTime(overview.generatedAt)}`
              : 'LOADING REPORT SNAPSHOT…'}
          </div>

          <section className="rounded-xl border border-quiet-border bg-warm-surface p-6">
            <form
              className="grid grid-cols-1 items-end gap-4 md:grid-cols-12"
              onSubmit={(event) => {
                event.preventDefault();
                void loadReports();
              }}
            >
              <div className="md:col-span-4">
                <Field label="Patron ID filter" hint="Applies to both loan and fine reports.">
                  <Input
                    value={patronId}
                    onChange={(event) => setPatronId(event.target.value)}
                    placeholder="UUID (optional)"
                  />
                </Field>
              </div>
              <div className="md:col-span-3">
                <Field label="Loan status">
                  <Select
                    value={loanStatus}
                    onChange={(event) => setLoanStatus(event.target.value)}
                  >
                    <option value="">All loan statuses</option>
                    <option value="CHECKED_OUT">CHECKED_OUT</option>
                    <option value="RENEWED">RENEWED</option>
                    <option value="RETURNED">RETURNED</option>
                    <option value="OVERDUE">OVERDUE</option>
                  </Select>
                </Field>
              </div>
              <div className="md:col-span-3">
                <Field label="Fine status">
                  <Select
                    value={fineStatus}
                    onChange={(event) => setFineStatus(event.target.value)}
                  >
                    <option value="">All fine statuses</option>
                    <option value="PENDING">PENDING</option>
                    <option value="PAID">PAID</option>
                    <option value="WAIVED">WAIVED</option>
                  </Select>
                </Field>
              </div>
              <div className="md:col-span-2">
                <Button type="submit" className="w-full" disabled={loading}>
                  Apply filters
                </Button>
              </div>
            </form>
          </section>

          {loading ? (
            <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 font-label-mono text-label-mono text-quiet-ink">
              LOADING REPORTS…
            </div>
          ) : overview ? (
            <>
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 shadow-[0_10px_28px_rgba(18,33,27,0.04)] lg:col-span-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-label-mono text-label-mono text-quiet-ink">
                      COLLECTED FINES
                    </span>
                    <StatusBadge status="SUCCESS" />
                  </div>
                  <p className="mt-4 font-page-title text-page-title text-library-ink">
                    {formatCurrency(overview.collectedFineAmount)}
                  </p>
                  <div className="mt-4 border-t border-quiet-border pt-4 font-body text-body text-quiet-ink">
                    {formatCurrency(overview.unpaidFineAmount)} unpaid · {overview.unpaidFines}{' '}
                    pending fine{overview.unpaidFines === 1 ? '' : 's'}
                  </div>
                </div>

                <div className="grid grid-cols-1 divide-y divide-quiet-border overflow-hidden rounded-xl border border-quiet-border bg-warm-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:col-span-7">
                  <div className="flex flex-col justify-between gap-3 p-5">
                    <div className="font-label-mono text-label-mono text-quiet-ink">
                      CATALOG TITLES
                    </div>
                    <div>
                      <p className="font-page-title text-page-title text-library-ink">
                        {overview.totalBooks}
                      </p>
                      <p className="mt-1 font-body text-sm text-quiet-ink">
                        {overview.availableCopies} / {overview.totalCopies} copies available
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col justify-between gap-3 p-5">
                    <div className="font-label-mono text-label-mono text-quiet-ink">PATRONS</div>
                    <div>
                      <p className="font-page-title text-page-title text-library-ink">
                        {overview.totalPatrons}
                      </p>
                      <p className="mt-1 font-body text-sm text-quiet-ink">
                        {overview.activePatrons} active · {overview.suspendedPatrons} suspended
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col justify-between gap-3 p-5">
                    <div className="font-label-mono text-label-mono text-quiet-ink">
                      ACTIVE LOANS
                    </div>
                    <div>
                      <p className="font-page-title text-page-title text-library-ink">
                        {overview.activeLoans}
                      </p>
                      <p
                        className={`mt-1 font-body text-sm ${
                          overview.overdueLoans > 0
                            ? 'text-danger-oxblood'
                            : 'text-quiet-ink'
                        }`}
                      >
                        {overview.overdueLoans} overdue
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              <section className="flex flex-col gap-4 rounded-xl border border-quiet-border bg-warm-surface p-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label
                      className="mb-1.5 block font-label-mono text-label-mono text-quiet-ink"
                      htmlFor="export-report"
                    >
                      Report
                    </label>
                    <select
                      id="export-report"
                      value={exportReportType}
                      onChange={(event) =>
                        setExportReportType(event.target.value as 'overview' | 'loans' | 'fines')
                      }
                      className="min-h-[44px] rounded-xl border border-strong-border bg-pure-surface px-3.5 py-2 font-body text-body text-library-ink focus:border-burnt-sienna focus:outline-none focus:ring-2 focus:ring-burnt-sienna/20"
                    >
                      <option value="overview">Overview</option>
                      <option value="loans">Loans</option>
                      <option value="fines">Fines</option>
                    </select>
                  </div>
                  <div>
                    <label
                      className="mb-1.5 block font-label-mono text-label-mono text-quiet-ink"
                      htmlFor="export-format"
                    >
                      Format
                    </label>
                    <select
                      id="export-format"
                      value={exportFormat}
                      onChange={(event) =>
                        setExportFormat(event.target.value as 'csv' | 'pdf' | 'xlsx')
                      }
                      className="min-h-[44px] rounded-xl border border-strong-border bg-pure-surface px-3.5 py-2 font-body text-body text-library-ink focus:border-burnt-sienna focus:outline-none focus:ring-2 focus:ring-burnt-sienna/20"
                    >
                      <option value="csv">CSV</option>
                      <option value="pdf">PDF</option>
                      <option value="xlsx">XLSX</option>
                    </select>
                  </div>
                  <Button
                    variant="secondary"
                    disabled={exporting}
                    onClick={() => void exportReport()}
                  >
                    <Download className="h-4 w-4" strokeWidth={2} />
                    {exporting ? 'Preparing…' : `Download ${exportFormat.toUpperCase()}`}
                  </Button>
                </div>
                <span className="inline-flex items-center gap-1.5 font-label-mono text-label-mono text-quiet-ink">
                  <FileBarChart className="h-3.5 w-3.5" strokeWidth={1.8} />
                  {formatDateTime(overview.generatedAt)}
                </span>
              </section>
            </>
          ) : null}

          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-section-title text-section-title text-library-ink">
                Loan report
              </h2>
              <span className="font-label-mono text-label-mono text-quiet-ink">
                {loans.length} {loans.length === 1 ? 'RECORD' : 'RECORDS'}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-quiet-border bg-warm-surface">
              {loans.length === 0 ? (
                <div className="p-5">
                  <EmptyState title="No loan rows match the filters" />
                </div>
              ) : (
                <table className="w-full min-w-[860px] border-collapse text-left">
                  <thead className="border-b border-quiet-border bg-surface-container-low font-label-mono text-label-mono text-quiet-ink">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">BOOK</th>
                      <th className="px-5 py-3.5 font-medium">PATRON</th>
                      <th className="px-5 py-3.5 font-medium">BORROWED</th>
                      <th className="px-5 py-3.5 font-medium">DUE</th>
                      <th className="px-5 py-3.5 font-medium">STATUS</th>
                      <th className="px-5 py-3.5 text-right font-medium">OVERDUE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-quiet-border font-body text-body">
                    {loans.map((loan) => (
                      <tr key={loan.loanId} className="hover:bg-pure-surface">
                        <td className="px-5 py-4">
                          <p className="font-body text-body font-medium text-library-ink">
                            {loan.bookTitle}
                          </p>
                          <p className="mt-1 font-label-mono text-label-mono text-quiet-ink">
                            {loan.barcode}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-body text-body text-library-ink">
                            {loan.patronName}
                          </p>
                          <p className="mt-1 font-body text-sm text-quiet-ink">
                            {loan.patronEmail}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-label-mono text-label-mono text-quiet-ink">
                          {formatShortDate(loan.borrowedAt)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-label-mono text-label-mono text-quiet-ink">
                          {formatShortDate(loan.dueAt)}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={loan.status} />
                        </td>
                        <td
                          className={`px-5 py-4 text-right font-label-mono text-label-mono ${
                            loan.status !== 'RETURNED' && loan.overdueDays > 0
                              ? 'text-danger-oxblood'
                              : 'text-quiet-ink'
                          }`}
                        >
                          {loan.status !== 'RETURNED' && loan.overdueDays > 0
                            ? `${loan.overdueDays}d`
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-section-title text-section-title text-library-ink">
                Fine report
              </h2>
              <span className="font-label-mono text-label-mono text-quiet-ink">
                {fines.length} {fines.length === 1 ? 'RECORD' : 'RECORDS'}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-quiet-border bg-warm-surface">
              {fines.length === 0 ? (
                <div className="p-5">
                  <EmptyState title="No fine rows match the filters" />
                </div>
              ) : (
                <table className="w-full min-w-[880px] border-collapse text-left">
                  <thead className="border-b border-quiet-border bg-surface-container-low font-label-mono text-label-mono text-quiet-ink">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">FINE</th>
                      <th className="px-5 py-3.5 font-medium">PATRON</th>
                      <th className="px-5 py-3.5 font-medium">AMOUNT</th>
                      <th className="px-5 py-3.5 font-medium">REASON</th>
                      <th className="px-5 py-3.5 font-medium">STATUS</th>
                      <th className="px-5 py-3.5 text-right font-medium">PAYMENT REF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-quiet-border font-body text-body">
                    {fines.map((fine) => (
                      <tr key={fine.fineId} className="hover:bg-pure-surface">
                        <td className="whitespace-nowrap px-5 py-4 font-label-mono text-label-mono text-quiet-ink">
                          …{fine.fineId.slice(-4)}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-body text-body text-library-ink">
                            {fine.patronName}
                          </p>
                          <p className="mt-1 font-body text-sm text-quiet-ink">
                            {fine.patronEmail}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-body font-semibold text-library-ink">
                          {formatCurrency(fine.amount)}
                        </td>
                        <td className="px-5 py-4 text-quiet-ink">{fine.reason}</td>
                        <td className="px-5 py-4">
                          <StatusBadge status={fine.status} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right font-label-mono text-label-mono text-quiet-ink">
                          {fine.paymentReference || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}
