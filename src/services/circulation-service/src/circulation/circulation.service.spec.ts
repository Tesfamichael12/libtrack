import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import { AuditService, EventsService } from '@libtrack/service-kit';
import { CatalogClient } from './clients/catalog.client';
import { PatronClient } from './clients/patron.client';
import { CirculationService } from './circulation.service';

jest.mock('@libtrack/database', () => ({
  prisma: {
    loan: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    reservation: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

const prismaMock = prisma as unknown as {
  loan: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    updateMany: jest.Mock;
    delete: jest.Mock;
  };
  reservation: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    findFirst: jest.Mock;
    count: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
};

const patronClientMock = {
  getEligibility: jest.fn(),
  getMyPatron: jest.fn(),
  getById: jest.fn(),
};
const catalogClientMock = {
  getBook: jest.fn(),
  getCopy: jest.fn(),
  updateCopyStatus: jest.fn(),
};
const auditMock = { record: jest.fn() };
const eventsMock = { publish: jest.fn() };

const actor = {
  id: 'staff-1',
  email: 'librarian@libtrack.test',
  fullName: 'Librarian',
  role: 'LIBRARIAN' as const,
};

const eligibility = {
  patron: {
    id: 'patron-1',
    userId: 'user-1',
    membershipNumber: 'LT-2026-ABC123',
    fullName: 'Test Patron',
    email: 'patron@libtrack.test',
    phone: null,
    status: 'ACTIVE',
    joinedAt: '2026-01-01T00:00:00.000Z',
    expiresAt: '2027-01-01T00:00:00.000Z',
  },
  eligible: true,
  reasons: [],
  activeLoans: 0,
  pendingFines: 0,
  maxActiveLoans: 3,
};

const copy = {
  id: 'copy-1',
  bookId: 'book-1',
  barcode: 'LT-C-AAAA1111',
  shelfCode: 'A-01',
  status: 'AVAILABLE',
  condition: 'Good',
};

const now = new Date('2026-02-01T10:00:00.000Z');
const loanRow = {
  id: 'loan-1',
  copyId: 'copy-1',
  patronId: 'patron-1',
  borrowedAt: now,
  dueAt: new Date('2026-02-15T10:00:00.000Z'),
  returnedAt: null as Date | null,
  renewalCount: 0,
  status: 'CHECKED_OUT',
};
const reservationRow = {
  id: 'res-1',
  bookId: 'book-1',
  patronId: 'patron-1',
  status: 'PENDING',
  reservedAt: now,
  expiresAt: null as Date | null,
  queuePosition: 1,
};

describe('CirculationService', () => {
  let service: CirculationService;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(now);
    auditMock.record.mockResolvedValue(undefined);
    eventsMock.publish.mockResolvedValue('1-0');
    prismaMock.loan.updateMany.mockResolvedValue({ count: 1 });
    patronClientMock.getById.mockResolvedValue({
      id: 'patron-1',
      userId: 'user-1',
      fullName: 'Test Patron',
      email: 'patron@libtrack.test',
    });
    service = new CirculationService(
      patronClientMock as unknown as PatronClient,
      catalogClientMock as unknown as CatalogClient,
      auditMock as unknown as AuditService,
      eventsMock as unknown as EventsService,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('borrows a copy for an eligible patron, updates copy status and publishes loan.created', async () => {
    patronClientMock.getEligibility.mockResolvedValue(eligibility);
    catalogClientMock.getCopy.mockResolvedValue(copy);
    prismaMock.loan.create.mockResolvedValue(loanRow);

    const result = await service.borrow(
      { patronId: 'patron-1', copyId: 'copy-1' },
      'Bearer staff-token',
      actor,
    );

    expect(prismaMock.loan.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          copyId: 'copy-1',
          patronId: 'patron-1',
          status: 'CHECKED_OUT',
        }),
      }),
    );
    expect(catalogClientMock.updateCopyStatus).toHaveBeenCalledWith(
      'copy-1',
      'CHECKED_OUT',
      'Bearer staff-token',
      'AVAILABLE',
    );
    expect(eventsMock.publish).toHaveBeenCalledWith(
      'loan.created',
      expect.objectContaining({ loanId: 'loan-1', patronId: 'patron-1' }),
      'circulation-service',
    );
    expect(result.status).toBe('CHECKED_OUT');
    expect(result.overdueDays).toBe(0);
  });

  it('rejects borrow when the patron is ineligible', async () => {
    patronClientMock.getEligibility.mockResolvedValue({
      ...eligibility,
      eligible: false,
      reasons: ['2 unpaid fine(s) remain'],
    });

    await expect(
      service.borrow({ patronId: 'patron-1', copyId: 'copy-1' }, 'Bearer token', actor),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prismaMock.loan.create).not.toHaveBeenCalled();
  });

  it('rejects borrow when copy is unavailable', async () => {
    patronClientMock.getEligibility.mockResolvedValue(eligibility);
    catalogClientMock.getCopy.mockResolvedValue({ ...copy, status: 'CHECKED_OUT' });

    await expect(
      service.borrow({ patronId: 'patron-1', copyId: 'copy-1' }, 'Bearer token', actor),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('compensates by deleting loan when copy status update fails', async () => {
    patronClientMock.getEligibility.mockResolvedValue(eligibility);
    catalogClientMock.getCopy.mockResolvedValue(copy);
    prismaMock.loan.create.mockResolvedValue(loanRow);
    catalogClientMock.updateCopyStatus.mockRejectedValue(new Error('catalog down'));

    await expect(
      service.borrow({ patronId: 'patron-1', copyId: 'copy-1' }, 'Bearer token', actor),
    ).rejects.toThrow('catalog down');
    expect(prismaMock.loan.delete).toHaveBeenCalledWith({ where: { id: 'loan-1' } });
  });

  it('compensates the loan when an atomic copy claim loses a concurrent borrow race', async () => {
    patronClientMock.getEligibility.mockResolvedValue(eligibility);
    catalogClientMock.getCopy.mockResolvedValue(copy);
    prismaMock.loan.create.mockResolvedValue(loanRow);
    catalogClientMock.updateCopyStatus.mockRejectedValue(
      new ConflictException('Book copy status changed; expected AVAILABLE'),
    );

    await expect(
      service.borrow({ patronId: 'patron-1', copyId: 'copy-1' }, 'Bearer token', actor),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prismaMock.loan.delete).toHaveBeenCalledWith({ where: { id: 'loan-1' } });
    expect(eventsMock.publish).not.toHaveBeenCalled();
  });

  it('returns a loan, restores copy availability, computes overdue days and publishes loan.returned', async () => {
    const returnedAt = new Date('2026-02-17T10:00:00.000Z');
    jest.setSystemTime(returnedAt);
    prismaMock.loan.findUnique.mockResolvedValue(loanRow);
    catalogClientMock.updateCopyStatus.mockResolvedValue({ ...copy, status: 'AVAILABLE' });

    const result = await service.returnLoan('loan-1', 'Bearer token', actor);

    expect(result.status).toBe('RETURNED');
    expect(result.overdueDays).toBe(2);
    expect(catalogClientMock.updateCopyStatus).toHaveBeenCalledWith(
      'copy-1',
      'AVAILABLE',
      'Bearer token',
    );
    expect(eventsMock.publish).toHaveBeenCalledWith(
      'loan.returned',
      expect.objectContaining({
        loanId: 'loan-1',
        overdueDays: 2,
        patronEmail: 'patron@libtrack.test',
      }),
      'circulation-service',
    );
  });

  it('rejects returning an already returned loan and concurrent duplicate returns', async () => {
    prismaMock.loan.findUnique.mockResolvedValue({
      ...loanRow,
      status: 'RETURNED',
      returnedAt: now,
    });

    await expect(service.returnLoan('loan-1', 'Bearer token', actor)).rejects.toBeInstanceOf(
      ConflictException,
    );

    prismaMock.loan.findUnique.mockResolvedValue(loanRow);
    prismaMock.loan.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.returnLoan('loan-1', 'Bearer token', actor)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('renews an active loan atomically and rejects concurrent stale renewals', async () => {
    prismaMock.loan.findUnique.mockResolvedValue(loanRow);
    prismaMock.loan.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.renewLoan('loan-1', actor);

    expect(prismaMock.loan.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'loan-1',
          renewalCount: 0,
          dueAt: loanRow.dueAt,
        }),
        data: expect.objectContaining({
          renewalCount: { increment: 1 },
          status: 'RENEWED',
        }),
      }),
    );
    expect(result.status).toBe('RENEWED');
    expect(result.renewalCount).toBe(1);

    prismaMock.loan.findUnique.mockResolvedValue(loanRow);
    prismaMock.loan.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.renewLoan('loan-1', actor)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects renewing overdue loans and loans at max renewals', async () => {
    prismaMock.loan.findUnique.mockResolvedValue({
      ...loanRow,
      dueAt: new Date('2026-01-01T10:00:00.000Z'),
    });
    await expect(service.renewLoan('loan-1', actor)).rejects.toBeInstanceOf(ConflictException);

    prismaMock.loan.findUnique.mockResolvedValue({ ...loanRow, renewalCount: 2 });
    await expect(service.renewLoan('loan-1', actor)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates a reservation with queue position and rejects duplicates', async () => {
    patronClientMock.getEligibility.mockResolvedValue(eligibility);
    catalogClientMock.getBook.mockResolvedValue({
      id: 'book-1',
      isbn: 'isbn',
      title: 'Book',
      author: 'Author',
      publisher: null,
      category: 'CS',
      description: null,
      totalCopies: 1,
      availableCopies: 0,
    });
    prismaMock.reservation.findFirst.mockResolvedValue(null);
    prismaMock.reservation.count.mockResolvedValue(0);
    prismaMock.reservation.create.mockResolvedValue(reservationRow);

    const result = await service.createReservation({ bookId: 'book-1', patronId: 'patron-1' }, 'Bearer token', actor);

    expect(prismaMock.reservation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ bookId: 'book-1', patronId: 'patron-1', queuePosition: 1 }),
      }),
    );
    expect(result.queuePosition).toBe(1);

    prismaMock.reservation.findFirst.mockResolvedValue(reservationRow);
    await expect(
      service.createReservation({ bookId: 'book-1', patronId: 'patron-1' }, 'Bearer token', actor),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('marks a pending reservation ready and publishes reservation.ready', async () => {
    prismaMock.reservation.findUnique.mockResolvedValue(reservationRow);
    prismaMock.reservation.update.mockResolvedValue({
      ...reservationRow,
      status: 'READY',
      expiresAt: new Date('2026-02-04T10:00:00.000Z'),
    });

    const result = await service.markReservationReady('res-1', actor, 'Bearer staff');

    expect(result.status).toBe('READY');
    expect(eventsMock.publish).toHaveBeenCalledWith(
      'reservation.ready',
      expect.objectContaining({ reservationId: 'res-1', patronUserId: 'user-1' }),
      'circulation-service',
    );
  });

  it('throws NotFound for a missing loan', async () => {
    prismaMock.loan.findUnique.mockResolvedValue(null);
    await expect(service.getLoan('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
