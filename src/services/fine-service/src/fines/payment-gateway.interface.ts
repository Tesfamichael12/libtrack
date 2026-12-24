import type { PaymentStatus } from '@libtrack/contracts';

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface InitiatePaymentInput {
  reference: string;
  fineId: string;
  amount: number;
}

export interface ConfirmPaymentInput {
  reference: string;
  amount: number;
}

export interface PaymentGatewayResult {
  reference: string;
  status: PaymentStatus;
}

export interface PaymentGateway {
  readonly provider: string;
  initiate(input: InitiatePaymentInput): Promise<PaymentGatewayResult>;
  confirm(input: ConfirmPaymentInput): Promise<PaymentGatewayResult>;
}
