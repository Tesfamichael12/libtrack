import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import { AuditService, EventsService } from '@libtrack/service-kit';
import { FinesService } from './fines.service';
import type { PaymentGateway } from './payment-gateway.interface';

jest.mock('@libtrack/database', () => ({
  prisma: {
    fine: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    payment: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    patron: { findUnique: jest.fn() },
  },
}));

const prismaMock = prisma as unknown as {
  fine: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    findFirst: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
  payment: {
    findFirst: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
  patron: { findUnique: jest.Mock };
};

const gatewayMock: jest.Mocked<PaymentGateway> = {
  provider: 'mock',
  initiate: jest.fn(),
  confirm: jest.fn(),
};
const auditMock = { record: jest.fn() };
const eventsMock = { publish: jest.fn() };

const actor = {
  id: 'staff-1',
  email: 'librarian@libtrack.test',
  fullName: 'Librarian',
  role: 'LIBRARIAN' as const,
};
const patronActor = {
  id: 'user-1',
  email: 'patron@libtrack.test',
  fullName: 'Test Patron',
  role: 'PATRON' as const,
};

const fineRow = {
  id: 'fine-1',
  loanId: 'loan-1',
  patronId: 'patron-1',
  amount: 30,
  reason: 'Overdue fine (3 day(s))',
  status: 'PENDING',
  assessedAt: new Date('2026-02-10T00:00:00.000Z'),
  paidAt: null as Date | null,
  createdAt: new Date('2026-02-10T00:00:00.000Z'),
};
const paymentRow = {
  id: 'payment-1',
  fineId: 'fine-1',
  amount: 30,
  provider: 'mock',
  reference: 'PAY-TEST123',
  status: 'PENDING',
  paidAt: null as Date | null,
  createdAt: new Date('2026-02-10T00:00:00.000Z'),
};

describe('FinesService', () => {
  let service: FinesService;

  beforeEach(() => {
    jest.clearAllMocks();
    auditMock.record.mockResolvedValue(undefined);
    eventsMock.publish.mockResolvedValue('1-0');
    gatewayMock.initiate.mockResolvedValue({ reference: 'PAY-TEST123', status: 'PENDING' });
    gatewayMock.confirm.mockResolvedValue({ reference: 'PAY-TEST123', status: 'SUCCESS' });
    service = new FinesService(
      gatewayMock,
      auditMock as unknown as AuditService,
      eventsMock as unknown as EventsService,
    );
  });

  it('assesses an overdue fine and publishes fine.assessed', async () => {
    prismaMock.fine.findFirst.mockResolvedValue(null);
    prismaMock.fine.create.mockResolvedValue(fineRow);
    prismaMock.patron.findUnique.mockResolvedValue({
      id: 'patron-1',
      userId: 'user-1',
      fullName: 'Test Patron',
      email: 'patron@libtrack.test',
    });

    const result = await service.assessFine(
      { loanId: 'loan-1', patronId: 'patron-1', overdueDays: 3 },
      actor,
    );

    expect(prismaMock.fine.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          loanId: 'loan-1',
          patronId: 'patron-1',
          amount: 30,
          status: 'PENDING',
        }),
      }),
    );
    expect(result.amount).toBe(30);
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'fine.assessed' }),
    );
    expect(eventsMock.publish).toHaveBeenCalledWith(
      'fine.assessed',
      expect.objectContaining({ fineId: 'fine-1', patronId: 'patron-1' }),
      'fine-service',
    );
  });

  it('is idempotent per loan when a fine already exists', async () => {
    prismaMock.fine.findFirst.mockResolvedValue(fineRow);

    const result = await service.assessFine(
      { loanId: 'loan-1', patronId: 'patron-1', overdueDays: 3 },
      actor,
    );

    expect(result.id).toBe('fine-1');
    expect(prismaMock.fine.create).not.toHaveBeenCalled();
    expect(eventsMock.publish).not.toHaveBeenCalled();
  });

  it('rejects invalid overdueDays', async () => {
    await expect(
      service.assessFine({ loanId: 'loan-1', patronId: 'patron-1', overdueDays: 0 }, actor),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('waives only pending fines', async () => {
    prismaMock.fine.findUnique.mockResolvedValue(fineRow);
    prismaMock.fine.update.mockResolvedValue({ ...fineRow, status: 'WAIVED' });

    const result = await service.waiveFine('fine-1', actor);

    expect(result.status).toBe('WAIVED');
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'fine.waived' }),
    );

    prismaMock.fine.findUnique.mockResolvedValue({ ...fineRow, status: 'PAID' });
    await expect(service.waiveFine('fine-1', actor)).rejects.toBeInstanceOf(ConflictException);
  });

  it('initiates a sandbox payment and reuses pending payments', async () => {
    prismaMock.fine.findUnique.mockResolvedValue(fineRow);
    prismaMock.payment.findFirst.mockResolvedValue(null);
    prismaMock.payment.create.mockResolvedValue(paymentRow);

    const result = await service.initiatePayment({ fineId: 'fine-1' }, actor);

    expect(gatewayMock.initiate).toHaveBeenCalledWith(
      expect.objectContaining({ fineId: 'fine-1', amount: 30 }),
    );
    expect(result.status).toBe('PENDING');
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'payment.initiated' }),
    );

    prismaMock.payment.findFirst.mockResolvedValue(paymentRow);
    const reused = await service.initiatePayment({ fineId: 'fine-1' }, actor);
    expect(reused.reference).toBe('PAY-TEST123');
  });

  it('rejects payment for already paid or waived fines', async () => {
    prismaMock.fine.findUnique.mockResolvedValue({ ...fineRow, status: 'PAID' });
    await expect(service.initiatePayment({ fineId: 'fine-1' }, actor)).rejects.toBeInstanceOf(
      ConflictException,
    );

    prismaMock.fine.findUnique.mockResolvedValue({ ...fineRow, status: 'WAIVED' });
    await expect(service.initiatePayment({ fineId: 'fine-1' }, actor)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('confirms a payment, marks the fine paid and publishes fine.paid', async () => {
    prismaMock.payment.findUnique.mockResolvedValue({
      ...paymentRow,
      fine: fineRow,
    });
    prismaMock.payment.update.mockResolvedValue({
      ...paymentRow,
      status: 'SUCCESS',
      paidAt: new Date('2026-02-10T01:00:00.000Z'),
    });
    prismaMock.fine.update.mockResolvedValue({
      ...fineRow,
      status: 'PAID',
      paidAt: new Date('2026-02-10T01:00:00.000Z'),
    });
    prismaMock.patron.findUnique.mockResolvedValue({
      id: 'patron-1',
      userId: 'user-1',
      fullName: 'Test Patron',
      email: 'patron@libtrack.test',
    });

    const result = await service.confirmPayment('PAY-TEST123', actor);

    expect(result.payment.status).toBe('SUCCESS');
    expect(result.fine.status).toBe('PAID');
    expect(eventsMock.publish).toHaveBeenCalledWith(
      'fine.paid',
      expect.objectContaining({ fineId: 'fine-1', reference: 'PAY-TEST123' }),
      'fine-service',
    );
  });

  it('forbids a patron from paying another patron fine', async () => {
    prismaMock.fine.findUnique.mockResolvedValue(fineRow);
    prismaMock.patron.findUnique.mockResolvedValue({ id: 'other-patron', userId: 'user-1' });

    await expect(
      service.initiatePayment({ fineId: 'fine-1' }, patronActor),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('returns idempotently for an already successful payment', async () => {
    prismaMock.payment.findUnique.mockResolvedValue({
      ...paymentRow,
      status: 'SUCCESS',
      paidAt: new Date('2026-02-10T01:00:00.000Z'),
      fine: { ...fineRow, status: 'PAID' },
    });

    const result = await service.confirmPayment('PAY-TEST123', actor);

    expect(result.payment.status).toBe('SUCCESS');
    expect(gatewayMock.confirm).not.toHaveBeenCalled();
  });
});
