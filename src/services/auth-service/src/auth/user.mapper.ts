import type { UserProfile, UserRole } from '@libtrack/contracts';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: string;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toUserProfile(user: UserRecord): UserProfile {
  return {
    id: user.id,
    email: user.email,
    fullName: user.name,
    name: user.name,
    role: user.role as UserRole,
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
