import { BadRequestException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import { buildCsv, escapeCsvValue } from './csv.util';
import { ReportsService } from './reports.service';

jest.mock('@libtrack/database', () => ({
  prisma: { $queryRaw: jest.fn() },
}));

const prismaMock = prisma as unknown as { $queryRaw: jest.Mock };

const overviewRow = {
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
};

const loanViewRow = {
  loanId: 'loan-1',
  status: 'CHECKED_OUT',
  patronId: 'patron-1',
  patronName: 'Test Patron',
  patronEmail: 'patron@libtrack.test',
  copyId: 'copy-1',
  barcode: 'LT-C-AAAA1111',
  bookTitle: 'Distributed Systems',
  bookAuthor: 'A. Author',
  borrowedAt: new Date('2026-02-01T00:00:00.000Z'),
  dueAt: new Date('2026-02-15T00:00:00.000Z'),
  returnedAt: null,
  overdueDays: 2,
};

const fineViewRow = {
  fineId: 'fine-1',
  status: 'PAID',
  patronId: 'patron-1',
  patronName: 'Test Patron',
  patronEmail: 'patron@libtrack.test',
  loanId: 'loan-1',
  amount: 30,
  reason: 'Overdue',
  assessedAt: new Date('2026-02-10T00:00:00.000Z'),
  paidAt: new Date('2026-02-10T01:00:00.000Z'),
  paymentReference: 'PAY-TEST123',
};

describe('ReportsService', () => {
  let service: ReportsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ReportsService();
  });

  it('reads overview metrics from the report-owned read model', async () => {
    prismaMock.$queryRaw.mockResolvedValue([overviewRow]);

    const result = await service.getOverview();

    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject(overviewRow);
    expect(typeof result.generatedAt).toBe('string');
  });

  it('returns loan report rows from the report-owned read model', async () => {
    prismaMock.$queryRaw.mockResolvedValue([loanViewRow]);

    const rows = await service.getLoanReport({ status: 'checked_out', patronId: 'patron-1' });

    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
    expect(rows[0]).toMatchObject({
      loanId: 'loan-1',
      status: 'CHECKED_OUT',
      patronName: 'Test Patron',
      bookTitle: 'Distributed Systems',
      barcode: 'LT-C-AAAA1111',
      overdueDays: 2,
    });
    expect(rows[0].borrowedAt).toBe('2026-02-01T00:00:00.000Z');
    expect(rows[0].returnedAt).toBeNull();
  });

  it('rejects invalid loan and fine status filters before querying', async () => {
    await expect(service.getLoanReport({ status: 'LOST' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.getFineReport({ status: 'LOST' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prismaMock.$queryRaw).not.toHaveBeenCalled();
  });

  it('returns fine report rows with latest successful payment reference', async () => {
    prismaMock.$queryRaw.mockResolvedValue([fineViewRow]);

    const rows = await service.getFineReport({ status: 'paid' });

    expect(rows[0]).toMatchObject({
      fineId: 'fine-1',
      amount: 30,
      status: 'PAID',
      paymentReference: 'PAY-TEST123',
    });
  });

  it('exports overview CSV and escapes CSV values', async () => {
    prismaMock.$queryRaw.mockResolvedValue([overviewRow]);

    const result = await service.exportReport({ report: 'overview', format: 'csv' });
    const csv = result.data as string;

    expect(result.filename).toBe('libtrack-overview-report.csv');
    expect(result.contentType).toContain('text/csv');
    expect(csv.startsWith('Metric,Value\n')).toBe(true);
    expect(csv).toContain('Total Books,10');
    expect(escapeCsvValue('a,"b"')).toBe('"a,""b"""');
    expect(buildCsv(['A', 'B'], [[1, 'line\nbreak']])).toBe('A,B\n1,"line\nbreak"\n');
  });

  it('exports overview PDF and XLSX reports with valid signatures', async () => {
    prismaMock.$queryRaw.mockResolvedValue([overviewRow]);
    const pdf = await service.exportReport({ report: 'overview', format: 'pdf' });
    expect(pdf.filename).toBe('libtrack-overview-report.pdf');
    expect(pdf.contentType).toBe('application/pdf');
    expect(Buffer.isBuffer(pdf.data)).toBe(true);
    expect((pdf.data as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
    expect((pdf.data as Buffer).toString('latin1')).toContain('Membership & Fee Overview');
    expect((pdf.data as Buffer).toString('latin1').trimEnd().endsWith('%%EOF')).toBe(true);

    prismaMock.$queryRaw.mockResolvedValue([overviewRow]);
    const xlsx = await service.exportReport({ report: 'overview', format: 'xlsx' });
    expect(xlsx.filename).toBe('libtrack-overview-report.xlsx');
    expect(xlsx.contentType).toContain('spreadsheetml.sheet');
    expect(Buffer.isBuffer(xlsx.data)).toBe(true);
    expect((xlsx.data as Buffer).subarray(0, 2).toString()).toBe('PK');
    expect((xlsx.data as Buffer).toString('latin1')).toContain('xl/worksheets/sheet1.xml');
  });

  it('handles empty loan reports in CSV, PDF and XLSX exports', async () => {
    prismaMock.$queryRaw.mockResolvedValue([]);
    const csv = await service.exportReport({ report: 'loans', format: 'csv' });
    expect((csv.data as string).split('\n')).toHaveLength(2);

    prismaMock.$queryRaw.mockResolvedValue([]);
    const pdf = await service.exportReport({ report: 'loans', format: 'pdf' });
    expect((pdf.data as Buffer).subarray(0, 5).toString()).toBe('%PDF-');

    prismaMock.$queryRaw.mockResolvedValue([]);
    const xlsx = await service.exportReport({ report: 'loans', format: 'xlsx' });
    expect((xlsx.data as Buffer).subarray(0, 2).toString()).toBe('PK');
  });

  it('handles Unicode, XML/CSV metacharacters and very long cells across multiple PDF pages', async () => {
    const unicode = '图书馆 — Selam ኢትዮጵያ <tag> & "quoted", comma\nnewline';
    const longRow = {
      ...loanViewRow,
      loanId: 'loan-unicode',
      patronName: unicode + 'x'.repeat(1200),
      bookTitle: '<script>alert(1)</script> ' + 'B'.repeat(2500),
      bookAuthor: 'A & B <C> "D"',
    };
    const rows = Array.from({ length: 160 }, (_, index) => ({
      ...longRow,
      loanId: `loan-${index}`,
      patronName: `${index} ${longRow.patronName}`,
    }));

    prismaMock.$queryRaw.mockResolvedValue(rows);
    const csv = await service.exportReport({ report: 'loans', format: 'csv' });
    expect((csv.data as string).startsWith('Loan ID,Status,')).toBe(true);
    expect(csv.data as string).toContain('图书馆');

    prismaMock.$queryRaw.mockResolvedValue(rows);
    const pdf = await service.exportReport({ report: 'loans', format: 'pdf' });
    const pdfText = (pdf.data as Buffer).toString('latin1');
    expect(pdfText.startsWith('%PDF-')).toBe(true);
    expect((pdfText.match(/\/Type \/Page\b/g) ?? []).length).toBeGreaterThan(1);

    prismaMock.$queryRaw.mockResolvedValue(rows);
    const xlsx = await service.exportReport({ report: 'loans', format: 'xlsx' });
    const xlsxText = (xlsx.data as Buffer).toString('latin1');
    expect(xlsxText).toContain('xl/worksheets/sheet1.xml');
    expect(xlsxText).not.toContain('<script>alert(1)</script>');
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
