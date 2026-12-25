import type { LoanProfile, LoanStatus, ReservationProfile, ReservationStatus } from '@libtrack/contracts';

export const DAY_MS = 24 * 60 * 60 * 1000;

export interface LoanRecord {
  id: string;
  copyId: string;
  patronId: string;
  borrowedAt: Date;
  dueAt: Date;
  returnedAt: Date | null;
  renewalCount: number;
  status: string;
}

export interface ReservationRecord {
  id: string;
  bookId: string;
  patronId: string;
  status: string;
  reservedAt: Date;
  expiresAt: Date | null;
  queuePosition: number | null;
}

export function computeOverdueDays(dueAt: Date, reference: Date = new Date()): number {
  const diff = reference.getTime() - dueAt.getTime();
  if (diff <= 0) return 0;
  return Math.ceil(diff / DAY_MS);
}

export function toLoanProfile(loan: LoanRecord): LoanProfile {
  const reference = loan.returnedAt ?? new Date();
  return {
    id: loan.id,
    copyId: loan.copyId,
    patronId: loan.patronId,
    borrowedAt: loan.borrowedAt.toISOString(),
    dueAt: loan.dueAt.toISOString(),
    returnedAt: loan.returnedAt ? loan.returnedAt.toISOString() : null,
    renewalCount: loan.renewalCount,
    status: loan.status as LoanStatus,
    overdueDays: computeOverdueDays(loan.dueAt, reference),
  };
}

export function toReservationProfile(reservation: ReservationRecord): ReservationProfile {
  return {
    id: reservation.id,
    bookId: reservation.bookId,
    patronId: reservation.patronId,
    status: reservation.status as ReservationStatus,
    reservedAt: reservation.reservedAt.toISOString(),
    expiresAt: reservation.expiresAt ? reservation.expiresAt.toISOString() : null,
    queuePosition: reservation.queuePosition,
  };
}
