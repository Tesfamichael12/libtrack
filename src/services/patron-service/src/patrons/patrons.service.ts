import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { prisma } from '@libtrack/database';
import {
  EVENT_NAMES,
  USER_ROLES,
  type AuthenticatedUser,
  type PatronEligibility,
  type PatronProfile,
  type PatronStatus,
} from '@libtrack/contracts';
import { AuditService, EventsService } from '@libtrack/service-kit';
import { DirectoryClient, type UserIdentity } from './clients/directory.client';
import { CreatePatronDto } from './dto/create-patron.dto';
import { UpdatePatronDto } from './dto/update-patron.dto';
import { toPatronProfile, type PatronRecord } from './patron.mapper';

const MAX_ACTIVE_LOANS = Number(process.env.MAX_ACTIVE_LOANS ?? 3);
const MEMBERSHIP_DURATION_MS = 365 * 24 * 60 * 60 * 1000;

@Injectable()
export class PatronsService {
  constructor(
    private readonly eventsService: EventsService,
    private readonly auditService: AuditService,
    private readonly directoryClient: DirectoryClient,
  ) {}

  async listPatrons(options: {
    status?: string;
    q?: string;
    limit?: string;
    offset?: string;
  }): Promise<PatronProfile[]> {
    const where: Record<string, unknown> = {};

    if (options.status) {
      const status = options.status.toUpperCase();
      if (!['ACTIVE', 'SUSPENDED', 'EXPIRED'].includes(status)) {
        throw new BadRequestException('Invalid patron status filter');
      }
      where.status = status as PatronStatus;
    }

    const q = options.q?.trim();
    if (q) {
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { membershipNumber: { contains: q, mode: 'insensitive' } },
      ];
    }

    const take = this.parseBoundedInteger(options.limit, 20, 1, 100);
    const skip = this.parseBoundedInteger(options.offset, 0, 0, 100000);

    const patrons = await prisma.patron.findMany({
      where: where as any,
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    });

