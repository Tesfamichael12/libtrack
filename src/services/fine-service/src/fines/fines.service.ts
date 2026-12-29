import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { prisma } from '@libtrack/database';
import {
  EVENT_NAMES,
  FINE_STATUSES,
  type AuthenticatedUser,
  type FineProfile,
  type FineStatus,
  type PaymentConfirmationResult,
  type PaymentProfile,
} from '@libtrack/contracts';
import { AuditService, EventsService } from '@libtrack/service-kit';
import { PAYMENT_GATEWAY, type PaymentGateway } from '@libtrack/payment-adapter';
import { PatronClient } from './clients/patron.client';
import { AssessFineDto } from './dto/assess-fine.dto';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
import { toFineProfile, toPaymentProfile, type FineRecord, type PaymentRecord } from './fine.mapper';

type AssessFineInput = AssessFineDto & {
  patronName?: string;
  patronEmail?: string;
  patronUserId?: string;
};

@Injectable()
export class FinesService {
  private readonly dailyRate = Number(process.env.FINE_DAILY_RATE ?? 10);

  constructor(
    @Inject(PAYMENT_GATEWAY) private readonly paymentGateway: PaymentGateway,
    private readonly auditService: AuditService,
    private readonly eventsService: EventsService,
    private readonly patronClient: PatronClient,
  ) {}

  async listFines(options: {
    patronId?: string;
    loanId?: string;
    status?: string;
  }): Promise<FineProfile[]> {
    const where: Record<string, unknown> = {};
    if (options.patronId) where.patronId = options.patronId;
    if (options.loanId) where.loanId = options.loanId;
    if (options.status) {
      const status = options.status.toUpperCase();
      if (!(FINE_STATUSES as readonly string[]).includes(status)) {
        throw new BadRequestException('Invalid fine status filter');
      }
      where.status = status as FineStatus;
    }

    const fines = await prisma.fine.findMany({
      where: where as any,
      orderBy: { assessedAt: 'desc' },
    });
    return fines.map((fine) => toFineProfile(fine as FineRecord));
  }

  async listMyFines(
    actor: AuthenticatedUser,
    authorization?: string,
  ): Promise<FineProfile[]> {
    if (!authorization) return [];
    let patron;
    try {
      patron = await this.patronClient.getMe(authorization);
    } catch (error) {
      if (error instanceof NotFoundException) return [];
      throw error;
    }
    const fines = await prisma.fine.findMany({
      where: { patronId: patron.id },
      orderBy: { assessedAt: 'desc' },
    });
    return fines.map((fine) => toFineProfile(fine as FineRecord));
  }

  async countPendingFinesForPatron(patronId: string): Promise<number> {
    return prisma.fine.count({
      where: {
        patronId,
        status: 'PENDING' as any,
      },
    });
  }

  async getFine(id: string): Promise<FineProfile> {
    const fine = await prisma.fine.findUnique({ where: { id } });
    if (!fine) {
      throw new NotFoundException('Fine not found');
    }
    return toFineProfile(fine as FineRecord);
  }

  async assessFine(
    dto: AssessFineInput,
    actor?: AuthenticatedUser,
    authorization?: string,
  ): Promise<FineProfile> {
    if (!Number.isInteger(dto.overdueDays) || dto.overdueDays < 1 || dto.overdueDays > 365) {
      throw new BadRequestException('overdueDays must be between 1 and 365');
    }

    // Idempotent per loan: repeated events/requests do not create duplicate fines.
    const existing = await prisma.fine.findFirst({ where: { loanId: dto.loanId } });
    if (existing) {
      return toFineProfile(existing as FineRecord);
    }

    const amount = Number((dto.overdueDays * this.dailyRate).toFixed(2));
    if (amount <= 0) {
      throw new BadRequestException('Calculated fine amount must be positive');
    }

    let fine;
    try {
      fine = await prisma.fine.create({
        data: {
          loanId: dto.loanId,
          patronId: dto.patronId,
          amount,
          reason: dto.reason?.trim() || `Overdue fine (${dto.overdueDays} day(s))`,
          status: 'PENDING',
        },
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        const concurrent = await prisma.fine.findFirst({ where: { loanId: dto.loanId } });
        if (concurrent) return toFineProfile(concurrent as FineRecord);
      }
      throw error;
    }

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'fine.assessed',
      entityType: 'Fine',
      entityId: fine.id,
      metadata: {
        loanId: fine.loanId,
        patronId: fine.patronId,
        overdueDays: dto.overdueDays,
        amount,
      },
    });

    const eventContact =
      !actor && !authorization
        ? {
            ...(dto.patronName ? { patronName: dto.patronName } : {}),
            ...(dto.patronEmail ? { patronEmail: dto.patronEmail } : {}),
            ...(dto.patronUserId ? { patronUserId: dto.patronUserId } : {}),
          }
        : {};
    const contact = Object.keys(eventContact).length
      ? eventContact
      : await this.getPatronContact(fine.patronId, authorization, actor);
    await this.eventsService.publish(
      EVENT_NAMES.FINE_ASSESSED,
      {
        fineId: fine.id,
        loanId: fine.loanId,
        patronId: fine.patronId,
        amount,
        overdueDays: dto.overdueDays,
        reason: fine.reason,
        ...contact,
      },
      'fine-service',
    );

