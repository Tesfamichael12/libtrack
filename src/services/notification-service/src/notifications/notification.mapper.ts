import type {
  NotificationChannel,
  NotificationProfile,
  NotificationStatus,
} from '@libtrack/contracts';

export interface NotificationRecord {
  id: string;
  userId: string | null;
  patronId: string | null;
  type: string;
  channel: string;
  subject: string;
  body: string;
  status: string;
  sentAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
}

export function toNotificationProfile(record: NotificationRecord): NotificationProfile {
  return {
    id: record.id,
    userId: record.userId,
    patronId: record.patronId,
    type: record.type,
    channel: record.channel as NotificationChannel,
    subject: record.subject,
    body: record.body,
    status: record.status as NotificationStatus,
    sentAt: record.sentAt ? record.sentAt.toISOString() : null,
    readAt: record.readAt ? record.readAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
  };
}
