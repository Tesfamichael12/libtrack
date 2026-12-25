export const USER_ROLES = ['PATRON', 'LIBRARIAN', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SERVICE_PORTS = {
  web: 3000,
  auth: 3001,
  patron: 3002,
  catalog: 3003,
  circulation: 3004,
  fine: 3005,
  notification: 3006,
  report: 3007,
} as const;

export const SERVICE_NAMES = [
  'auth-service',
  'patron-service',
  'catalog-service',
  'circulation-service',
  'fine-service',
  'notification-service',
  'report-service',
] as const;

export type ServiceName = (typeof SERVICE_NAMES)[number];

export const EVENT_NAMES = {
  PATRON_REGISTERED: 'patron.registered',
  LOAN_CREATED: 'loan.created',
  LOAN_DUE_SOON: 'loan.due_soon',
  LOAN_OVERDUE: 'loan.overdue',
  LOAN_RETURNED: 'loan.returned',
  FINE_ASSESSED: 'fine.assessed',
  FINE_PAID: 'fine.paid',
  RESERVATION_READY: 'reservation.ready',
} as const;

export type EventName = (typeof EVENT_NAMES)[keyof typeof EVENT_NAMES];

export interface ServiceHealth {
  status: 'ok';
  service: ServiceName;
  timestamp: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  name: string;
  fullName: string;
}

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

export const PATRON_STATUSES = ['ACTIVE', 'SUSPENDED', 'EXPIRED'] as const;
export type PatronStatus = (typeof PATRON_STATUSES)[number];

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

export const COPY_STATUSES = ['AVAILABLE', 'CHECKED_OUT', 'RESERVED', 'LOST', 'DAMAGED'] as const;
export type CopyStatus = (typeof COPY_STATUSES)[number];

export interface BookCopyProfile {
  id: string;
  bookId: string;
  barcode: string;
  shelfCode: string | null;
  status: CopyStatus;
  condition: string | null;
}

export interface BookProfile {
  id: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string | null;
  category: string;
  description: string | null;
  totalCopies: number;
  availableCopies: number;
  copies?: BookCopyProfile[];
}

export const LOAN_STATUSES = ['CHECKED_OUT', 'RENEWED', 'RETURNED', 'OVERDUE'] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

export const RESERVATION_STATUSES = ['PENDING', 'READY', 'FULFILLED', 'CANCELLED', 'EXPIRED'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export interface LoanProfile {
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

export interface ReservationProfile {
  id: string;
  bookId: string;
  patronId: string;
  status: ReservationStatus;
  reservedAt: string;
  expiresAt: string | null;
  queuePosition: number | null;
}

export const FINE_STATUSES = ['PENDING', 'PAID', 'WAIVED'] as const;
export type FineStatus = (typeof FINE_STATUSES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'SUCCESS', 'FAILED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface FineProfile {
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

export interface PaymentProfile {
  id: string;
  fineId: string;
  amount: number;
  provider: string;
  reference: string;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt: string;
}

export interface PaymentConfirmationResult {
  payment: PaymentProfile;
  fine: FineProfile;
}

export const NOTIFICATION_CHANNELS = ['IN_APP', 'EMAIL'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_STATUSES = ['PENDING', 'SENT', 'READ', 'FAILED'] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];

export interface NotificationProfile {
  id: string;
  userId: string | null;
  patronId: string | null;
  type: string;
  channel: NotificationChannel;
  subject: string;
  body: string;
  status: NotificationStatus;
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
  status: LoanStatus;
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
  status: FineStatus;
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
