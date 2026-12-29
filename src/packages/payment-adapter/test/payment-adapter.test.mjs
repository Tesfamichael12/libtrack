import test from 'node:test';
import assert from 'node:assert/strict';
import { MockPaymentGateway } from '../dist/mock-payment.gateway.js';
import { StripePaymentGateway } from '../dist/stripe-payment.gateway.js';

const originalFetch = globalThis.fetch;
const originalEnv = { ...process.env };

function withEnv(values) {
  process.env = { ...originalEnv, ...values };
}

function mockFetch(status, body) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: status >= 200 && status < 300,
      status,
      statusText: status === 200 ? 'OK' : 'Error',
      json: async () => body,
    };
  };
  return calls;
}

test('MockPaymentGateway is deterministic and offline', async () => {
  const gateway = new MockPaymentGateway();
  assert.deepEqual(await gateway.initiate({ reference: 'PAY-1', fineId: 'f1', amount: 60 }), {
    reference: 'PAY-1',
    status: 'PENDING',
  });
  assert.deepEqual(await gateway.confirm({ reference: 'PAY-1', amount: 60 }), {
    reference: 'PAY-1',
    status: 'SUCCESS',
  });
});

test('StripePaymentGateway creates a test PaymentIntent with expected request', async () => {
  withEnv({
    PAYMENT_SANDBOX: 'true',
    STRIPE_SECRET_KEY: 'sk_test_pkg_test',
    STRIPE_CURRENCY: 'usd',
  });
  const calls = mockFetch(200, { id: 'pi_test_123', status: 'requires_payment_method' });
  const result = await new StripePaymentGateway().initiate({
    reference: 'PAY-TEST-1',
    fineId: 'fine-1',
    amount: 60,
  });
  assert.deepEqual(result, { reference: 'pi_test_123', status: 'PENDING' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.stripe.com/v1/payment_intents');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer sk_test_pkg_test');
  assert.match(calls[0].init.body, /amount=6000/);
  assert.match(calls[0].init.body, /metadata%5Breference%5D=PAY-TEST-1/);
  assert.match(calls[0].init.body, /metadata%5Bsandbox%5D=true/);
});

test('StripePaymentGateway confirms with test payment method', async () => {
  withEnv({
    PAYMENT_SANDBOX: 'true',
    STRIPE_SECRET_KEY: 'sk_test_pkg_test',
    STRIPE_TEST_PAYMENT_METHOD: 'pm_card_visa',
  });
  const calls = mockFetch(200, { id: 'pi_test_123', status: 'succeeded' });
  const result = await new StripePaymentGateway().confirm({
    reference: 'pi_test_123',
    amount: 60,
  });
  assert.deepEqual(result, { reference: 'pi_test_123', status: 'SUCCESS' });
  assert.equal(calls[0].url, 'https://api.stripe.com/v1/payment_intents/pi_test_123/confirm');
  assert.match(calls[0].init.body, /payment_method=pm_card_visa/);
});

test('StripePaymentGateway maps Stripe API failures to a service error', async () => {
  withEnv({
    PAYMENT_SANDBOX: 'true',
    STRIPE_SECRET_KEY: 'sk_test_pkg_test',
  });
  mockFetch(402, { error: { message: 'Your card was declined.' } });
  await assert.rejects(
    () => new StripePaymentGateway().initiate({ reference: 'PAY-1', fineId: 'f1', amount: 60 }),
    /Stripe test-mode request failed: Your card was declined/,
  );
});

test('StripePaymentGateway refuses live keys and non-sandbox mode', async () => {
  const calls = [];
  globalThis.fetch = async (...args) => {
    calls.push(args);
    throw new Error('should not call');
  };
  withEnv({ PAYMENT_SANDBOX: 'true', STRIPE_SECRET_KEY: 'sk_live_forbidden' });
  await assert.rejects(
    () => new StripePaymentGateway().initiate({ reference: 'PAY-1', fineId: 'f1', amount: 60 }),
    /test secret key/i,
  );
  withEnv({ PAYMENT_SANDBOX: 'false', STRIPE_SECRET_KEY: 'sk_test_pkg_test' });
  await assert.rejects(
    () => new StripePaymentGateway().initiate({ reference: 'PAY-1', fineId: 'f1', amount: 60 }),
    /PAYMENT_SANDBOX=true/i,
  );
  assert.equal(calls.length, 0);
});

test.after(() => {
  globalThis.fetch = originalFetch;
  process.env = originalEnv;
});
