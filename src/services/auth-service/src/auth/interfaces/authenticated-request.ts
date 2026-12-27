import type { AuthenticatedUser } from '@libtrack/contracts';

export interface RequestWithUser {
  headers?: {
    authorization?: string | string[];
  };
  user?: AuthenticatedUser;
}
