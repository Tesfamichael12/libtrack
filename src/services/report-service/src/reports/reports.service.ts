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
import {
  toFineReportRow,
  toLoanReportRow,
  type ReportFineRecord,
  type ReportLoanRecord,
} from './report.mapper';

const ACTIVE_LOAN_STATUSES = ['CHECKED_OUT', 'RENEWED', 'OVERDUE'];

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

  async exportCsv(options: {
    report?: string;
    format?: string;
    status?: string;
    patronId?: string;
    limit?: string;
    offset?: string;
  }): Promise<string> {
    const format = (options.format ?? 'csv').toLowerCase();
    if (format !== 'csv') {
      throw new BadRequestException(
        'Only CSV export is available in v1.0; PDF/XLSX will be added through CR-002',
      );
    }

    const report = (options.report ?? 'overview').toLowerCase();

    if (report === 'overview') {
      const overview = await this.getOverview();
      return buildCsv(
        ['Metric', 'Value'],
        [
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
        ],
      );
    }

    if (report === 'loans') {
      const rows = await this.getLoanReport({
        status: options.status,
        patronId: options.patronId,
        limit: options.limit,
        offset: options.offset,
      });
      return buildCsv(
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
    }

    if (report === 'fines') {
      const rows = await this.getFineReport({
        status: options.status,
        patronId: options.patronId,
      });
      return buildCsv(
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
    }

    throw new BadRequestException('Invalid report type; expected overview, loans, or fines');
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
