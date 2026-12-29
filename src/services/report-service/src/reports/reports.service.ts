import { BadRequestException, Injectable } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import {
  FINE_STATUSES,
  LOAN_STATUSES,
  type FineReportRow,
  type FineStatus,
  type LoanReportRow,
  type LoanStatus,
  type ReportOverview,
} from '@libtrack/contracts';
import { buildCsv } from './csv.util';
import { buildPdfReport } from './pdf.util';
import { buildXlsxReport } from './xlsx.util';

const EXPORT_FORMATS = ['csv', 'pdf', 'xlsx'] as const;
const REPORT_TYPES = ['overview', 'loans', 'fines'] as const;

export type ReportExportFormat = (typeof EXPORT_FORMATS)[number];
export type ReportType = (typeof REPORT_TYPES)[number];

export interface ReportExportResult {
  filename: string;
  contentType: string;
  data: Buffer | string;
}

interface TabularReport {
  title: string;
  sheetName: string;
  columns: string[];
  rows: unknown[][];
  summary: string[];
  csv: string;
  generatedAt: string;
}

interface OverviewViewRow {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  checkedOutCopies: number;
  totalPatrons: number;
  activePatrons: number;
  suspendedPatrons: number;
  activeLoans: number;
  overdueLoans: number;
  unpaidFines: number;
  unpaidFineAmount: number;
  collectedFineAmount: number;
}

interface LoanViewRow {
  loanId: string;
  status: string;
  patronId: string;
  patronName: string;
  patronEmail: string;
  copyId: string;
  barcode: string;
  bookTitle: string;
  bookAuthor: string;
  borrowedAt: Date | string;
  dueAt: Date | string;
  returnedAt: Date | string | null;
  overdueDays: number;
}

interface FineViewRow {
  fineId: string;
  status: string;
  patronId: string;
  patronName: string;
  patronEmail: string;
  loanId: string;
  amount: number | string;
  reason: string;
  assessedAt: Date | string;
  paidAt: Date | string | null;
  paymentReference: string | null;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function dateOnly(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 10);
}

function etb(value: number): string {
  return `${Number(value).toFixed(2)} ETB`;
}

@Injectable()
export class ReportsService {
  async getOverview(): Promise<ReportOverview> {
    const now = new Date();
    const rows = await prisma.$queryRaw<OverviewViewRow[]>`
      SELECT * FROM report_overview
    `;
    const row = rows[0];
    if (!row) {
      return {
        generatedAt: now.toISOString(),
        totalBooks: 0,
        totalCopies: 0,
        availableCopies: 0,
        checkedOutCopies: 0,
        totalPatrons: 0,
        activePatrons: 0,
        suspendedPatrons: 0,
        activeLoans: 0,
        overdueLoans: 0,
        unpaidFines: 0,
        unpaidFineAmount: 0,
        collectedFineAmount: 0,
      };
    }
    return {
      generatedAt: now.toISOString(),
      totalBooks: Number(row.totalBooks ?? 0),
      totalCopies: Number(row.totalCopies ?? 0),
      availableCopies: Number(row.availableCopies ?? 0),
      checkedOutCopies: Number(row.checkedOutCopies ?? 0),
      totalPatrons: Number(row.totalPatrons ?? 0),
      activePatrons: Number(row.activePatrons ?? 0),
      suspendedPatrons: Number(row.suspendedPatrons ?? 0),
      activeLoans: Number(row.activeLoans ?? 0),
      overdueLoans: Number(row.overdueLoans ?? 0),
      unpaidFines: Number(row.unpaidFines ?? 0),
      unpaidFineAmount: Number(row.unpaidFineAmount ?? 0),
      collectedFineAmount: Number(row.collectedFineAmount ?? 0),
    };
  }

