import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import { AuditService, EventsService } from '@libtrack/service-kit';
import { PatronsService } from './patrons.service';

jest.mock('@libtrack/database', () => ({
  prisma: {
    user: { findUnique: jest.fn() },
    patron: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    loan: { count: jest.fn() },
    fine: { count: jest.fn() },
  },
}));

const prismaMock = prisma as unknown as {
  user: { findUnique: jest.Mock };
  patron: {
    findUnique: jest.Mock;
    findMany: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
  loan: { count: jest.Mock };
  fine: { count: jest.Mock };
};
const eventsMock = { publish: jest.fn() };
const auditMock = { record: jest.fn() };
const eventsService = eventsMock as unknown as EventsService;
const auditService = auditMock as unknown as AuditService;

const userRow = { id: 'user-1', name: 'Selam Test', email: 'selam@libtrack.test' };
const patronRow = {
  id: 'patron-1',
  userId: 'user-1',
  membershipNumber: 'LT-2026-ABC123',
  fullName: 'Selam Test',
  email: 'selam@libtrack.test',
  phone: null as string | null,
  status: 'ACTIVE',
  joinedAt: new Date('2026-01-01T00:00:00.000Z'),
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};
const actor = {
  id: 'staff-1',
  email: 'staff@libtrack.test',
  fullName: 'Staff User',
  role: 'LIBRARIAN' as const,
};

describe('PatronsService', () => {
  let service: PatronsService;

  beforeEach(() => {
    jest.clearAllMocks();
    eventsMock.publish.mockResolvedValue('1-0');
    auditMock.record.mockResolvedValue(undefined);
    service = new PatronsService(eventsService, auditService);
  });

  it('lists patrons with filters and clamped pagination', async () => {
    prismaMock.patron.findMany.mockResolvedValue([patronRow]);

    const result = await service.listPatrons({
      status: 'active',
      q: 'selam',
      limit: '250',
      offset: '-5',
    });

    expect(prismaMock.patron.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 100,
        skip: 0,
        orderBy: { createdAt: 'desc' },
      }),
    );
    expect(result[0]).toMatchObject({
      id: 'patron-1',
      membershipNumber: 'LT-2026-ABC123',
      status: 'ACTIVE',
    });
  });

  it('rejects an invalid status filter', async () => {
    await expect(service.listPatrons({ status: 'LOST' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('creates a patron linked to an auth user and publishes patron.registered', async () => {
    prismaMock.user.findUnique.mockResolvedValue(userRow);
    prismaMock.patron.findUnique
      .mockResolvedValueOnce(null) // no existing userId
      .mockResolvedValueOnce(null); // membership number free
    prismaMock.patron.create.mockResolvedValue(patronRow);

    const result = await service.createPatron({ userId: 'user-1', phone: '+251900000000' }, actor);

    expect(prismaMock.patron.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-1',
          fullName: 'Selam Test',
          email: 'selam@libtrack.test',
          status: 'ACTIVE',
        }),
      }),
    );
    expect(result.membershipNumber).toBe('LT-2026-ABC123');
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'patron.created', entityId: 'patron-1' }),
    );
    expect(eventsMock.publish).toHaveBeenCalledWith(
      'patron.registered',
      expect.objectContaining({ patronId: 'patron-1', userId: 'user-1' }),
      'patron-service',
    );
  });

  it('rejects duplicate patron profile for the same user', async () => {
    prismaMock.user.findUnique.mockResolvedValue(userRow);
    prismaMock.patron.findUnique.mockResolvedValueOnce(patronRow);

    await expect(service.createPatron({ userId: 'user-1' }, actor)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('throws NotFound when linked auth user does not exist', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(service.createPatron({ userId: 'missing' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('returns an existing patron from getOrCreateForUser', async () => {
    prismaMock.patron.findUnique.mockResolvedValue(patronRow);

    const result = await service.getOrCreateForUser({
      id: 'user-1',
      email: userRow.email,
      fullName: userRow.name,
      role: 'PATRON',
    });

    expect(result.id).toBe('patron-1');
  });

  it('reports eligible for an active, non-expired patron below limits', async () => {
    prismaMock.patron.findUnique.mockResolvedValue(patronRow);
    prismaMock.loan.count.mockResolvedValue(1);
    prismaMock.fine.count.mockResolvedValue(0);

    const result = await service.getEligibility('patron-1');

    expect(result.eligible).toBe(true);
    expect(result.reasons).toEqual([]);
    expect(result.activeLoans).toBe(1);
    expect(result.maxActiveLoans).toBe(3);
  });

  it('reports blocking reasons for suspended patrons, loan limit and unpaid fines', async () => {
    prismaMock.patron.findUnique.mockResolvedValue({
      ...patronRow,
      status: 'SUSPENDED',
    });
    prismaMock.loan.count.mockResolvedValue(3);
    prismaMock.fine.count.mockResolvedValue(2);

    const result = await service.getEligibility('patron-1');

    expect(result.eligible).toBe(false);
    expect(result.reasons).toEqual(
      expect.arrayContaining([
        'Patron status is SUSPENDED',
        'Active loan limit reached (3)',
        '2 unpaid fine(s) remain',
      ]),
    );
  });

  it('updates a patron and records an audit event', async () => {
    prismaMock.patron.findUnique.mockResolvedValue(patronRow);
    prismaMock.patron.update.mockResolvedValue({ ...patronRow, status: 'SUSPENDED' });

    const result = await service.updatePatron('patron-1', { status: 'SUSPENDED' }, actor);

    expect(result.status).toBe('SUSPENDED');
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'patron.updated',
        actorId: 'staff-1',
        entityId: 'patron-1',
      }),
    );
  });

  it('rejects an empty update payload', async () => {
    await expect(service.updatePatron('patron-1', {}, actor)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
