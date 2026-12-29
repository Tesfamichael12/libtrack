import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { prisma } from '@libtrack/database';
import {
  EVENT_NAMES,
  LOAN_STATUSES,
  RESERVATION_STATUSES,
  type AuthenticatedUser,
  type LoanProfile,
  type LoanStatus,
  type ReservationProfile,
  type ReservationStatus,
} from '@libtrack/contracts';
import { AuditService, EventsService } from '@libtrack/service-kit';
import { CatalogClient } from './clients/catalog.client';
import { PatronClient } from './clients/patron.client';
import { CreateLoanDto } from './dto/create-loan.dto';
import { CreateReservationDto } from './dto/create-reservation.dto';
import {
  computeOverdueDays,
  DAY_MS,
  toLoanProfile,
  toReservationProfile,
  type LoanRecord,
  type ReservationRecord,
} from './circulation.mapper';

@Injectable()
export class CirculationService {
  private readonly logger = new Logger(CirculationService.name);
  private readonly defaultLoanDays = Number(process.env.DEFAULT_LOAN_DAYS ?? 14);
  private readonly maxLoanDays = Number(process.env.MAX_LOAN_DAYS ?? 60);
  private readonly maxRenewals = Number(process.env.MAX_RENEWALS ?? 2);

  constructor(
    private readonly patronClient: PatronClient,
    private readonly catalogClient: CatalogClient,
    private readonly auditService: AuditService,
    private readonly eventsService: EventsService,
  ) {}

  async listLoans(options: {
    patronId?: string;
    status?: string;
    limit?: string;
    offset?: string;
  }): Promise<LoanProfile[]> {
    const where: Record<string, unknown> = {};
    if (options.patronId) {
      where.patronId = options.patronId;
    }
    if (options.status) {
      const status = options.status.toUpperCase();
      if (!(LOAN_STATUSES as readonly string[]).includes(status)) {
        throw new BadRequestException('Invalid loan status filter');
      }
      where.status = status as LoanStatus;
    }

    const loans = await prisma.loan.findMany({
      where: where as any,
      orderBy: { borrowedAt: 'desc' },
      take: this.parseBoundedInteger(options.limit, 20, 1, 100),
      skip: this.parseBoundedInteger(options.offset, 0, 0, 100000),
    });
    return loans.map((loan) => toLoanProfile(loan as LoanRecord));
  }

  async countActiveLoansForPatron(patronId: string): Promise<number> {
    return prisma.loan.count({
      where: {
        patronId,
        status: { in: ['CHECKED_OUT', 'RENEWED', 'OVERDUE'] as any },
      },
    });
  }

  async getLoan(id: string): Promise<LoanProfile> {
    const loan = await prisma.loan.findUnique({ where: { id } });
    if (!loan) {
      throw new NotFoundException('Loan not found');
    }
    return toLoanProfile(loan as LoanRecord);
  }

