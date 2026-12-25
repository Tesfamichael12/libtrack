import { StripePaymentGateway } from './stripe-payment.gateway';

const originalFetch = globalThis.fetch;
const envKeys = [
  'PAYMENT_SANDBOX',
  'STRIPE_SECRET_KEY',
  'STRIPE_CURRENCY',
  'STRIPE_TEST_PAYMENT_METHOD',
] as const;
const originalEnv: Partial<Record<(typeof envKeys)[number], string>> = {};

function mockFetch(status: number, body: unknown) {
  const fn = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    json: async () => body,
  });
  globalThis.fetch = fn as unknown as typeof fetch;
  return fn;
}

describe('StripePaymentGateway (test-mode sandbox)', () => {
  beforeEach(() => {
    for (const key of envKeys) originalEnv[key] = process.env[key];
    process.env.PAYMENT_SANDBOX = 'true';
    process.env.STRIPE_SECRET_KEY = 'sk_test_unit_test_key';
    process.env.STRIPE_CURRENCY = 'usd';
    process.env.STRIPE_TEST_PAYMENT_METHOD = 'pm_card_visa';
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    for (const key of envKeys) {
      if (originalEnv[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnv[key];
    }
    jest.clearAllMocks();
  });

  it('creates a Stripe test PaymentIntent with amount in smallest currency units', async () => {
    const fetchMock = mockFetch(200, {
      id: 'pi_test_123',
      status: 'requires_payment_method',
    });

    const result = await new StripePaymentGateway().initiate({
      reference: 'PAY-TEST-123',
      fineId: 'fine-1',
      amount: 60,
    });

    expect(result).toEqual({ reference: 'pi_test_123', status: 'PENDING' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.stripe.com/v1/payment_intents');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer sk_test_unit_test_key',
    );
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBe('PAY-TEST-123');
    expect(String(init.body)).toContain('amount=6000');
    expect(String(init.body)).toContain('metadata%5Breference%5D=PAY-TEST-123');
    expect(String(init.body)).toContain('metadata%5Bsandbox%5D=true');
  });

  it('confirms with the configured Stripe test payment method and maps succeeded', async () => {
    const fetchMock = mockFetch(200, { id: 'pi_test_123', status: 'succeeded' });

    const result = await new StripePaymentGateway().confirm({
      reference: 'pi_test_123',
      amount: 60,
    });

    expect(result).toEqual({ reference: 'pi_test_123', status: 'SUCCESS' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.stripe.com/v1/payment_intents/pi_test_123/confirm');
    expect(String(init.body)).toContain('payment_method=pm_card_visa');
  });

  it('maps non-succeeded Stripe status to pending/failed', async () => {
    mockFetch(200, { id: 'pi_test_123', status: 'processing' });
    await expect(
      new StripePaymentGateway().confirm({ reference: 'pi_test_123', amount: 60 }),
    ).resolves.toEqual({ reference: 'pi_test_123', status: 'PENDING' });

    mockFetch(200, { id: 'pi_test_123', status: 'requires_payment_method' });
    await expect(
      new StripePaymentGateway().confirm({ reference: 'pi_test_123', amount: 60 }),
    ).resolves.toEqual({ reference: 'pi_test_123', status: 'FAILED' });
  });

  it('refuses live keys and non-sandbox mode before any network call', async () => {
    const fetchMock = mockFetch(200, { id: 'should_not_be_called' });
    process.env.STRIPE_SECRET_KEY = 'sk_live_forbidden_key';

    await expect(
      new StripePaymentGateway().initiate({ reference: 'PAY-1', fineId: 'fine-1', amount: 60 }),
    ).rejects.toThrow(/test secret key/i);
    expect(fetchMock).not.toHaveBeenCalled();

    process.env.STRIPE_SECRET_KEY = 'sk_test_unit_test_key';
    process.env.PAYMENT_SANDBOX = 'false';
    await expect(
      new StripePaymentGateway().initiate({ reference: 'PAY-1', fineId: 'fine-1', amount: 60 }),
    ).rejects.toThrow(/PAYMENT_SANDBOX=true/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('surfaces Stripe API errors without leaking the secret key', async () => {
    mockFetch(400, { error: { message: 'Invalid amount' } });
    await expect(
      new StripePaymentGateway().initiate({ reference: 'PAY-1', fineId: 'fine-1', amount: 60 }),
    ).rejects.toThrow('Stripe test-mode request failed: Invalid amount');
  });
});
