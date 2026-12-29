import { Injectable } from '@nestjs/common';
import type { PatronEligibility, PatronProfile } from '@libtrack/contracts';
import { serviceRequest } from './service-http';

@Injectable()
export class PatronClient {
  private readonly baseUrl = (
    process.env.PATRON_SERVICE_URL ?? 'http://localhost:3002'
  ).replace(/\/$/, '');

  getEligibility(patronId: string, authorization?: string): Promise<PatronEligibility> {
    return serviceRequest<PatronEligibility>(
      `${this.baseUrl}/api/patrons/${encodeURIComponent(patronId)}/eligibility`,
      { authorization },
    );
  }

  getById(patronId: string, authorization?: string): Promise<PatronProfile> {
    return serviceRequest<PatronProfile>(
      `${this.baseUrl}/api/patrons/${encodeURIComponent(patronId)}`,
      { authorization },
    );
  }

  getMyPatron(authorization?: string): Promise<PatronProfile> {
    return serviceRequest<PatronProfile>(`${this.baseUrl}/api/patrons/me`, {
      authorization,
    });
  }
}
