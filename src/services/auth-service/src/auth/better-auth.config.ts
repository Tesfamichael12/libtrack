import { resolve } from 'node:path';
import { config as loadEnv } from 'dotenv';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@libtrack/database';

loadEnv({ path: resolve(__dirname, '../../../../../.env') });

const parseOrigins = (value: string | undefined): string[] => {
  if (!value) {
    return ['http://localhost:3000'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const port = process.env.PORT ?? '3001';

/**
 * Better Auth is reused as the identity, password hashing, session, and account
 * management engine for LibTrack.
 *
 * Its native handler is mounted at `/api/better-auth/*` so LibTrack's public
 * contract endpoints remain under `/api/auth/*` (register, login, verify, me).
 */
export const betterAuthInstance = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  secret:
    process.env.BETTER_AUTH_SECRET ??
    process.env.JWT_SECRET ??
    'libtrack_dev_better_auth_secret_change_me_32chars',
  baseURL: process.env.BETTER_AUTH_URL ?? `http://localhost:${port}`,
  basePath: '/api/better-auth',
  trustedOrigins: parseOrigins(process.env.TRUSTED_ORIGINS),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    requireEmailVerification: false,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'PATRON',
        input: false,
      },
      isActive: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
});
