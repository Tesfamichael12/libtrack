import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { EventsService, type EventEnvelope } from '@libtrack/service-kit';
import { NotificationsService } from './notifications.service';

@Injectable()
export class NotificationsEventConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsEventConsumer.name);
  private stopped = false;

  constructor(
    private readonly eventsService: EventsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.eventsService.ensureConsumerGroup('notification-service');
    void this.pollLoop();
  }

  onModuleDestroy(): void {
    this.stopped = true;
  }

  private async pollLoop(): Promise<void> {
    while (!this.stopped) {
      const messages = await this.eventsService.readGroup(
        'notification-service',
        `notification-service-${process.pid}`,
        20,
        2000,
      );
      if (messages.length === 0) {
        await this.sleep(250);
        continue;
      }

      for (const message of messages) {
        try {
          await this.notificationsService.handleEvent(message.envelope);
        } catch (error) {
          this.logger.error(
            `Failed to process ${message.envelope.type}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        } finally {
          await this.eventsService.ack('notification-service', message.id);
        }
      }
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Re-export for tests that want the envelope shape.
export type { EventEnvelope };
