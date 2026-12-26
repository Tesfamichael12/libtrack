import { Injectable } from '@nestjs/common';
import type { BookCopyProfile, BookProfile, CopyStatus } from '@libtrack/contracts';
import { serviceRequest } from './service-http';

@Injectable()
export class CatalogClient {
  private readonly baseUrl = (
    process.env.CATALOG_SERVICE_URL ?? 'http://localhost:3003'
  ).replace(/\/$/, '');

  getBook(bookId: string, authorization?: string): Promise<BookProfile> {
    return serviceRequest<BookProfile>(
      `${this.baseUrl}/api/books/${encodeURIComponent(bookId)}`,
      { authorization },
    );
  }

  getCopy(copyId: string, authorization?: string): Promise<BookCopyProfile> {
    return serviceRequest<BookCopyProfile>(
      `${this.baseUrl}/api/book-copies/${encodeURIComponent(copyId)}`,
      { authorization },
    );
  }

  updateCopyStatus(
    copyId: string,
    status: CopyStatus,
    authorization?: string,
    expectedStatus?: CopyStatus,
  ): Promise<BookCopyProfile> {
    return serviceRequest<BookCopyProfile>(
      `${this.baseUrl}/api/book-copies/${encodeURIComponent(copyId)}`,
      {
        method: 'PATCH',
        authorization,
        body: expectedStatus === undefined ? { status } : { status, expectedStatus },
      },
    );
  }
}
