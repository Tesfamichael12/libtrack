import type { PatronProfile, PatronStatus } from '@libtrack/contracts';

export interface PatronRecord {
  id: string;
  userId: string;
  membershipNumber: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  joinedAt: Date;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toPatronProfile(patron: PatronRecord): PatronProfile {
  return {
    id: patron.id,
    userId: patron.userId,
    membershipNumber: patron.membershipNumber,
    fullName: patron.fullName,
    email: patron.email,
    phone: patron.phone,
    status: patron.status as PatronStatus,
    joinedAt: patron.joinedAt.toISOString(),
    expiresAt: patron.expiresAt ? patron.expiresAt.toISOString() : null,
  };
}
