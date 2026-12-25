import { randomUUID } from 'node:crypto';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import type { EventName, ServiceName } from '@libtrack/contracts';

export const EVENTS_STREAM = 'libtrack:events';

export interface EventEnvelope<T = unknown> {
  id: string;
  type: EventName;
  source: ServiceName;
  timestamp: string;
  data: T;
}

export interface StreamEventMessage {
  id: string;
  envelope: EventEnvelope;
}

@Injectable()
export class EventsService implements OnModuleDestroy {
  private readonly logger = new Logger(EventsService.name);
  private client: Redis | null = null;

  private async getClient(): Promise<Redis> {
    if (!this.client) {
      this.client = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 3000,
      });
      this.client.on('error', (error) => {
        this.logger.debug(`Redis client error: ${error.message}`);
      });
    }
    if (this.client.status === 'wait') {
      await this.client.connect();
    }
    return this.client;
  }

  async publish<T>(type: EventName, data: T, source: ServiceName): Promise<string | null> {
    const envelope: EventEnvelope<T> = {
      id: randomUUID(),
      type,
      source,
      timestamp: new Date().toISOString(),
      data,
    };
    try {
      const client = await this.getClient();
      return await client.xadd(
        EVENTS_STREAM,
        '*',
        'event',
        type,
        'payload',
        JSON.stringify(envelope),
      );
    } catch (error) {
      this.logger.warn(
        `Event publish failed (${type}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  async ensureConsumerGroup(group: string): Promise<void> {
    try {
      const client = await this.getClient();
      await client.xgroup('CREATE', EVENTS_STREAM, group, '0', 'MKSTREAM');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes('BUSYGROUP')) {
        this.logger.warn(`Could not create consumer group ${group}: ${message}`);
      }
    }
  }

  async readGroup(
    group: string,
    consumer: string,
    count = 20,
    blockMs = 2000,
  ): Promise<StreamEventMessage[]> {
    try {
      const client = await this.getClient();
      const result = (await client.xreadgroup(
        'GROUP',
        group,
        consumer,
        'COUNT',
        count,
        'BLOCK',
        blockMs,
        'STREAMS',
        EVENTS_STREAM,
        '>',
      )) as unknown;

      if (!Array.isArray(result) || result.length === 0) {
        return [];
      }
      const streamEntry = result[0] as unknown;
      if (!Array.isArray(streamEntry)) {
        return [];
      }
      const entries = streamEntry[1] as unknown;
      if (!Array.isArray(entries)) {
        return [];
      }

      const messages: StreamEventMessage[] = [];
      for (const entry of entries) {
        if (!Array.isArray(entry)) continue;
        const id = String(entry[0]);
        const fields = (entry[1] as unknown[]) ?? [];
        let payload = '';
        for (let index = 0; index < fields.length - 1; index += 2) {
          if (fields[index] === 'payload' && typeof fields[index + 1] === 'string') {
            payload = fields[index + 1] as string;
          }
        }
        try {
          const envelope = JSON.parse(payload) as EventEnvelope;
          messages.push({ id, envelope });
        } catch {
          this.logger.warn(`Skipping malformed event payload at stream id ${id}`);
        }
      }
      return messages;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes('NOGROUP')) {
        this.logger.debug(`Event read skipped: ${message}`);
      }
      return [];
    }
  }

  async ack(group: string, id: string): Promise<void> {
    try {
      const client = await this.getClient();
      await client.xack(EVENTS_STREAM, group, id);
    } catch (error) {
      this.logger.warn(
        `Could not acknowledge event ${id}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      this.client.disconnect();
      this.client = null;
    }
  }
}
