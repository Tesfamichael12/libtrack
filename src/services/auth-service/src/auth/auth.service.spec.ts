import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { prisma } from '@libtrack/database';
import { betterAuthInstance } from './better-auth.config';
import { AuditService } from './audit.service';
import { AuthService } from './auth.service';

jest.mock('@libtrack/database', () => ({
  prisma: {
    user: { findUnique: jest.fn(), update: jest.fn() },
    auditLog: { create: jest.fn() },
  },
}));

jest.mock('./better-auth.config', () => ({
  betterAuthInstance: {
    api: {
      signUpEmail: jest.fn(),
      signInEmail: jest.fn(),
    },
  },
}));

const prismaMock = prisma as unknown as {
  user: { findUnique: jest.Mock; update: jest.Mock };
};
const authApiMock = betterAuthInstance.api as unknown as {
  signUpEmail: jest.Mock;
  signInEmail: jest.Mock;
};
const signAsyncMock = jest.fn();
const jwtService = { signAsync: signAsyncMock } as unknown as JwtService;
const configService = {
  get: jest.fn((key: string) => (key === 'JWT_EXPIRES_IN' ? '24h' : undefined)),
} as unknown as ConfigService;
const auditRecordMock = jest.fn();
const auditService = { record: auditRecordMock } as unknown as AuditService;

const baseUser = {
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

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    signAsyncMock.mockResolvedValue('signed.jwt.token');
    auditRecordMock.mockResolvedValue(undefined);
    service = new AuthService(jwtService, configService, auditService);
  });

  it('registers via Better Auth and returns a JWT with a sanitized profile', async () => {
    authApiMock.signUpEmail.mockResolvedValue({ user: { id: baseUser.id } });
    prismaMock.user.findUnique.mockResolvedValue(baseUser);

    const result = await service.register({
      fullName: ' Test Patron ',
      email: 'Patron@LibTrack.test',
      password: 'Password123!',
    });

    expect(authApiMock.signUpEmail).toHaveBeenCalledWith({
      body: {
        email: 'patron@libtrack.test',
        password: 'Password123!',
        name: 'Test Patron',
      },
    });
    expect(signAsyncMock).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: baseUser.id,
        email: baseUser.email,
        role: 'PATRON',
        fullName: 'Test Patron',
      }),
    );
    expect(result.accessToken).toBe('signed.jwt.token');
    expect(result.tokenType).toBe('Bearer');
    expect(result.user.fullName).toBe('Test Patron');
    expect(auditRecordMock).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'auth.register', actorId: baseUser.id }),
    );
  });

  it('maps Better Auth duplicate-email failures to ConflictException', async () => {
    authApiMock.signUpEmail.mockRejectedValue({
      status: 'CONFLICT',
      message: 'User already exists',
    });

    await expect(
      service.register({
        fullName: 'Test Patron',
        email: 'patron@libtrack.test',
        password: 'Password123!',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('logs in an active user and updates lastLoginAt', async () => {
    const loggedIn = {
      ...baseUser,
      lastLoginAt: new Date('2026-01-02T00:00:00.000Z'),
    };
    prismaMock.user.findUnique.mockResolvedValue(baseUser);
    authApiMock.signInEmail.mockResolvedValue({ user: { id: baseUser.id } });
    prismaMock.user.update.mockResolvedValue(loggedIn);

    const result = await service.login({
      email: 'PATRON@libtrack.test',
      password: 'Password123!',
    });

    expect(authApiMock.signInEmail).toHaveBeenCalledWith({
      body: { email: 'patron@libtrack.test', password: 'Password123!' },
    });
    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: baseUser.id },
        data: { lastLoginAt: expect.any(Date) },
      }),
    );
    expect(result.accessToken).toBe('signed.jwt.token');
    expect(result.user.lastLoginAt).toBe('2026-01-02T00:00:00.000Z');
    expect(auditRecordMock).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'auth.login', actorId: baseUser.id }),
    );
  });

  it('rejects inactive users before calling Better Auth', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ ...baseUser, isActive: false });

    await expect(
      service.login({ email: baseUser.email, password: 'Password123!' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(authApiMock.signInEmail).not.toHaveBeenCalled();
  });

  it('maps invalid credentials to UnauthorizedException', async () => {
    prismaMock.user.findUnique.mockResolvedValue(baseUser);
    authApiMock.signInEmail.mockRejectedValue({
      status: 'UNAUTHORIZED',
      message: 'Invalid email or password',
    });

    await expect(
      service.login({ email: baseUser.email, password: 'WrongPassword!' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('throws NotFoundException when a profile is missing', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(service.getProfile('missing-user')).rejects.toBeInstanceOf(NotFoundException);
  });
});
