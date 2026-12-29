import { Injectable } from '@nestjs/common';
import { serviceRequest } from './service-http';

export interface UserIdentity {
  id: string;
  name: string;
  email: string;
  role?: string;
  isActive?: boolean;
}

@Injectable()
export class DirectoryClient {
  private readonly authUrl = (
    process.env.AUTH_SERVICE_URL ?? 'http://localhost:3001'
  ).replace(/\/$/, '');
  private readonly circulationUrl = (
    process.env.CIRCULATION_SERVICE_URL ?? 'http://localhost:3004'
  ).replace(/\/$/, '');
  private readonly fineUrl = (
    process.env.FINE_SERVICE_URL ?? 'http://localhost:3005'
  ).replace(/\/$/, '');

  getUser(userId: string, authorization?: string): Promise<UserIdentity> {
    return serviceRequest<UserIdentity>(
      `${this.authUrl}/api/users/${encodeURIComponent(userId)}/summary`,
      { authorization },
    );
  }

  async getActiveLoanCount(patronId: string, authorization?: string): Promise<number> {
    const result = await serviceRequest<{ activeLoans: number }>(
      `${this.circulationUrl}/api/loans/patron/${encodeURIComponent(patronId)}/active-count`,
      { authorization },
    );
    return result.activeLoans;
  }

  async getPendingFineCount(patronId: string, authorization?: string): Promise<number> {
    const result = await serviceRequest<{ pendingFines: number }>(
      `${this.fineUrl}/api/fines/patron/${encodeURIComponent(patronId)}/pending-count`,
      { authorization },
    );
    return result.pendingFines;
  }
}
