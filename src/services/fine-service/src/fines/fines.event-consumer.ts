import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { EVENT_NAMES } from '@libtrack/contracts';
import { EventsService } from '@libtrack/service-kit';
import { FinesService } from './fines.service';

@Injectable()
export class FinesEventConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FinesEventConsumer.name);
  private stopped = false;

  constructor(
    private readonly eventsService: EventsService,
    private readonly finesService: FinesService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.eventsService.ensureConsumerGroup('fine-service');
    void this.pollLoop();
  }

  onModuleDestroy(): void {
    this.stopped = true;
  }

  private async pollLoop(): Promise<void> {
    while (!this.stopped) {
      const messages = await this.eventsService.readGroup(
        'fine-service',
        `fine-service-${process.pid}`,
        20,
        2000,
      );
      if (messages.length === 0) {
        await this.sleep(250);
        continue;
      }

      for (const message of messages) {
        try {
          await this.handle(message.envelope);
        } catch (error) {
          this.logger.error(
            `Failed to handle ${message.envelope.type}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        } finally {
          await this.eventsService.ack('fine-service', message.id);
        }
      }
    }
  }

  private async handle(envelope: {
    type: string;
    data: unknown;
  }): Promise<void> {
    const data = envelope.data as {
      loanId?: string;
      patronId?: string;
      overdueDays?: number;
      patronName?: string;
      patronEmail?: string;
      patronUserId?: string;
    };
    if (
      (envelope.type === EVENT_NAMES.LOAN_RETURNED ||
        envelope.type === EVENT_NAMES.LOAN_OVERDUE) &&
      typeof data.overdueDays === 'number' &&
      data.overdueDays > 0 &&
      data.loanId &&
      data.patronId
    ) {
      await this.finesService.assessFine({
        loanId: data.loanId,
        patronId: data.patronId,
        overdueDays: data.overdueDays,
        reason:
          envelope.type === EVENT_NAMES.LOAN_RETURNED
            ? 'Overdue return'
            : 'Overdue loan',
        ...(data.patronName ? { patronName: data.patronName } : {}),
        ...(data.patronEmail ? { patronEmail: data.patronEmail } : {}),
        ...(data.patronUserId ? { patronUserId: data.patronUserId } : {}),
      });
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
