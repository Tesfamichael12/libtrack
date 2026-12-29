import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import { AuditService } from '@libtrack/service-kit';
import { CatalogService } from './catalog.service';

jest.mock('@libtrack/database', () => ({
  prisma: {
    book: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    bookCopy: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  },
}));

const prismaMock = prisma as unknown as {
  book: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    updateMany: jest.Mock;
  };
  bookCopy: {
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    updateMany: jest.Mock;
  };
};
const auditMock = { record: jest.fn() };
const auditService = auditMock as unknown as AuditService;

const bookRow = {
  id: 'book-1',
  isbn: '978-0000000001',
  title: 'Distributed Systems',
  author: 'A. Author',
  publisher: 'Campus Press',
  category: 'Computer Science',
  description: 'Synthetic book',
  copies: [
    {
      id: 'copy-1',
      bookId: 'book-1',
      barcode: 'LT-C-AAAA1111',
      shelfCode: 'A-01',
      status: 'AVAILABLE',
      condition: 'Good',
    },
    {
      id: 'copy-2',
      bookId: 'book-1',
      barcode: 'LT-C-BBBB2222',
      shelfCode: 'A-01',
      status: 'CHECKED_OUT',
      condition: 'Good',
    },
  ],
};
const copyRow = bookRow.copies[0];
const actor = {
  id: 'staff-1',
  email: 'librarian@libtrack.test',
  fullName: 'Librarian',
  role: 'LIBRARIAN' as const,
};

describe('CatalogService', () => {
  let service: CatalogService;

  beforeEach(() => {
    jest.clearAllMocks();
    auditMock.record.mockResolvedValue(undefined);
    service = new CatalogService(auditService);
  });

  it('searches books with filters and computes copy counts', async () => {
    prismaMock.book.findMany.mockResolvedValue([bookRow]);

    const result = await service.searchBooks({
      q: 'distributed',
      category: 'Computer Science',
      availableOnly: 'true',
      limit: '500',
    });

    expect(prismaMock.book.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 100,
        skip: 0,
        include: { copies: true },
      }),
    );
    const where = prismaMock.book.findMany.mock.calls[0][0].where;
    expect(where.OR).toEqual(expect.any(Array));
    expect(where.copies).toEqual({ some: { status: 'AVAILABLE' } });
    expect(result[0]).toMatchObject({
      id: 'book-1',
      totalCopies: 2,
      availableCopies: 1,
    });
  });

  it('creates a book and writes an audit record', async () => {
    prismaMock.book.create.mockResolvedValue({ ...bookRow, copies: [] });

    const result = await service.createBook(
      {
        isbn: ' 978-0000000001 ',
        title: ' Distributed Systems ',
        author: ' A. Author ',
        category: ' Computer Science ',
      },
      actor,
    );

    expect(prismaMock.book.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          isbn: '978-0000000001',
          title: 'Distributed Systems',
        }),
      }),
    );
    expect(result.title).toBe('Distributed Systems');
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'book.created', actorId: 'staff-1' }),
    );
  });

  it('maps duplicate ISBN errors to ConflictException', async () => {
    prismaMock.book.create.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.createBook(
        { isbn: 'dup', title: 'Dup', author: 'A', category: 'C' },
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('throws NotFound for a missing book', async () => {
    prismaMock.book.findUnique.mockResolvedValue(null);
    await expect(service.getBook('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects an empty book update payload', async () => {
    await expect(service.updateBook('book-1', {}, actor)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('updates a book and audits changed fields', async () => {
    prismaMock.book.findUnique.mockResolvedValue({ ...bookRow, copies: undefined });
    prismaMock.book.update.mockResolvedValue({
      ...bookRow,
      title: 'Updated Systems',
    });

    const result = await service.updateBook('book-1', { title: 'Updated Systems' }, actor);

    expect(result.title).toBe('Updated Systems');
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'book.updated',
        metadata: { fields: ['title'] },
      }),
    );
  });

  it('adds a copy with auto-generated barcode', async () => {
    prismaMock.book.findUnique.mockResolvedValue({
      ...bookRow,
      copies: undefined,
    });
    prismaMock.bookCopy.findUnique.mockResolvedValue(null);
    prismaMock.bookCopy.create.mockResolvedValue({
      ...copyRow,
      barcode: 'LT-C-GENERATED',
    });

    const result = await service.addCopy('book-1', { shelfCode: 'B-02' }, actor);

    expect(prismaMock.bookCopy.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          bookId: 'book-1',
          shelfCode: 'B-02',
          status: 'AVAILABLE',
        }),
      }),
    );
    expect(result.barcode).toMatch(/^LT-C-/);
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'book_copy.created' }),
    );
  });

  it('rejects a duplicate explicit barcode', async () => {
    prismaMock.book.findUnique.mockResolvedValue({ ...bookRow, copies: undefined });
    prismaMock.bookCopy.findUnique.mockResolvedValue(copyRow);

    await expect(
      service.addCopy('book-1', { barcode: copyRow.barcode }, actor),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('updates copy status and writes audit metadata', async () => {
    prismaMock.bookCopy.findUnique.mockResolvedValue(copyRow);
    prismaMock.bookCopy.update.mockResolvedValue({
      ...copyRow,
      status: 'DAMAGED',
    });

    const result = await service.updateCopy('copy-1', { status: 'DAMAGED' }, actor);

    expect(result.status).toBe('DAMAGED');
    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'book_copy.updated',
        entityId: 'copy-1',
      }),
    );
  });

  it('rejects an atomic copy claim when the expected status no longer matches', async () => {
    prismaMock.bookCopy.findUnique.mockResolvedValue(copyRow);
    prismaMock.bookCopy.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.updateCopy(
        'copy-1',
        { status: 'CHECKED_OUT', expectedStatus: 'AVAILABLE' } as any,
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
