import type {
  FineReportRow,
  FineStatus,
  LoanReportRow,
  LoanStatus,
} from '@libtrack/contracts';

export const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReportLoanRecord {
  id: string;
  status: string;
  patronId: string;
  copyId: string;
  borrowedAt: Date;
  dueAt: Date;
  returnedAt: Date | null;
  patron?: { fullName: string; email: string } | null;
  copy?: {
    barcode: string;
    book?: { title: string; author: string } | null;
  } | null;
}

export interface ReportFineRecord {
  id: string;
  loanId: string;
  patronId: string;
  amount: unknown;
  reason: string;
  status: string;
  assessedAt: Date;
  paidAt: Date | null;
  patron?: { fullName: string; email: string } | null;
  payments?: { reference: string }[];
}

export function computeOverdueDays(dueAt: Date, reference: Date = new Date()): number {
  const diff = reference.getTime() - dueAt.getTime();
  if (diff <= 0) return 0;
  return Math.ceil(diff / DAY_MS);
}

export function toLoanReportRow(loan: ReportLoanRecord): LoanReportRow {
  const reference = loan.returnedAt ?? new Date();
  return {
    loanId: loan.id,
    status: loan.status as LoanStatus,
    patronId: loan.patronId,
    patronName: loan.patron?.fullName ?? 'Unknown patron',
    patronEmail: loan.patron?.email ?? '',
    copyId: loan.copyId,
    barcode: loan.copy?.barcode ?? '',
    bookTitle: loan.copy?.book?.title ?? 'Unknown book',
    bookAuthor: loan.copy?.book?.author ?? '',
    borrowedAt: loan.borrowedAt.toISOString(),
    dueAt: loan.dueAt.toISOString(),
    returnedAt: loan.returnedAt ? loan.returnedAt.toISOString() : null,
    overdueDays: computeOverdueDays(loan.dueAt, reference),
  };
}

export function toFineReportRow(fine: ReportFineRecord): FineReportRow {
  return {
    fineId: fine.id,
    status: fine.status as FineStatus,
    patronId: fine.patronId,
    patronName: fine.patron?.fullName ?? 'Unknown patron',
    patronEmail: fine.patron?.email ?? '',
    loanId: fine.loanId,
    amount: Number(fine.amount),
    reason: fine.reason,
    assessedAt: fine.assessedAt.toISOString(),
    paidAt: fine.paidAt ? fine.paidAt.toISOString() : null,
    paymentReference: fine.payments?.[0]?.reference ?? null,
  };
}
