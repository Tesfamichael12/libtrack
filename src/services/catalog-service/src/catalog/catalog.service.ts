import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { prisma } from '@libtrack/database';
import type {
  AuthenticatedUser,
  BookCopyProfile,
  BookProfile,
} from '@libtrack/contracts';
import { AuditService } from '@libtrack/service-kit';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { CreateBookCopyDto } from './dto/create-book-copy.dto';
import { UpdateBookCopyDto } from './dto/update-book-copy.dto';
import {
  toBookCopyProfile,
  toBookProfile,
  type BookCopyRecord,
  type BookRecord,
} from './book.mapper';

export interface BookSearchOptions {
  q?: string;
  category?: string;
  author?: string;
  availableOnly?: string | boolean;
  limit?: string;
  offset?: string;
}

@Injectable()
export class CatalogService {
  constructor(private readonly auditService: AuditService) {}

  async searchBooks(options: BookSearchOptions): Promise<BookProfile[]> {
    const where: Record<string, unknown> = {};
    const q = options.q?.trim();

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { author: { contains: q, mode: 'insensitive' } },
        { isbn: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (options.category?.trim()) {
      where.category = { equals: options.category.trim(), mode: 'insensitive' };
    }
    if (options.author?.trim()) {
      where.author = { contains: options.author.trim(), mode: 'insensitive' };
    }
    if (this.isTruthy(options.availableOnly)) {
      where.copies = { some: { status: 'AVAILABLE' } };
    }

    const take = this.parseBoundedInteger(options.limit, 20, 1, 100);
    const skip = this.parseBoundedInteger(options.offset, 0, 0, 100000);

    const books = await prisma.book.findMany({
      where: where as any,
      include: { copies: true },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    });

    return books.map((book) => toBookProfile(book as BookRecord));
  }

  async createBook(dto: CreateBookDto, actor?: AuthenticatedUser): Promise<BookProfile> {
    try {
      const book = await prisma.book.create({
        data: {
          isbn: dto.isbn.trim(),
          title: dto.title.trim(),
          author: dto.author.trim(),
          publisher: dto.publisher?.trim() || null,
          category: dto.category.trim(),
          description: dto.description?.trim() || null,
        },
        include: { copies: true },
      });

      await this.auditService.record({
        actorId: actor?.id ?? null,
        action: 'book.created',
        entityType: 'Book',
        entityId: book.id,
        metadata: { isbn: book.isbn, title: book.title },
      });

      return toBookProfile(book as BookRecord);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('A book with this ISBN already exists');
      }
      throw error;
    }
  }

  async getBook(id: string): Promise<BookProfile> {
    const book = await prisma.book.findUnique({
      where: { id },
      include: { copies: true },
    });
    if (!book) {
      throw new NotFoundException('Book not found');
    }
    return toBookProfile(book as BookRecord);
  }

  async updateBook(
    id: string,
    dto: UpdateBookDto,
    actor?: AuthenticatedUser,
  ): Promise<BookProfile> {
    const entries = Object.entries(dto).filter(([, value]) => value !== undefined);
    if (entries.length === 0) {
      throw new BadRequestException('Provide at least one field to update');
    }

    const existing = await prisma.book.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Book not found');
    }

    const data: Record<string, unknown> = {};
    for (const [key, value] of entries) {
      data[key] = typeof value === 'string' ? value.trim() : value;
    }

