import type { BookCopyProfile, BookProfile, CopyStatus } from '@libtrack/contracts';

export interface BookCopyRecord {
  id: string;
  bookId: string;
  barcode: string;
  shelfCode: string | null;
  status: string;
  condition: string | null;
}

export interface BookRecord {
  id: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string | null;
  category: string;
  description: string | null;
  copies?: BookCopyRecord[];
}

export function toBookCopyProfile(copy: BookCopyRecord): BookCopyProfile {
  return {
    id: copy.id,
    bookId: copy.bookId,
    barcode: copy.barcode,
    shelfCode: copy.shelfCode,
    status: copy.status as CopyStatus,
    condition: copy.condition,
  };
}

export function toBookProfile(book: BookRecord): BookProfile {
  const copies = book.copies?.map(toBookCopyProfile);
  return {
    id: book.id,
    isbn: book.isbn,
    title: book.title,
    author: book.author,
    publisher: book.publisher,
    category: book.category,
    description: book.description,
    totalCopies: copies?.length ?? 0,
    availableCopies: copies?.filter((copy) => copy.status === 'AVAILABLE').length ?? 0,
    copies,
  };
}
