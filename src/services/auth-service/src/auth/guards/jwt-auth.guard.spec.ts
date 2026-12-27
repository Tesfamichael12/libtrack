import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { prisma } from '@libtrack/database';
import { JwtAuthGuard } from './jwt-auth.guard';

jest.mock('@libtrack/database', () => ({
  prisma: {
    user: { findUnique: jest.fn() },
  },
}));

const prismaMock = prisma as unknown as {
  user: { findUnique: jest.Mock };
};

const userRow = {
  id: 'user-1',
  name: 'Test Patron',
  email: 'patron@libtrack.test',
  role: 'PATRON',
  isActive: true,
};

function createContext(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const jwtService = new JwtService({ secret: 'test-secret' });
  const guard = new JwtAuthGuard(jwtService);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects a request without a bearer token', async () => {
    await expect(guard.canActivate(createContext({ headers: {} }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('attaches the active user and accepts a valid token', async () => {
    const token = await jwtService.signAsync({
      sub: userRow.id,
      email: userRow.email,
      role: userRow.role,
      name: userRow.name,
      fullName: userRow.name,
    });
    const request = { headers: { authorization: `Bearer ${token}` } };
    prismaMock.user.findUnique.mockResolvedValue(userRow);

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);
    expect((request as unknown as { user?: unknown }).user).toEqual({
      id: userRow.id,
      email: userRow.email,
      fullName: userRow.name,
      role: 'PATRON',
    });
  });

  it('rejects a token for an inactive user', async () => {
    const token = await jwtService.signAsync({ sub: userRow.id, email: userRow.email });
    prismaMock.user.findUnique.mockResolvedValue({ ...userRow, isActive: false });

    await expect(
      guard.canActivate(createContext({ headers: { authorization: `Bearer ${token}` } })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an invalid token', async () => {
    await expect(
      guard.canActivate(createContext({ headers: { authorization: 'Bearer not-a-jwt' } })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