    return patrons.map((patron) => toPatronProfile(patron as PatronRecord));
  }

  async createPatron(
    dto: CreatePatronDto,
    actor?: AuthenticatedUser,
    authorization?: string,
  ): Promise<PatronProfile> {
    let user: UserIdentity;
    try {
      user = await this.directoryClient.getUser(dto.userId, authorization);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException('Linked auth user not found');
      }
      throw error;
    }
    if (user.isActive === false) {
      throw new BadRequestException('Linked auth user is inactive');
    }
    return this.createPatronFromIdentity(user, dto, actor);
  }

  private async createPatronFromIdentity(
    user: UserIdentity,
    dto: CreatePatronDto,
    actor?: AuthenticatedUser,
  ): Promise<PatronProfile> {
    const existing = await prisma.patron.findUnique({ where: { userId: dto.userId } });
    if (existing) {
      throw new ConflictException('A patron profile already exists for this user');
    }

    const membershipNumber = await this.generateMembershipNumber();
    const now = new Date();
    const expiresAt = dto.expiresAt
      ? new Date(dto.expiresAt)
      : new Date(now.getTime() + MEMBERSHIP_DURATION_MS);

    if (Number.isNaN(expiresAt.getTime())) {
      throw new BadRequestException('Invalid expiresAt date');
    }

    const patron = await prisma.patron.create({
      data: {
        userId: user.id,
        membershipNumber,
        fullName: dto.fullName?.trim() || user.name,
        email: dto.email?.trim().toLowerCase() || user.email,
        phone: dto.phone?.trim() || null,
        status: 'ACTIVE',
        expiresAt,
      },
    });

    await this.auditService.record({
      actorId: actor?.id ?? user.id,
      action: 'patron.created',
      entityType: 'Patron',
      entityId: patron.id,
      metadata: {
        userId: patron.userId,
        membershipNumber: patron.membershipNumber,
      },
    });

    await this.eventsService.publish(
      EVENT_NAMES.PATRON_REGISTERED,
      {
        patronId: patron.id,
        userId: patron.userId,
        membershipNumber: patron.membershipNumber,
        fullName: patron.fullName,
        email: patron.email,
      },
      'patron-service',
    );

    return toPatronProfile(patron as PatronRecord);
  }

  async getOrCreateForUser(user: AuthenticatedUser): Promise<PatronProfile> {
    const existing = await prisma.patron.findUnique({ where: { userId: user.id } });
    if (existing) {
      return toPatronProfile(existing as PatronRecord);
    }

    return this.createPatronFromIdentity(
      { id: user.id, name: user.fullName, email: user.email },
      { userId: user.id, fullName: user.fullName, email: user.email },
      user,
    );
  }

  async getPatron(id: string): Promise<PatronProfile> {
    const patron = await prisma.patron.findUnique({ where: { id } });
    if (!patron) {
      throw new NotFoundException('Patron not found');
    }
    return toPatronProfile(patron as PatronRecord);
  }

  async updatePatron(
    id: string,
    dto: UpdatePatronDto,
    actor?: AuthenticatedUser,
  ): Promise<PatronProfile> {
    if (
      dto.fullName === undefined &&
      dto.phone === undefined &&
      dto.status === undefined &&
      dto.expiresAt === undefined
    ) {
      throw new BadRequestException('Provide at least one field to update');
    }

    const existing = await prisma.patron.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Patron not found');
    }

    const data: Record<string, unknown> = {};
    if (dto.fullName !== undefined) data.fullName = dto.fullName.trim();
    if (dto.phone !== undefined) data.phone = dto.phone.trim() || null;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.expiresAt !== undefined) {
      const expiresAt = new Date(dto.expiresAt);
      if (Number.isNaN(expiresAt.getTime())) {
        throw new BadRequestException('Invalid expiresAt date');
      }
      data.expiresAt = expiresAt;
    }

    const updated = await prisma.patron.update({ where: { id }, data: data as any });

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'patron.updated',
      entityType: 'Patron',
      entityId: id,
      metadata: {
        before: {
          fullName: existing.fullName,
          phone: existing.phone,
          status: existing.status,
          expiresAt: existing.expiresAt?.toISOString() ?? null,
        },
        after: {
          fullName: updated.fullName,
          phone: updated.phone,
          status: updated.status,
          expiresAt: updated.expiresAt?.toISOString() ?? null,
        },
      },
    });

    return toPatronProfile(updated as PatronRecord);
  }

  async getEligibility(id: string, authorization?: string): Promise<PatronEligibility> {
    const patron = await prisma.patron.findUnique({ where: { id } });
    if (!patron) {
      throw new NotFoundException('Patron not found');
    }

    const [activeLoans, pendingFines] = await Promise.all([
      this.directoryClient.getActiveLoanCount(id, authorization),
      this.directoryClient.getPendingFineCount(id, authorization),
    ]);

    const reasons: string[] = [];
    if (patron.status !== 'ACTIVE') {
      reasons.push(`Patron status is ${patron.status}`);
    }
    if (patron.expiresAt && patron.expiresAt.getTime() < Date.now()) {
      reasons.push('Membership has expired');
    }
    if (activeLoans >= MAX_ACTIVE_LOANS) {
      reasons.push(`Active loan limit reached (${MAX_ACTIVE_LOANS})`);
    }
    if (pendingFines > 0) {
      reasons.push(`${pendingFines} unpaid fine(s) remain`);
    }

    return {
      patron: toPatronProfile(patron as PatronRecord),
      eligible: reasons.length === 0,
      reasons,
      activeLoans,
      pendingFines,
      maxActiveLoans: MAX_ACTIVE_LOANS,
    };
  }

  private async generateMembershipNumber(): Promise<string> {
    const year = new Date().getFullYear();
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const suffix = randomBytes(3).toString('hex').toUpperCase();
      const membershipNumber = `LT-${year}-${suffix}`;
      const existing = await prisma.patron.findUnique({ where: { membershipNumber } });
      if (!existing) {
        return membershipNumber;
      }
    }
    throw new ConflictException('Unable to allocate a unique membership number');
  }

  private parseBoundedInteger(
    value: string | undefined,
    fallback: number,
    min: number,
    max: number,
  ): number {
    if (value === undefined || value === '') return fallback;
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  }
}
