import { BadRequestException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import { buildCsv, escapeCsvValue } from './csv.util';
import { ReportsService } from './reports.service';

jest.mock('@libtrack/database', () => ({
  prisma: {
    book: { count: jest.fn() },
    bookCopy: { count: jest.fn() },
    patron: { count: jest.fn() },
    loan: { count: jest.fn(), findMany: jest.fn() },
    fine: { count: jest.fn(), aggregate: jest.fn(), findMany: jest.fn() },
    payment: { aggregate: jest.fn() },
  },
}));

const prismaMock = prisma as unknown as {
  book: { count: jest.Mock };
  bookCopy: { count: jest.Mock };
  patron: { count: jest.Mock };
  loan: { count: jest.Mock; findMany: jest.Mock };
  fine: { count: jest.Mock; aggregate: jest.Mock; findMany: jest.Mock };
  payment: { aggregate: jest.Mock };
};

describe('ReportsService', () => {
  let service: ReportsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ReportsService();
  });

  it('computes overview metrics from database counts and aggregates', async () => {
    prismaMock.book.count.mockResolvedValue(10);
    prismaMock.bookCopy.count
      .mockResolvedValueOnce(50)
      .mockResolvedValueOnce(30)
      .mockResolvedValueOnce(5);
    prismaMock.patron.count
      .mockResolvedValueOnce(20)
      .mockResolvedValueOnce(15)
      .mockResolvedValueOnce(2);
    prismaMock.loan.count.mockResolvedValueOnce(8).mockResolvedValueOnce(1);
    prismaMock.fine.count.mockResolvedValue(2);
    prismaMock.fine.aggregate.mockResolvedValue({ _sum: { amount: 45 } });
    prismaMock.payment.aggregate.mockResolvedValue({ _sum: { amount: 120 } });

    const result = await service.getOverview();

    expect(result).toMatchObject({
      totalBooks: 10,
      totalCopies: 50,
      availableCopies: 30,
      checkedOutCopies: 5,
      totalPatrons: 20,
      activePatrons: 15,
      suspendedPatrons: 2,
      activeLoans: 8,
      overdueLoans: 1,
      unpaidFines: 2,
      unpaidFineAmount: 45,
      collectedFineAmount: 120,
    });
    expect(typeof result.generatedAt).toBe('string');
  });

  it('returns loan report rows mapped with book/patron details and overdue days', async () => {
    const dueAt = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    prismaMock.loan.findMany.mockResolvedValue([
      {
        id: 'loan-1',
        status: 'CHECKED_OUT',
        patronId: 'patron-1',
        copyId: 'copy-1',
        borrowedAt: new Date('2026-02-01T00:00:00.000Z'),
        dueAt,
        returnedAt: null,
        patron: { fullName: 'Test Patron', email: 'patron@libtrack.test' },
        copy: {
          barcode: 'LT-C-AAAA1111',
          book: { title: 'Distributed Systems', author: 'A. Author' },
        },
      },
    ]);

    const rows = await service.getLoanReport({ status: 'checked_out', patronId: 'patron-1' });

    expect(prismaMock.loan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 100,
        skip: 0,
        where: expect.objectContaining({ patronId: 'patron-1', status: 'CHECKED_OUT' }),
      }),
    );
    expect(rows[0]).toMatchObject({
      loanId: 'loan-1',
      patronName: 'Test Patron',
      bookTitle: 'Distributed Systems',
      barcode: 'LT-C-AAAA1111',
    });
    expect(rows[0].overdueDays).toBeGreaterThanOrEqual(2);
  });

  it('rejects invalid loan and fine status filters', async () => {
    await expect(service.getLoanReport({ status: 'LOST' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.getFineReport({ status: 'LOST' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('returns fine report rows with latest successful payment reference', async () => {
    prismaMock.fine.findMany.mockResolvedValue([
      {
        id: 'fine-1',
        loanId: 'loan-1',
        patronId: 'patron-1',
        amount: 30,
        reason: 'Overdue',
        status: 'PAID',
        assessedAt: new Date('2026-02-10T00:00:00.000Z'),
        paidAt: new Date('2026-02-10T01:00:00.000Z'),
        patron: { fullName: 'Test Patron', email: 'patron@libtrack.test' },
        payments: [{ reference: 'PAY-TEST123' }],
      },
    ]);

    const rows = await service.getFineReport({ status: 'paid' });

    expect(rows[0]).toMatchObject({
      fineId: 'fine-1',
      amount: 30,
      status: 'PAID',
      paymentReference: 'PAY-TEST123',
    });
  });

  it('exports overview CSV and escapes CSV values', async () => {
    prismaMock.book.count.mockResolvedValue(1);
    prismaMock.bookCopy.count
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1);
    prismaMock.patron.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);
    prismaMock.loan.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    prismaMock.fine.count.mockResolvedValue(0);
    prismaMock.fine.aggregate.mockResolvedValue({ _sum: { amount: null } });
    prismaMock.payment.aggregate.mockResolvedValue({ _sum: { amount: 0 } });

    const result = await service.exportReport({ report: 'overview', format: 'csv' });
    const csv = result.data as string;

    expect(result.filename).toBe('libtrack-overview-report.csv');
    expect(result.contentType).toContain('text/csv');
    expect(csv.startsWith('Metric,Value\n')).toBe(true);
    expect(csv).toContain('Total Books,1');
    expect(escapeCsvValue('a,"b"')).toBe('"a,""b"""');
    expect(buildCsv(['A', 'B'], [[1, 'line\nbreak']])).toBe('A,B\n1,"line\nbreak"\n');
  });

  it('exports overview PDF and XLSX reports with valid signatures', async () => {
    const setupOverview = () => {
      jest.clearAllMocks();
      prismaMock.book.count.mockResolvedValue(1);
      prismaMock.bookCopy.count
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(1);
      prismaMock.patron.count
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(0);
      prismaMock.loan.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
      prismaMock.fine.count.mockResolvedValue(1);
      prismaMock.fine.aggregate.mockResolvedValue({ _sum: { amount: 60 } });
      prismaMock.payment.aggregate.mockResolvedValue({ _sum: { amount: 20 } });
    };

    setupOverview();
    const pdf = await service.exportReport({ report: 'overview', format: 'pdf' });
    expect(pdf.filename).toBe('libtrack-overview-report.pdf');
    expect(pdf.contentType).toBe('application/pdf');
    expect(Buffer.isBuffer(pdf.data)).toBe(true);
    expect((pdf.data as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
    expect((pdf.data as Buffer).toString('latin1')).toContain('Membership & Fee Overview');

    setupOverview();
    const xlsx = await service.exportReport({ report: 'overview', format: 'xlsx' });
    expect(xlsx.filename).toBe('libtrack-overview-report.xlsx');
    expect(xlsx.contentType).toContain('spreadsheetml.sheet');
    expect(Buffer.isBuffer(xlsx.data)).toBe(true);
    expect((xlsx.data as Buffer).subarray(0, 2).toString()).toBe('PK');
    expect((xlsx.data as Buffer).toString('latin1')).toContain('xl/worksheets/sheet1.xml');
  });

  it('rejects unknown formats and unknown report types', async () => {
    await expect(
      service.exportReport({ report: 'overview', format: 'docx' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.exportReport({ report: 'unknown', format: 'csv' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