    return toFineProfile(fine as FineRecord);
  }

  async waiveFine(id: string, actor?: AuthenticatedUser): Promise<FineProfile> {
    const fine = await prisma.fine.findUnique({ where: { id } });
    if (!fine) {
      throw new NotFoundException('Fine not found');
    }
    if (fine.status !== 'PENDING') {
      throw new ConflictException('Only pending fines can be waived');
    }

    const updated = await prisma.fine.update({
      where: { id },
      data: { status: 'WAIVED' },
    });

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'fine.waived',
      entityType: 'Fine',
      entityId: id,
      metadata: { amount: Number(fine.amount) },
    });

    return toFineProfile(updated as FineRecord);
  }

  async initiatePayment(
    dto: InitiatePaymentDto,
    actor: AuthenticatedUser,
    authorization?: string,
  ): Promise<PaymentProfile> {
    const fine = await prisma.fine.findUnique({ where: { id: dto.fineId } });
    if (!fine) {
      throw new NotFoundException('Fine not found');
    }
    if (fine.status === 'PAID') {
      throw new ConflictException('Fine is already paid');
    }
    if (fine.status === 'WAIVED') {
      throw new BadRequestException('Waived fines cannot be paid');
    }

    await this.assertPatronOwnsFine(actor, fine.patronId, authorization);

    const existing = await prisma.payment.findFirst({
      where: { fineId: fine.id, status: 'PENDING' as any },
    });
    if (existing) {
      return toPaymentProfile(existing as PaymentRecord);
    }

    const reference = `PAY-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
    const amount = Number(fine.amount);
    const gatewayResult = await this.paymentGateway.initiate({
      reference,
      fineId: fine.id,
      amount,
    });

    let payment;
    try {
      payment = await prisma.payment.create({
        data: {
          fineId: fine.id,
          amount,
          provider: this.paymentGateway.provider,
          reference: gatewayResult.reference,
          status: gatewayResult.status,
        },
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        const concurrent = await prisma.payment.findFirst({
          where: { fineId: fine.id, status: 'PENDING' as any },
        });
        if (concurrent) return toPaymentProfile(concurrent as PaymentRecord);
      }
      throw error;
    }

    await this.auditService.record({
      actorId: actor.id,
      action: 'payment.initiated',
      entityType: 'Payment',
      entityId: payment.id,
      metadata: { fineId: fine.id, reference: payment.reference, amount },
    });

    return toPaymentProfile(payment as PaymentRecord);
  }

  async getPayment(
    reference: string,
    actor: AuthenticatedUser,
    authorization?: string,
  ): Promise<PaymentProfile> {
    const payment = await prisma.payment.findUnique({
      where: { reference },
      include: { fine: true },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    await this.assertPatronOwnsFine(actor, payment.fine.patronId, authorization);
    return toPaymentProfile(payment as PaymentRecord);
  }

  async confirmPayment(
    reference: string,
    actor: AuthenticatedUser,
    authorization?: string,
  ): Promise<PaymentConfirmationResult> {
    const payment = await prisma.payment.findUnique({
      where: { reference },
      include: { fine: true },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    await this.assertPatronOwnsFine(actor, payment.fine.patronId, authorization);

    if (payment.status === 'SUCCESS') {
      return {
        payment: toPaymentProfile(payment as PaymentRecord),
        fine: toFineProfile(payment.fine as FineRecord),
      };
    }
    if (payment.status === 'FAILED') {
      throw new ConflictException('Failed payments cannot be confirmed');
    }

    const gatewayResult = await this.paymentGateway.confirm({
      reference,
      amount: Number(payment.amount),
    });

    if (gatewayResult.status !== 'SUCCESS') {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED' },
      });
      throw new ConflictException('Payment confirmation failed');
    }

    const paidAt = new Date();
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'SUCCESS', paidAt },
    });
    const updatedFine = await prisma.fine.update({
      where: { id: payment.fineId },
      data: { status: 'PAID', paidAt },
    });

    await this.auditService.record({
      actorId: actor.id,
      action: 'payment.completed',
      entityType: 'Payment',
      entityId: payment.id,
      metadata: {
        fineId: payment.fineId,
        reference,
        amount: Number(payment.amount),
      },
    });

    const contact = await this.getPatronContact(payment.fine.patronId, authorization, actor);
    await this.eventsService.publish(
      EVENT_NAMES.FINE_PAID,
      {
        fineId: updatedFine.id,
        paymentId: updatedPayment.id,
        loanId: updatedFine.loanId,
        patronId: updatedFine.patronId,
        amount: Number(updatedFine.amount),
        reference,
        ...contact,
      },
      'fine-service',
    );

    return {
      payment: toPaymentProfile(updatedPayment as PaymentRecord),
      fine: toFineProfile(updatedFine as FineRecord),
    };
  }

  private async assertPatronOwnsFine(
    actor: AuthenticatedUser,
    patronId: string,
    authorization?: string,
  ): Promise<void> {
    if (actor.role !== 'PATRON') return;
    let patron;
    try {
      patron = authorization ? await this.patronClient.getMe(authorization) : null;
    } catch (error) {
      if (error instanceof NotFoundException) patron = null;
      else throw error;
    }
    if (!patron || patron.id !== patronId) {
      throw new ForbiddenException('Patrons can only access their own fines and payments');
    }
  }

  private async getPatronContact(
    patronId: string,
    authorization?: string,
    actor?: AuthenticatedUser,
  ): Promise<Record<string, string>> {
    if (!authorization) return {};
    try {
      // Patrons may read only /api/patrons/me; staff may read /api/patrons/:id.
      const patron =
        actor?.role === 'PATRON'
          ? await this.patronClient.getMe(authorization)
          : await this.patronClient.getById(patronId, authorization);
      if (patron.id !== patronId) return {};
      return {
        patronEmail: patron.email,
        patronName: patron.fullName,
        patronUserId: patron.userId,
      };
    } catch {
      // Notification metadata is best-effort; never fail a committed payment/fine on contact lookup.
      return {};
    }
  }
}
