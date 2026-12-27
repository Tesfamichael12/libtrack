import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import type {
  AuthenticatedUser,
  NotificationProfile,
} from '@libtrack/contracts';
import type { EventEnvelope } from '@libtrack/service-kit';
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
  constructor(private readonly mailService: MailService) {}

  async handleEvent(envelope: EventEnvelope): Promise<void> {
    const data = (envelope.data ?? {}) as Record<string, unknown>;
    const template = buildNotificationTemplate(envelope.type, data);
    if (!template) return;

    const recipient = await this.resolveRecipient(data);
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

  async listForUser(actor: AuthenticatedUser): Promise<NotificationProfile[]> {
    const where = await this.buildOwnershipWhere(actor);
    const notifications = await prisma.notification.findMany({
      where: where as any,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return notifications.map((record) => toNotificationProfile(record as NotificationRecord));
  }

  async unreadCount(actor: AuthenticatedUser): Promise<{ unread: number }> {
    const where = await this.buildOwnershipWhere(actor);
    const unread = await prisma.notification.count({
      where: { ...(where as any), status: { not: 'READ' } },
    });
    return { unread };
  }

  async markRead(id: string, actor: AuthenticatedUser): Promise<NotificationProfile> {
    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    const patron = await prisma.patron.findUnique({ where: { userId: actor.id } });
    const owns =
      notification.userId === actor.id ||
      (!!patron && notification.patronId === patron.id);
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

  private async buildOwnershipWhere(actor: AuthenticatedUser): Promise<Record<string, unknown>> {
    const patron = await prisma.patron.findUnique({ where: { userId: actor.id } });
    if (!patron) {
      return { userId: actor.id };
    }
    return {
      OR: [{ userId: actor.id }, { patronId: patron.id }],
    };
  }

  private async resolveRecipient(data: Record<string, unknown>): Promise<Recipient> {
    let patronId =
      typeof data.patronId === 'string' && data.patronId ? data.patronId : undefined;
    let userId =
      typeof data.patronUserId === 'string' && data.patronUserId
        ? data.patronUserId
        : typeof data.userId === 'string' && data.userId
          ? data.userId
          : undefined;
    let email =
      typeof data.patronEmail === 'string' && data.patronEmail
        ? data.patronEmail
        : typeof data.email === 'string' && data.email
          ? data.email
          : undefined;

    if (patronId && (!userId || !email)) {
      const patron = await prisma.patron.findUnique({ where: { id: patronId } });
      if (patron) {
        userId = userId ?? patron.userId;
        email = email ?? patron.email;
      }
    }

    if (!patronId && userId) {
      const patron = await prisma.patron.findUnique({ where: { userId } });
      if (patron) {
        patronId = patron.id;
        email = email ?? patron.email;
      }
    }

    return { patronId, userId, email };
  }
}
