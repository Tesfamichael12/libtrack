import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import type {
  AuthenticatedUser,
  NotificationProfile,
} from '@libtrack/contracts';
import type { EventEnvelope } from '@libtrack/service-kit';
import { PatronClient } from './clients/patron.client';
import { MailService } from './mail.service';
import { toNotificationProfile, type NotificationRecord } from './notification.mapper';
import { buildNotificationTemplate } from './notification.templates';

interface Recipient {
  patronId?: string;
  userId?: string;
  email?: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    private readonly mailService: MailService,
    private readonly patronClient: PatronClient,
  ) {}

  async handleEvent(envelope: EventEnvelope): Promise<void> {
    const data = (envelope.data ?? {}) as Record<string, unknown>;
    const template = buildNotificationTemplate(envelope.type, data);
    if (!template) return;

    const recipient = this.resolveRecipient(data);
    if (!recipient.patronId && !recipient.userId) return;

    const notification = await prisma.notification.create({
      data: {
        userId: recipient.userId ?? null,
        patronId: recipient.patronId ?? null,
        type: template.type,
        channel: 'IN_APP',
        subject: template.subject,
        body: template.body,
        status: 'PENDING',
      },
    });

    const delivered = recipient.email
      ? await this.mailService.send(recipient.email, template.subject, template.body)
      : false;

    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: delivered ? 'SENT' : recipient.email ? 'FAILED' : 'PENDING',
        sentAt: delivered ? new Date() : null,
      },
    });
  }

  async listForUser(
    actor: AuthenticatedUser,
    authorization?: string,
  ): Promise<NotificationProfile[]> {
    const where = await this.buildOwnershipWhere(actor, authorization);
    const notifications = await prisma.notification.findMany({
      where: where as any,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return notifications.map((record) => toNotificationProfile(record as NotificationRecord));
  }

  async unreadCount(
    actor: AuthenticatedUser,
    authorization?: string,
  ): Promise<{ unread: number }> {
    const where = await this.buildOwnershipWhere(actor, authorization);
    const unread = await prisma.notification.count({
      where: { ...(where as any), status: { not: 'READ' } },
    });
    return { unread };
  }

  async markRead(
    id: string,
    actor: AuthenticatedUser,
    authorization?: string,
  ): Promise<NotificationProfile> {
    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    const patronId = await this.resolvePatronId(actor, authorization);
    const owns =
      notification.userId === actor.id ||
      (!!patronId && notification.patronId === patronId);
    if (!owns) {
      throw new ForbiddenException('You can only update your own notifications');
    }

    if (notification.status === 'READ') {
      return toNotificationProfile(notification as NotificationRecord);
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { status: 'READ', readAt: new Date() },
    });
    return toNotificationProfile(updated as NotificationRecord);
  }

  private async buildOwnershipWhere(
    actor: AuthenticatedUser,
    authorization?: string,
  ): Promise<Record<string, unknown>> {
    const patronId = await this.resolvePatronId(actor, authorization);
    if (!patronId) {
      return { userId: actor.id };
    }
    return {
      OR: [{ userId: actor.id }, { patronId }],
    };
  }

  /**
   * Resolve the calling patron's id through patron-service's public REST interface.
   * Staff notifications are keyed by userId and have no patron profile requirement.
   */
  private async resolvePatronId(
    actor: AuthenticatedUser,
    authorization?: string,
  ): Promise<string | null> {
    if (actor.role !== 'PATRON' || !authorization) return null;
    try {
      const patron = await this.patronClient.getMe(authorization);
      return patron.id;
    } catch {
      return null;
    }
  }

  /**
   * Recipient data comes from the event payload produced by the owning service.
   * Notification-service never reads another service's patron table.
   */
  private resolveRecipient(data: Record<string, unknown>): Recipient {
    const patronId =
      typeof data.patronId === 'string' && data.patronId ? data.patronId : undefined;
    const userId =
      typeof data.patronUserId === 'string' && data.patronUserId
        ? data.patronUserId
        : typeof data.userId === 'string' && data.userId
          ? data.userId
          : undefined;
    const email =
      typeof data.patronEmail === 'string' && data.patronEmail
        ? data.patronEmail
        : typeof data.email === 'string' && data.email
          ? data.email
          : undefined;
    return { patronId, userId, email };
  }
}
