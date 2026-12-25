import { Injectable, Logger } from '@nestjs/common';
import { prisma } from '@libtrack/database';

export interface AuditRecordInput {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  async record(input: AuditRecordInput): Promise<void> {
    try {
      await prisma.auditLog.create({
        data: {
          actorId: input.actorId ?? null,
          action: input.action,
          entityType: input.entityType,
          entityId: input.entityId ?? null,
          metadata: (input.metadata ?? undefined) as any,
        },
      });
    } catch (error) {
      // Audit persistence must never break a successful authentication operation.
      this.logger.error(
        `Failed to persist audit event "${input.action}"`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
