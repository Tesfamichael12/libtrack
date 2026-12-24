import type { FineProfile, FineStatus, PaymentProfile, PaymentStatus } from '@libtrack/contracts';

export interface FineRecord {
  id: string;
  loanId: string;
  patronId: string;
  amount: unknown;
  reason: string;
  status: string;
  assessedAt: Date;
  paidAt: Date | null;
  createdAt: Date;
}

export interface PaymentRecord {
  id: string;
  fineId: string;
  amount: unknown;
  provider: string;
  reference: string;
  status: string;
  paidAt: Date | null;
  createdAt: Date;
}

export function toFineProfile(fine: FineRecord): FineProfile {
  return {
    id: fine.id,
    loanId: fine.loanId,
    patronId: fine.patronId,
    amount: Number(fine.amount),
    reason: fine.reason,
    status: fine.status as FineStatus,
    assessedAt: fine.assessedAt.toISOString(),
    paidAt: fine.paidAt ? fine.paidAt.toISOString() : null,
    createdAt: fine.createdAt.toISOString(),
  };
}

export function toPaymentProfile(payment: PaymentRecord): PaymentProfile {
  return {
    id: payment.id,
    fineId: payment.fineId,
    amount: Number(payment.amount),
    provider: payment.provider,
    reference: payment.reference,
    status: payment.status as PaymentStatus,
    paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
    createdAt: payment.createdAt.toISOString(),
  };
}