  async borrow(
    dto: CreateLoanDto,
    authorization: string | undefined,
    actor?: AuthenticatedUser,
  ): Promise<LoanProfile> {
    const dueDays = this.resolveDueDays(dto.dueDays);

    const eligibility = await this.patronClient.getEligibility(dto.patronId, authorization);
    if (!eligibility.eligible) {
      throw new BadRequestException(
        `Patron is not eligible: ${eligibility.reasons.join('; ')}`,
      );
    }

    const copy = await this.catalogClient.getCopy(dto.copyId, authorization);
    if (copy.status !== 'AVAILABLE') {
      throw new ConflictException(`Book copy is not available (status: ${copy.status})`);
    }

    const now = new Date();
    const dueAt = new Date(now.getTime() + dueDays * DAY_MS);
    const loan = await prisma.loan.create({
      data: {
        copyId: dto.copyId,
        patronId: dto.patronId,
        borrowedAt: now,
        dueAt,
        status: 'CHECKED_OUT',
      },
    });

    try {
      await this.catalogClient.updateCopyStatus(
        dto.copyId,
        'CHECKED_OUT',
        authorization,
        'AVAILABLE',
      );
    } catch (error) {
      // Compensating action: restore the loan record if copy status update fails.
      try {
        await prisma.loan.delete({ where: { id: loan.id } });
      } catch {
        // Ignore cleanup failure and preserve the original catalog error.
      }
      throw error;
    }

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'loan.created',
      entityType: 'Loan',
      entityId: loan.id,
      metadata: {
        patronId: loan.patronId,
        copyId: loan.copyId,
        dueAt: loan.dueAt.toISOString(),
      },
    });

    await this.eventsService.publish(
      EVENT_NAMES.LOAN_CREATED,
      {
        loanId: loan.id,
        copyId: loan.copyId,
        patronId: loan.patronId,
        dueAt: loan.dueAt.toISOString(),
        borrowedAt: loan.borrowedAt.toISOString(),
        patronEmail: eligibility.patron.email,
        patronName: eligibility.patron.fullName,
        patronUserId: eligibility.patron.userId,
        copyBarcode: copy.barcode,
      },
      'circulation-service',
    );

    return toLoanProfile(loan as LoanRecord);
  }

  async returnLoan(
    id: string,
    authorization: string | undefined,
    actor?: AuthenticatedUser,
  ): Promise<LoanProfile> {
    const loan = await prisma.loan.findUnique({ where: { id } });
    if (!loan) {
      throw new NotFoundException('Loan not found');
    }
    if (loan.status === 'RETURNED') {
      throw new ConflictException('Loan has already been returned');
    }

    const now = new Date();
    const changed = await prisma.loan.updateMany({
      where: { id, status: { not: 'RETURNED' } },
      data: { returnedAt: now, status: 'RETURNED' },
    });
    if (changed.count !== 1) {
      throw new ConflictException('Loan has already been returned');
    }
    const updated = { ...loan, returnedAt: now, status: 'RETURNED' };

    try {
      await this.catalogClient.updateCopyStatus(loan.copyId, 'AVAILABLE', authorization);
    } catch (error) {
      this.logger.error(
        `Loan ${id} returned but copy ${loan.copyId} status update failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    const overdueDays = computeOverdueDays(loan.dueAt, now);
    const contact = await this.getPatronContact(loan.patronId, authorization);

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'loan.returned',
      entityType: 'Loan',
      entityId: id,
      metadata: { overdueDays, copyId: loan.copyId, patronId: loan.patronId },
    });

    await this.eventsService.publish(
      EVENT_NAMES.LOAN_RETURNED,
      {
        loanId: id,
        copyId: loan.copyId,
        patronId: loan.patronId,
        dueAt: loan.dueAt.toISOString(),
        returnedAt: now.toISOString(),
        overdueDays,
        ...contact,
      },
      'circulation-service',
    );

    return toLoanProfile(updated as LoanRecord);
  }

  async renewLoan(id: string, actor?: AuthenticatedUser): Promise<LoanProfile> {
    const loan = await prisma.loan.findUnique({ where: { id } });
    if (!loan) {
      throw new NotFoundException('Loan not found');
    }
    if (loan.status === 'RETURNED') {
      throw new ConflictException('Returned loans cannot be renewed');
    }

    const now = new Date();
    if (loan.status === 'OVERDUE' || loan.dueAt.getTime() < now.getTime()) {
      throw new ConflictException('Overdue loans cannot be renewed');
    }
    if (loan.renewalCount >= this.maxRenewals) {
      throw new BadRequestException(
        `Maximum renewals reached (${this.maxRenewals})`,
      );
    }

    const nextDueAt = new Date(loan.dueAt.getTime() + this.defaultLoanDays * DAY_MS);
    const changed = await prisma.loan.updateMany({
      where: {
        id,
        status: { in: ['CHECKED_OUT', 'RENEWED'] as any },
        renewalCount: loan.renewalCount,
        dueAt: loan.dueAt,
      },
      data: {
        dueAt: nextDueAt,
        renewalCount: { increment: 1 },
        status: 'RENEWED',
      },
    });
    if (changed.count !== 1) {
      throw new ConflictException('Loan changed concurrently; refresh and retry');
    }
    const updated = {
      ...loan,
      dueAt: nextDueAt,
      renewalCount: loan.renewalCount + 1,
      status: 'RENEWED',
    };

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'loan.renewed',
      entityType: 'Loan',
      entityId: id,
      metadata: {
        previousDueAt: loan.dueAt.toISOString(),
        nextDueAt: nextDueAt.toISOString(),
        renewalCount: updated.renewalCount,
      },
    });

    return toLoanProfile(updated as LoanRecord);
  }

  async listReservations(options: {
    patronId?: string;
    bookId?: string;
    status?: string;
  }): Promise<ReservationProfile[]> {
    const where: Record<string, unknown> = {};
    if (options.patronId) where.patronId = options.patronId;
    if (options.bookId) where.bookId = options.bookId;
    if (options.status) {
      const status = options.status.toUpperCase();
      if (!(RESERVATION_STATUSES as readonly string[]).includes(status)) {
        throw new BadRequestException('Invalid reservation status filter');
      }
      where.status = status as ReservationStatus;
    }

    const reservations = await prisma.reservation.findMany({
      where: where as any,
      orderBy: { reservedAt: 'desc' },
    });
    return reservations.map((reservation) =>
      toReservationProfile(reservation as ReservationRecord),
    );
  }

  async createReservation(
    dto: CreateReservationDto,
    authorization: string | undefined,
    actor?: AuthenticatedUser,
  ): Promise<ReservationProfile> {
    let patronId: string;

    if (dto.patronId) {
      const eligibility = await this.patronClient.getEligibility(dto.patronId, authorization);
      if (eligibility.patron.status !== 'ACTIVE') {
        throw new BadRequestException('Patron membership is not active');
      }
      patronId = eligibility.patron.id;
    } else {
      const patron = await this.patronClient.getMyPatron(authorization);
      if (patron.status !== 'ACTIVE') {
        throw new BadRequestException('Patron membership is not active');
      }
      patronId = patron.id;
    }

    const book = await this.catalogClient.getBook(dto.bookId, authorization);
    const existing = await prisma.reservation.findFirst({
      where: {
        bookId: book.id,
        patronId,
        status: { in: ['PENDING', 'READY'] as any },
      },
    });
    if (existing) {
      throw new ConflictException('Patron already has an active reservation for this book');
    }

    const pendingCount = await prisma.reservation.count({
      where: { bookId: book.id, status: 'PENDING' as any },
    });
    let reservation;
    try {
      reservation = await prisma.reservation.create({
        data: {
          bookId: book.id,
          patronId,
          status: 'PENDING',
          queuePosition: pendingCount + 1,
        },
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('Patron already has an active reservation for this book');
      }
      throw error;
    }

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'reservation.created',
      entityType: 'Reservation',
      entityId: reservation.id,
      metadata: { bookId: book.id, patronId, queuePosition: reservation.queuePosition },
    });

    return toReservationProfile(reservation as ReservationRecord);
  }

  async markReservationReady(
    id: string,
    actor?: AuthenticatedUser,
    authorization?: string,
  ): Promise<ReservationProfile> {
    const reservation = await prisma.reservation.findUnique({ where: { id } });
    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }
    if (reservation.status !== 'PENDING') {
      throw new ConflictException('Only pending reservations can be marked ready');
    }

    const expiresAt = new Date(Date.now() + 3 * DAY_MS);
    const updated = await prisma.reservation.update({
      where: { id },
      data: { status: 'READY', expiresAt },
    });

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'reservation.ready',
      entityType: 'Reservation',
      entityId: id,
      metadata: { expiresAt: expiresAt.toISOString() },
    });

    const contact = await this.getPatronContact(reservation.patronId, authorization);
    await this.eventsService.publish(
      EVENT_NAMES.RESERVATION_READY,
      {
        reservationId: id,
        bookId: reservation.bookId,
        patronId: reservation.patronId,
        expiresAt: expiresAt.toISOString(),
        ...contact,
      },
      'circulation-service',
    );

    return toReservationProfile(updated as ReservationRecord);
  }

  async cancelReservation(id: string, actor?: AuthenticatedUser): Promise<ReservationProfile> {
    const reservation = await prisma.reservation.findUnique({ where: { id } });
    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }
    if (!['PENDING', 'READY'].includes(reservation.status)) {
      throw new ConflictException('Reservation can no longer be cancelled');
    }

    const updated = await prisma.reservation.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'reservation.cancelled',
      entityType: 'Reservation',
      entityId: id,
    });

    return toReservationProfile(updated as ReservationRecord);
  }

  private resolveDueDays(requested: number | undefined): number {
    const dueDays = requested ?? this.defaultLoanDays;
    if (!Number.isInteger(dueDays) || dueDays < 1 || dueDays > this.maxLoanDays) {
      throw new BadRequestException(`dueDays must be between 1 and ${this.maxLoanDays}`);
    }
    return dueDays;
  }

  private async getPatronContact(
    patronId: string,
    authorization?: string,
  ): Promise<Record<string, string>> {
    if (!authorization) return {};
    try {
      const patron = await this.patronClient.getById(patronId, authorization);
      return {
        patronEmail: patron.email,
        patronName: patron.fullName,
        patronUserId: patron.userId,
      };
    } catch {
      return {};
    }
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