  async getLoanReport(options: {
    status?: string;
    patronId?: string;
    limit?: string;
    offset?: string;
  }): Promise<LoanReportRow[]> {
    let statusFilter: string | null = null;
    if (options.status) {
      statusFilter = options.status.toUpperCase();
      if (!(LOAN_STATUSES as readonly string[]).includes(statusFilter)) {
        throw new BadRequestException('Invalid loan status filter');
      }
    }

    const patronFilter = options.patronId ?? null;
    const take = this.parseBoundedInteger(options.limit, 100, 1, 1000);
    const skip = this.parseBoundedInteger(options.offset, 0, 0, 100000);
    const rows = await prisma.$queryRaw<LoanViewRow[]>`
      SELECT
        "loanId", "status", "patronId", "patronName", "patronEmail",
        "copyId", "barcode", "bookTitle", "bookAuthor",
        "borrowedAt", "dueAt", "returnedAt", "overdueDays"
      FROM report_loans
      WHERE (${patronFilter}::uuid IS NULL OR "patronId" = ${patronFilter}::uuid)
        AND (${statusFilter}::text IS NULL OR "status" = ${statusFilter}::text)
      ORDER BY "borrowedAt" DESC
      LIMIT ${take} OFFSET ${skip}
    `;

    return rows.map((row) => ({
      loanId: row.loanId,
      status: row.status as LoanStatus,
      patronId: row.patronId,
      patronName: row.patronName,
      patronEmail: row.patronEmail,
      copyId: row.copyId,
      barcode: row.barcode,
      bookTitle: row.bookTitle,
      bookAuthor: row.bookAuthor,
      borrowedAt: toIso(row.borrowedAt),
      dueAt: toIso(row.dueAt),
      returnedAt: row.returnedAt ? toIso(row.returnedAt) : null,
      overdueDays: Number(row.overdueDays ?? 0),
    }));
  }

  async getFineReport(options: {
    status?: string;
    patronId?: string;
  }): Promise<FineReportRow[]> {
    let statusFilter: string | null = null;
    if (options.status) {
      statusFilter = options.status.toUpperCase();
      if (!(FINE_STATUSES as readonly string[]).includes(statusFilter)) {
        throw new BadRequestException('Invalid fine status filter');
      }
    }
    const patronFilter = options.patronId ?? null;
    const rows = await prisma.$queryRaw<FineViewRow[]>`
      SELECT
        "fineId", "status", "patronId", "patronName", "patronEmail",
        "loanId", "amount", "reason", "assessedAt", "paidAt", "paymentReference"
      FROM report_fines
      WHERE (${patronFilter}::uuid IS NULL OR "patronId" = ${patronFilter}::uuid)
        AND (${statusFilter}::text IS NULL OR "status" = ${statusFilter}::text)
      ORDER BY "assessedAt" DESC
    `;

    return rows.map((row) => ({
      fineId: row.fineId,
      status: row.status as FineStatus,
      patronId: row.patronId,
      patronName: row.patronName,
      patronEmail: row.patronEmail,
      loanId: row.loanId,
      amount: Number(row.amount),
      reason: row.reason,
      assessedAt: toIso(row.assessedAt),
      paidAt: row.paidAt ? toIso(row.paidAt) : null,
      paymentReference: row.paymentReference ?? null,
    }));
  }

  async exportReport(options: {
    report?: string;
    format?: string;
    status?: string;
    patronId?: string;
    limit?: string;
    offset?: string;
  }): Promise<ReportExportResult> {
    const format = (options.format ?? 'csv').toLowerCase();
    if (!(EXPORT_FORMATS as readonly string[]).includes(format)) {
      throw new BadRequestException('Invalid export format; expected csv, pdf, or xlsx');
    }

    const report = (options.report ?? 'overview').toLowerCase();
    if (!(REPORT_TYPES as readonly string[]).includes(report)) {
      throw new BadRequestException('Invalid report type; expected overview, loans, or fines');
    }

    const prepared = await this.prepareReport(report as ReportType, options);
    const filename = `libtrack-${report}-report.${format}`;

    if (format === 'csv') {
      return {
        filename,
        contentType: 'text/csv; charset=utf-8',
        data: prepared.csv,
      };
    }

    if (format === 'pdf') {
      return {
        filename,
        contentType: 'application/pdf',
        data: buildPdfReport({
          title: prepared.title,
          subtitle: 'LibTrack Campus Library - synthetic data only',
          generatedAt: prepared.generatedAt,
          summary: prepared.summary,
          columns: prepared.columns,
          rows: prepared.rows,
        }),
      };
    }

    return {
      filename,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      data: buildXlsxReport({
        sheetName: prepared.sheetName,
        columns: prepared.columns,
        rows: prepared.rows,
      }),
    };
  }

