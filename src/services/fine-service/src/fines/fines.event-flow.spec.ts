import { randomUUID } from 'node:crypto';
import { EVENT_NAMES } from '@libtrack/contracts';
import { EventsService } from '@libtrack/service-kit';
import { FinesEventConsumer } from './fines.event-consumer';
import type { FinesService } from './fines.service';

/**
 * Executable cross-component event-flow test.
 *
 * `circulation-service` publishes `loan.returned` with the same shared
 * EventsService publisher used in production; the real fine-service consumer
 * reads it from Redis Streams using its consumer group and calls the fine
 * assessment handler. Redis DB 15 isolates the test from demo/live services.
 */
describe('Redis Streams cross-component flow: circulation -> fine', () => {
  const redisUrl = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/15';
  let previousRedisUrl: string | undefined;

  beforeAll(() => {
    previousRedisUrl = process.env.REDIS_URL;
    process.env.REDIS_URL = redisUrl;
  });

  afterAll(() => {
    if (previousRedisUrl === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = previousRedisUrl;
  });

  it(
    'consumes a circulation-service loan.returned event and invokes fine assessment',
    async () => {
      const events = new EventsService();
      const assessFine = jest.fn().mockResolvedValue(undefined);
      const finesService = { assessFine } as unknown as FinesService;
      const consumer = new FinesEventConsumer(events, finesService);
      const loanId = randomUUID();
      const patronId = randomUUID();

      await consumer.onModuleInit();

      try {
        const streamId = await events.publish(
          EVENT_NAMES.LOAN_RETURNED,
          {
            loanId,
            patronId,
            copyId: randomUUID(),
            dueAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
            returnedAt: new Date().toISOString(),
            overdueDays: 6,
            patronName: 'Integration Patron',
            patronEmail: 'integration@libtrack.test',
            patronUserId: randomUUID(),
          },
          'circulation-service',
        );

        expect(streamId).toBeTruthy();

        const deadline = Date.now() + 15_000;
        while (Date.now() < deadline) {
          if (
            assessFine.mock.calls.some(
              ([dto]) => (dto as { loanId?: string }).loanId === loanId,
            )
          ) {
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 100));
        }

        expect(assessFine).toHaveBeenCalledWith(
          expect.objectContaining({
            loanId,
            patronId,
            overdueDays: 6,
            reason: 'Overdue return',
          }),
        );
      } finally {
        consumer.onModuleDestroy();
        await events.onModuleDestroy();
      }
    },
    25_000,
  );
});
