import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import type { PaymentStatus } from '@libtrack/contracts';
import type {
  ConfirmPaymentInput,
  InitiatePaymentInput,
  PaymentGateway,
  PaymentGatewayResult,
} from './payment-gateway.interface';

interface StripePaymentIntent {
  id?: string;
  status?: string;
  error?: { message?: string };
}

/**
 * Stripe test-mode payment adapter (sandbox only).
 *
 * Uses Stripe's REST API directly (no SDK dependency). It refuses to operate unless
 * PAYMENT_SANDBOX=true and a test secret key (sk_test_...) is configured; live keys
 * are rejected so real money can never move. Select it with PAYMENT_PROVIDER=stripe;
 * otherwise fine-service uses MockPaymentGateway.
 */
export class StripePaymentGateway implements PaymentGateway {
  readonly provider = 'stripe';

  private assertSandboxConfig(): string {
    if (process.env.PAYMENT_SANDBOX !== 'true') {
      throw new ServiceUnavailableException(
        'Stripe payment adapter requires PAYMENT_SANDBOX=true (test mode only)',
      );
    }
    const key = process.env.STRIPE_SECRET_KEY?.trim();
    if (!key || !key.startsWith('sk_test_')) {
      throw new ServiceUnavailableException(
        'Stripe test-mode adapter requires a test secret key (sk_test_...); live keys are refused',
      );
    }
    return key;
  }

  private async post(
    path: string,
    params: URLSearchParams,
    idempotencyKey?: string,
  ): Promise<StripePaymentIntent> {
    const key = this.assertSandboxConfig();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    };
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

    let response: Response;
    try {
      response = await fetch(`https://api.stripe.com/v1${path}`, {
        method: 'POST',
        headers,
        body: params.toString(),
      });
    } catch (error) {
      throw new ServiceUnavailableException(
        `Stripe test-mode API unreachable: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    let body: StripePaymentIntent = {};
    try {
      body = (await response.json()) as StripePaymentIntent;
    } catch {
      body = {};
    }
    if (!response.ok) {
      throw new ServiceUnavailableException(
        `Stripe test-mode request failed: ${body.error?.message ?? response.statusText ?? response.status}`,
      );
    }
    return body;
  }

  async initiate(input: InitiatePaymentInput): Promise<PaymentGatewayResult> {
    const amount = Math.round(Number(input.amount) * 100);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Payment amount must be positive');
    }
    const currency = (process.env.STRIPE_CURRENCY ?? 'usd').trim().toLowerCase();
    const params = new URLSearchParams({
      amount: String(amount),
      currency,
      description: `LibTrack fine ${input.fineId} (test mode)`,
      'metadata[reference]': input.reference,
      'metadata[fineId]': input.fineId,
      'metadata[sandbox]': 'true',
    });
    const intent = await this.post('/payment_intents', params, input.reference);
    if (!intent.id) {
      throw new ServiceUnavailableException('Stripe test-mode response did not include a PaymentIntent id');
    }
    return { reference: intent.id, status: 'PENDING' };
  }

  async confirm(input: ConfirmPaymentInput): Promise<PaymentGatewayResult> {
    const paymentMethod = process.env.STRIPE_TEST_PAYMENT_METHOD ?? 'pm_card_visa';
    const params = new URLSearchParams({ payment_method: paymentMethod });
    const intent = await this.post(
      `/payment_intents/${encodeURIComponent(input.reference)}/confirm`,
      params,
      `${input.reference}-confirm`,
    );
    const status: PaymentStatus =
      intent.status === 'succeeded'
        ? 'SUCCESS'
        : intent.status === 'processing'
          ? 'PENDING'
          : 'FAILED';
    return { reference: input.reference, status };
  }
}
