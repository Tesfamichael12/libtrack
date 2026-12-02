import { BadRequestException, NotFoundException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import type { AuthenticatedUser } from '@libtrack/contracts';
import { AuditService } from './audit.service';
import { UsersService } from './users.service';

jest.mock('@libtrack/database', () => ({
  prisma: {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

const prismaMock = prisma as unknown as {
  user: { findMany: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
};
const auditRecordMock = jest.fn();
const auditService = { record: auditRecordMock } as unknown as AuditService;

const actor: AuthenticatedUser = {
  id: 'admin-1',
  email: 'admin@libtrack.test',
  fullName: 'Admin User',
  role: 'ADMIN',
};

const userRow = {
  id: 'user-1',
  name: 'Test Patron',
  email: 'patron@libtrack.test',
  emailVerified: false,
  role: 'PATRON',
  isActive: true,
  lastLoginAt: null as Date | null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    auditRecordMock.mockResolvedValue(undefined);
    service = new UsersService(auditService);
  });

  it('lists users as sanitized profiles', async () => {
    prismaMock.user.findMany.mockResolvedValue([userRow]);

    const result = await service.listUsers();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 'user-1',
      email: 'patron@libtrack.test',
      fullName: 'Test Patron',
      role: 'PATRON',
      isActive: true,
    });
    expect((result[0] as unknown as Record<string, unknown>).password).toBeUndefined();
  });

  it('throws NotFoundException for an unknown user', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(service.getUser('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates a role and active flag, then records an audit event', async () => {
    const updated = {
      ...userRow,
      role: 'LIBRARIAN',
      isActive: true,
    };
    prismaMock.user.findUnique.mockResolvedValue(userRow);
    prismaMock.user.update.mockResolvedValue(updated);

    const result = await service.updateUserRole('user-1', { role: 'LIBRARIAN' }, actor);

    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { role: 'LIBRARIAN', isActive: true },
    });
    expect(result.role).toBe('LIBRARIAN');
    expect(auditRecordMock).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: actor.id,
        action: 'user.role.updated',
        entityId: 'user-1',
      }),
    );
  });

  it('rejects an empty update payload', async () => {
    await expect(service.updateUserRole('user-1', {}, actor)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('prevents an administrator from deactivating or demoting themselves', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      ...userRow,
      id: actor.id,
      role: 'ADMIN',
    });

    await expect(
      service.updateUserRole(actor.id, { isActive: false }, actor),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.updateUserRole(actor.id, { role: 'LIBRARIAN' }, actor),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws NotFoundException when updating a missing user', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(
      service.updateUserRole('missing', { role: 'LIBRARIAN' }, actor),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
