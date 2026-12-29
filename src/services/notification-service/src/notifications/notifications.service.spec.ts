import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import { PatronClient } from './clients/patron.client';
import { MailService } from './mail.service';
import { NotificationsService } from './notifications.service';

jest.mock('@libtrack/database', () => ({
  prisma: {
    notification: {
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
    },
  },
}));

const prismaMock = prisma as unknown as {
  notification: {
    create: jest.Mock;
    update: jest.Mock;
    findMany: jest.Mock;
    findUnique: jest.Mock;
    count: jest.Mock;
  };
};
const mailMock = { send: jest.fn() };
const mailService = mailMock as unknown as MailService;
const patronClientMock = { getMe: jest.fn() };

const actor = {
  id: 'user-1',
  email: 'patron@libtrack.test',
  fullName: 'Test Patron',
  role: 'PATRON' as const,
};
const notificationRow = {
  id: 'notif-1',
  userId: 'user-1',
  patronId: 'patron-1',
  type: 'loan.created',
  channel: 'IN_APP',
  subject: 'Book borrowed — due date',
  body: 'Hello Test Patron',
  status: 'PENDING',
  sentAt: null as Date | null,
  readAt: null as Date | null,
  createdAt: new Date('2026-02-01T10:00:00.000Z'),
};

describe('NotificationsService', () => {
  let service: NotificationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    mailMock.send.mockResolvedValue(true);
    patronClientMock.getMe.mockResolvedValue({ id: 'patron-1', userId: 'user-1', email: actor.email, fullName: actor.fullName });
    service = new NotificationsService(mailService, patronClientMock as unknown as PatronClient);
  });

  it('creates a notification from a loan.created event and sends mock email', async () => {
    prismaMock.notification.create.mockResolvedValue(notificationRow);
    prismaMock.notification.update.mockResolvedValue({
      ...notificationRow,
      status: 'SENT',
      sentAt: new Date('2026-02-01T10:00:00.000Z'),
    });

    await service.handleEvent({
      id: 'evt-1',
      type: 'loan.created',
      source: 'circulation-service',
      timestamp: '2026-02-01T10:00:00.000Z',
      data: {
        loanId: 'loan-1',
        patronId: 'patron-1',
        patronUserId: 'user-1',
        patronEmail: 'patron@libtrack.test',
        patronName: 'Test Patron',
        dueAt: '2026-02-15T10:00:00.000Z',
        copyBarcode: 'LT-C-AAAA1111',
      },
    });

    expect(prismaMock.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-1',
          patronId: 'patron-1',
          type: 'loan.created',
          status: 'PENDING',
        }),
      }),
    );
    expect(mailMock.send).toHaveBeenCalledWith(
      'patron@libtrack.test',
      'Book borrowed — due date',
      expect.stringContaining('Test Patron'),
    );
    expect(prismaMock.notification.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SENT' }),
      }),
    );
  });

  it('creates an in-app notification from event payload only (no patron table read)', async () => {
    prismaMock.notification.create.mockResolvedValue({ ...notificationRow, userId: null });
    prismaMock.notification.update.mockResolvedValue({ ...notificationRow, userId: null });

    await service.handleEvent({
      id: 'evt-2',
      type: 'fine.assessed',
      source: 'fine-service',
      timestamp: '2026-02-01T10:00:00.000Z',
      data: { patronId: 'patron-1', amount: 30, reason: 'Overdue' },
    });

    expect(prismaMock.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ patronId: 'patron-1', userId: null, status: 'PENDING' }),
      }),
    );
    expect(mailMock.send).not.toHaveBeenCalled();
  });

  it('marks FAILED when mock email delivery fails, but still creates in-app notification', async () => {
    mailMock.send.mockResolvedValue(false);
    prismaMock.notification.create.mockResolvedValue(notificationRow);
    prismaMock.notification.update.mockResolvedValue({ ...notificationRow, status: 'FAILED' });

    await service.handleEvent({
      id: 'evt-3',
      type: 'fine.paid',
      source: 'fine-service',
      timestamp: '2026-02-01T10:00:00.000Z',
      data: {
        patronId: 'patron-1',
        patronUserId: 'user-1',
        patronEmail: 'patron@libtrack.test',
        patronName: 'Test Patron',
        amount: 30,
        reference: 'PAY-1',
      },
    });

    expect(prismaMock.notification.create).toHaveBeenCalled();
    expect(prismaMock.notification.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'FAILED' }),
      }),
    );
  });

  it('ignores unknown events', async () => {
    await service.handleEvent({
      id: 'evt-unknown',
      type: 'unknown.event' as any,
      source: 'fine-service',
      timestamp: '2026-02-01T10:00:00.000Z',
      data: {},
    });

    expect(prismaMock.notification.create).not.toHaveBeenCalled();
    expect(mailMock.send).not.toHaveBeenCalled();
  });

  it('lists notifications owned by user or linked patron', async () => {
    prismaMock.notification.findMany.mockResolvedValue([notificationRow]);

    const result = await service.listForUser(actor, 'Bearer patron');

    expect(prismaMock.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [{ userId: 'user-1' }, { patronId: 'patron-1' }],
        },
      }),
    );
    expect(result[0].id).toBe('notif-1');
  });

  it('returns unread count using the same ownership filter', async () => {
    prismaMock.notification.count.mockResolvedValue(2);

    const result = await service.unreadCount(actor, 'Bearer patron');

    expect(result).toEqual({ unread: 2 });
    expect(prismaMock.notification.count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [{ userId: 'user-1' }, { patronId: 'patron-1' }],
          status: { not: 'READ' },
        }),
      }),
    );
  });

  it('marks own notification read and rejects others', async () => {
    prismaMock.notification.findUnique.mockResolvedValue(notificationRow);
    prismaMock.notification.update.mockResolvedValue({
      ...notificationRow,
      status: 'READ',
      readAt: new Date('2026-02-02T00:00:00.000Z'),
    });

    const result = await service.markRead('notif-1', actor, 'Bearer patron');
    expect(result.status).toBe('READ');

    prismaMock.notification.findUnique.mockResolvedValue({
      ...notificationRow,
      userId: 'other-user',
      patronId: 'other-patron',
    });
    await expect(service.markRead('notif-1', actor, 'Bearer patron')).rejects.toBeInstanceOf(ForbiddenException);

    prismaMock.notification.findUnique.mockResolvedValue(null);
    await expect(service.markRead('missing', actor, 'Bearer patron')).rejects.toBeInstanceOf(NotFoundException);
  });
});