  private async prepareReport(
    report: ReportType,
    options: { status?: string; patronId?: string; limit?: string; offset?: string },
  ): Promise<TabularReport> {
    if (report === 'overview') {
      const overview = await this.getOverview();
      const csvRows: unknown[][] = [
        ['Generated At', overview.generatedAt],
        ['Total Books', overview.totalBooks],
        ['Total Copies', overview.totalCopies],
        ['Available Copies', overview.availableCopies],
        ['Checked Out/Reserved Copies', overview.checkedOutCopies],
        ['Total Patrons', overview.totalPatrons],
        ['Active Patrons', overview.activePatrons],
        ['Suspended Patrons', overview.suspendedPatrons],
        ['Active Loans', overview.activeLoans],
        ['Overdue Loans', overview.overdueLoans],
        ['Unpaid Fines', overview.unpaidFines],
        ['Unpaid Fine Amount', overview.unpaidFineAmount],
        ['Collected Fine Amount', overview.collectedFineAmount],
      ];
      const displayRows = csvRows.map(([metric, value]) => {
        if (typeof value === 'number' && String(metric).includes('Amount')) {
          return [metric, etb(value)];
        }
        return [metric, value];
      });
      return {
        title: 'LibTrack - Membership & Fee Overview',
        sheetName: 'Overview',
        columns: ['Metric', 'Value'],
        rows: displayRows,
        summary: [
          `${overview.totalBooks} titles / ${overview.totalCopies} copies (${overview.availableCopies} available)`,
          `${overview.activeLoans} active loans / ${overview.overdueLoans} overdue; ${overview.unpaidFines} pending fine(s)`,
          `${etb(overview.unpaidFineAmount)} outstanding / ${etb(overview.collectedFineAmount)} collected`,
        ],
        csv: buildCsv(['Metric', 'Value'], csvRows),
        generatedAt: overview.generatedAt,
      };
    }

    if (report === 'loans') {
      const rows = await this.getLoanReport({
        status: options.status,
        patronId: options.patronId,
        limit: options.limit,
        offset: options.offset,
      });
      const csv = buildCsv(
        [
          'Loan ID',
          'Status',
          'Patron ID',
          'Patron Name',
          'Patron Email',
          'Copy ID',
          'Barcode',
          'Book Title',
          'Book Author',
          'Borrowed At',
          'Due At',
          'Returned At',
          'Overdue Days',
        ],
        rows.map((row) => [
          row.loanId,
          row.status,
          row.patronId,
          row.patronName,
          row.patronEmail,
          row.copyId,
          row.barcode,
          row.bookTitle,
          row.bookAuthor,
          row.borrowedAt,
          row.dueAt,
          row.returnedAt ?? '',
          row.overdueDays,
        ]),
      );
      const overdueCount = rows.filter(
        (row) => row.status !== 'RETURNED' && row.overdueDays > 0,
      ).length;
      return {
        title: 'LibTrack - Loan Report',
        sheetName: 'Loans',
        columns: ['Book', 'Barcode', 'Patron', 'Status', 'Borrowed', 'Due', 'Overdue Days'],
        rows: rows.map((row) => [
          row.bookTitle,
          row.barcode,
          row.patronName,
          row.status,
          dateOnly(row.borrowedAt),
          dateOnly(row.dueAt),
          row.overdueDays,
        ]),
        summary: [
          `${rows.length} loan row(s)`,
          `${overdueCount} active loan(s) overdue`,
          options.status ? `Status filter: ${options.status.toUpperCase()}` : 'Status filter: all',
        ],
        csv,
        generatedAt: new Date().toISOString(),
      };
    }

    const rows = await this.getFineReport({
      status: options.status,
      patronId: options.patronId,
    });
    const csv = buildCsv(
      [
        'Fine ID',
        'Status',
        'Patron ID',
        'Patron Name',
        'Patron Email',
        'Loan ID',
        'Amount',
        'Reason',
        'Assessed At',
        'Paid At',
        'Payment Reference',
      ],
      rows.map((row) => [
        row.fineId,
        row.status,
        row.patronId,
        row.patronName,
        row.patronEmail,
        row.loanId,
        row.amount,
        row.reason,
        row.assessedAt,
        row.paidAt ?? '',
        row.paymentReference ?? '',
      ]),
    );
    const outstanding = rows
      .filter((row) => row.status === 'PENDING')
      .reduce((sum, row) => sum + Number(row.amount), 0);
    return {
      title: 'LibTrack - Fine Report',
      sheetName: 'Fines',
      columns: ['Fine', 'Patron', 'Amount (ETB)', 'Reason', 'Status', 'Assessed', 'Payment Reference'],
      rows: rows.map((row) => [
        row.fineId.slice(-8),
        row.patronName,
        Number(row.amount),
        row.reason,
        row.status,
        dateOnly(row.assessedAt),
        row.paymentReference ?? '-',
      ]),
      summary: [
        `${rows.length} fine row(s)`,
        `${etb(outstanding)} pending across ${rows.filter((row) => row.status === 'PENDING').length} fine(s)`,
        options.status ? `Status filter: ${options.status.toUpperCase()}` : 'Status filter: all',
      ],
      csv,
      generatedAt: new Date().toISOString(),
    };
  }

  private parseBoundedInteger(
    value: string | undefined,
    fallback: number,
    min: number,
    max: number,
  ): number {
    if (value === undefined || value === '') return fallback;
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  }
}