    try {
      const updated = await prisma.book.update({
        where: { id },
        data: data as any,
        include: { copies: true },
      });

      await this.auditService.record({
        actorId: actor?.id ?? null,
        action: 'book.updated',
        entityType: 'Book',
        entityId: id,
        metadata: { fields: entries.map(([key]) => key) },
      });

      return toBookProfile(updated as BookRecord);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('A book with this ISBN already exists');
      }
      throw error;
    }
  }

  async getBookCopies(bookId: string): Promise<BookCopyProfile[]> {
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: { copies: true },
    });
    if (!book) {
      throw new NotFoundException('Book not found');
    }
    return book.copies.map((copy) => toBookCopyProfile(copy as BookCopyRecord));
  }

  async addCopy(
    bookId: string,
    dto: CreateBookCopyDto,
    actor?: AuthenticatedUser,
  ): Promise<BookCopyProfile> {
    const book = await prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new NotFoundException('Book not found');
    }

    let barcode = dto.barcode?.trim();
    if (barcode) {
      const existing = await prisma.bookCopy.findUnique({ where: { barcode } });
      if (existing) {
        throw new ConflictException('A copy with this barcode already exists');
      }
    } else {
      barcode = await this.generateBarcode();
    }

    try {
      const copy = await prisma.bookCopy.create({
        data: {
          bookId,
          barcode,
          shelfCode: dto.shelfCode?.trim() || null,
          condition: dto.condition?.trim() || null,
          status: 'AVAILABLE',
        },
      });

      await this.auditService.record({
        actorId: actor?.id ?? null,
        action: 'book_copy.created',
        entityType: 'BookCopy',
        entityId: copy.id,
        metadata: { bookId, barcode: copy.barcode },
      });

      return toBookCopyProfile(copy as BookCopyRecord);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('A copy with this barcode already exists');
      }
      throw error;
    }
  }

  async getCopy(id: string): Promise<BookCopyProfile> {
    const copy = await prisma.bookCopy.findUnique({ where: { id } });
    if (!copy) {
      throw new NotFoundException('Book copy not found');
    }
    return toBookCopyProfile(copy as BookCopyRecord);
  }

  async updateCopy(
    id: string,
    dto: UpdateBookCopyDto,
    actor?: AuthenticatedUser,
  ): Promise<BookCopyProfile> {
    if (dto.shelfCode === undefined && dto.status === undefined && dto.condition === undefined) {
      throw new BadRequestException('Provide at least one field to update');
    }

    const existing = await prisma.bookCopy.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Book copy not found');
    }

    const updateData = {
      shelfCode: dto.shelfCode !== undefined ? dto.shelfCode.trim() || null : undefined,
      status: dto.status as any,
      condition: dto.condition !== undefined ? dto.condition.trim() || null : undefined,
    };

    let updated;
    if (dto.expectedStatus !== undefined) {
      const claimed = await prisma.bookCopy.updateMany({
        where: { id, status: dto.expectedStatus as any },
        data: updateData,
      });
      if (claimed.count !== 1) {
        throw new ConflictException(
          `Book copy status changed; expected ${dto.expectedStatus}`,
        );
      }
      const refreshed = await prisma.bookCopy.findUnique({ where: { id } });
      if (!refreshed) {
        throw new NotFoundException('Book copy not found');
      }
      updated = refreshed;
    } else {
      updated = await prisma.bookCopy.update({ where: { id }, data: updateData });
    }

    await this.auditService.record({
      actorId: actor?.id ?? null,
      action: 'book_copy.updated',
      entityType: 'BookCopy',
      entityId: id,
      metadata: {
        before: { shelfCode: existing.shelfCode, status: existing.status, condition: existing.condition },
        after: { shelfCode: updated.shelfCode, status: updated.status, condition: updated.condition },
      },
    });

    return toBookCopyProfile(updated as BookCopyRecord);
  }

  private async generateBarcode(): Promise<string> {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const barcode = `LT-C-${randomBytes(4).toString('hex').toUpperCase()}`;
      const existing = await prisma.bookCopy.findUnique({ where: { barcode } });
      if (!existing) {
        return barcode;
      }
    }
    throw new ConflictException('Unable to allocate a unique copy barcode');
  }

  private isTruthy(value: string | boolean | undefined): boolean {
    return value === true || value === 'true' || value === '1';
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

  private isUniqueViolation(error: unknown): boolean {
    return (error as { code?: string } | null)?.code === 'P2002';
  }
}
