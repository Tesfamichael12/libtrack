export type UserRole = 'PATRON' | 'LIBRARIAN' | 'ADMIN';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: UserProfile;
}

export type PatronStatus = 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';

export interface PatronProfile {
  id: string;
  userId: string;
  membershipNumber: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: PatronStatus;
  joinedAt: string;
  expiresAt: string | null;
}

export interface PatronEligibility {
  patron: PatronProfile;
  eligible: boolean;
  reasons: string[];
  activeLoans: number;
  pendingFines: number;
  maxActiveLoans: number;
}

export type CopyStatus = 'AVAILABLE' | 'CHECKED_OUT' | 'RESERVED' | 'LOST' | 'DAMAGED';

export interface BookCopy {
  id: string;
  bookId: string;
  barcode: string;
  shelfCode: string | null;
  status: CopyStatus;
  condition: string | null;
}

export interface Book {
  id: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string | null;
  category: string;
  description: string | null;
  totalCopies: number;
  availableCopies: number;
  copies?: BookCopy[];
}

export type LoanStatus = 'CHECKED_OUT' | 'RENEWED' | 'RETURNED' | 'OVERDUE';
export type ReservationStatus = 'PENDING' | 'READY' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';

export interface Loan {
  id: string;
  copyId: string;
  patronId: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  renewalCount: number;
  status: LoanStatus;
  overdueDays: number;
}

export interface Reservation {
  id: string;
  bookId: string;
  patronId: string;
  status: ReservationStatus;
  reservedAt: string;
  expiresAt: string | null;
  queuePosition: number | null;
}

export type FineStatus = 'PENDING' | 'PAID' | 'WAIVED';

export interface Fine {
  id: string;
  loanId: string;
  patronId: string;
  amount: number;
  reason: string;
  status: FineStatus;
  assessedAt: string;
  paidAt: string | null;
  createdAt: string;
}

export interface Payment {
  id: string;
  fineId: string;
  amount: number;
  provider: string;
  reference: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  paidAt: string | null;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string | null;
  patronId: string | null;
  type: string;
  channel: 'IN_APP' | 'EMAIL';
  subject: string;
  body: string;
  status: 'PENDING' | 'SENT' | 'READ' | 'FAILED';
  sentAt: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface ReportOverview {
  generatedAt: string;
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  checkedOutCopies: number;
  totalPatrons: number;
  activePatrons: number;
  suspendedPatrons: number;
  activeLoans: number;
  overdueLoans: number;
  unpaidFines: number;
  unpaidFineAmount: number;
  collectedFineAmount: number;
}

export interface LoanReportRow {
  loanId: string;
  status: string;
  patronId: string;
  patronName: string;
  patronEmail: string;
  copyId: string;
  barcode: string;
  bookTitle: string;
  bookAuthor: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  overdueDays: number;
}

export interface FineReportRow {
  fineId: string;
  status: string;
  patronId: string;
  patronName: string;
  patronEmail: string;
  loanId: string;
  amount: number;
  reason: string;
  assessedAt: string;
  paidAt: string | null;
  paymentReference: string | null;
}
