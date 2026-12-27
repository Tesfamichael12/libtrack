import { Injectable } from '@nestjs/common';
import type {
  ConfirmPaymentInput,
  InitiatePaymentInput,
  PaymentGateway,
  PaymentGatewayResult,
} from './payment-gateway.interface';

/**
 * Deterministic sandbox/mock payment adapter for LibTrack.
 * No real payment network or credentials are used.
 */
@Injectable()
export class MockPaymentGateway implements PaymentGateway {
  readonly provider = process.env.PAYMENT_PROVIDER ?? 'mock';

  async initiate(input: InitiatePaymentInput): Promise<PaymentGatewayResult> {
    return {
      reference: input.reference,
      status: 'PENDING',
    };
  }

  async confirm(input: ConfirmPaymentInput): Promise<PaymentGatewayResult> {
    return {
      reference: input.reference,
      status: 'SUCCESS',
    };
  }
}
