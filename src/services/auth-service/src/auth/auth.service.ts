import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { prisma } from '@libtrack/database';
import {
  USER_ROLES,
  type AuthResponse,
  type JwtPayload,
  type UserProfile,
  type UserRole,
} from '@libtrack/contracts';
import { betterAuthInstance } from './better-auth.config';
import { AuditService } from './audit.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { toUserProfile, type UserRecord } from './user.mapper';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();
    const fullName = dto.fullName.trim();

    try {
      await betterAuthInstance.api.signUpEmail({
        body: {
          email,
          password: dto.password,
          name: fullName,
        },
      });
    } catch (error) {
      this.handleBetterAuthError(error, 'Registration failed');
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new BadRequestException('Registration did not create a user account');
    }

    await this.auditService.record({
      actorId: user.id,
      action: 'auth.register',
      entityType: 'User',
      entityId: user.id,
      metadata: { email: user.email },
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });

    // Reject missing/inactive accounts before Better Auth creates a session.
    if (!existing || !existing.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    try {
      const result = await betterAuthInstance.api.signInEmail({
        body: {
          email,
          password: dto.password,
        },
      });
      const signedInUser = (result as { user?: { id?: string } } | null)?.user;
      if (!signedInUser?.id) {
        throw new UnauthorizedException('Invalid email or password');
      }
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.handleBetterAuthError(error, 'Invalid email or password', true);
    }

    const user = await prisma.user.update({
      where: { id: existing.id },
      data: { lastLoginAt: new Date() },
    });

    await this.auditService.record({
      actorId: user.id,
      action: 'auth.login',
      entityType: 'User',
      entityId: user.id,
      metadata: { email: user.email },
    });

    return this.buildAuthResponse(user);
  }

  async getProfile(userId: string): Promise<UserProfile> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toUserProfile(user);
  }

  private async buildAuthResponse(user: UserRecord): Promise<AuthResponse> {
    const role = this.normalizeRole(user.role);
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role,
      name: user.name,
      fullName: user.name,
    };
    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN') ?? '24h';
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
      user: toUserProfile({ ...user, role }),
    };
  }

  private normalizeRole(role: string): UserRole {
    if ((USER_ROLES as readonly string[]).includes(role)) {
      return role as UserRole;
    }
    return 'PATRON';
  }

  private handleBetterAuthError(error: unknown, fallbackMessage: string, unauthorizedOnFailure = false): never {
    const err = error as {
      status?: string | number;
      body?: { message?: string; code?: string };
      message?: string;
    };
    const status = String(err?.status ?? '').toUpperCase();
    const message = err?.body?.message ?? err?.message ?? fallbackMessage;

    if (
      status.includes('CONFLICT') ||
      /already exists|already registered|user with this email/i.test(message)
    ) {
      throw new ConflictException('Email is already registered');
    }
    if (
      unauthorizedOnFailure ||
      status.includes('UNAUTHORIZED') ||
      status.includes('INVALID')
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (status.includes('UNPROCESSABLE') || status.includes('BAD_REQUEST')) {
      throw new BadRequestException(message);
    }
    throw new BadRequestException(message);
  }
}
