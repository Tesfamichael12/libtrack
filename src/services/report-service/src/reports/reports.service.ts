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
import {
  toFineReportRow,
  toLoanReportRow,
  type ReportFineRecord,
  type ReportLoanRecord,
} from './report.mapper';
import { buildXlsxReport } from './xlsx.util';

const ACTIVE_LOAN_STATUSES = ['CHECKED_OUT', 'RENEWED', 'OVERDUE'];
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
    const [
      totalBooks,
      totalCopies,
      availableCopies,
      checkedOutCopies,
      totalPatrons,
      activePatrons,
      suspendedPatrons,
      activeLoans,
      overdueLoans,
      unpaidFines,
      unpaidFineAggregate,
      collectedAggregate,
    ] = await Promise.all([
      prisma.book.count(),
      prisma.bookCopy.count(),
      prisma.bookCopy.count({ where: { status: 'AVAILABLE' } }),
      prisma.bookCopy.count({
        where: { status: { in: ['CHECKED_OUT', 'RESERVED'] as any } },
      }),
      prisma.patron.count(),
      prisma.patron.count({ where: { status: 'ACTIVE' } }),
      prisma.patron.count({ where: { status: 'SUSPENDED' } }),
      prisma.loan.count({
        where: { status: { in: ACTIVE_LOAN_STATUSES as any } },
      }),
      prisma.loan.count({
        where: {
          status: { in: ACTIVE_LOAN_STATUSES as any },
          dueAt: { lt: now },
        },
      }),
      prisma.fine.count({ where: { status: 'PENDING' } }),
      prisma.fine.aggregate({
        where: { status: 'PENDING' },
        _sum: { amount: true },
      }),
      prisma.payment.aggregate({
        where: { status: 'SUCCESS' },
        _sum: { amount: true },
      }),
    ]);

    return {
      generatedAt: now.toISOString(),
      totalBooks,
      totalCopies,
      availableCopies,
      checkedOutCopies,
      totalPatrons,
      activePatrons,
      suspendedPatrons,
      activeLoans,
      overdueLoans,
      unpaidFines,
      unpaidFineAmount: Number(unpaidFineAggregate._sum.amount ?? 0),
      collectedFineAmount: Number(collectedAggregate._sum.amount ?? 0),
    };
  }

  async getLoanReport(options: {
    status?: string;
    patronId?: string;
    limit?: string;
    offset?: string;
  }): Promise<LoanReportRow[]> {
    const where: Record<string, unknown> = {};
    if (options.patronId) where.patronId = options.patronId;
    if (options.status) {
      const status = options.status.toUpperCase();
      if (!(LOAN_STATUSES as readonly string[]).includes(status)) {
        throw new BadRequestException('Invalid loan status filter');
      }
      where.status = status as LoanStatus;
    }

    const loans = await prisma.loan.findMany({
      where: where as any,
      include: {
        patron: { select: { fullName: true, email: true } },
        copy: {
          include: {
            book: { select: { title: true, author: true } },
          },
        },
      },
      orderBy: { borrowedAt: 'desc' },
      take: this.parseBoundedInteger(options.limit, 100, 1, 1000),
      skip: this.parseBoundedInteger(options.offset, 0, 0, 100000),
    });

    return loans.map((loan) => toLoanReportRow(loan as ReportLoanRecord));
  }

  async getFineReport(options: {
    status?: string;
    patronId?: string;
  }): Promise<FineReportRow[]> {
    const where: Record<string, unknown> = {};
    if (options.patronId) where.patronId = options.patronId;
    if (options.status) {
      const status = options.status.toUpperCase();
      if (!(FINE_STATUSES as readonly string[]).includes(status)) {
        throw new BadRequestException('Invalid fine status filter');
      }
      where.status = status as FineStatus;
    }

    const fines = await prisma.fine.findMany({
      where: where as any,
      include: {
        patron: { select: { fullName: true, email: true } },
        payments: {
          where: { status: 'SUCCESS' },
          orderBy: { paidAt: 'desc' },
          take: 1,
          select: { reference: true },
        },
      },
      orderBy: { assessedAt: 'desc' },
    });

    return fines.map((fine) => toFineReportRow(fine as ReportFineRecord));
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
