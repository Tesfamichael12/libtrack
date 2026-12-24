import { Controller, Get, Header, Query, UseGuards } from '@nestjs/common';
import type {
  FineReportRow,
  LoanReportRow,
  ReportOverview,
} from '@libtrack/contracts';
import { JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { ReportsService } from './reports.service';

@Controller('api/reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  @Roles('LIBRARIAN', 'ADMIN')
  overview(): Promise<ReportOverview> {
    return this.reportsService.getOverview();
  }

  @Get('loans')
  @Roles('LIBRARIAN', 'ADMIN')
  loans(
    @Query('status') status?: string,
    @Query('patronId') patronId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<LoanReportRow[]> {
    return this.reportsService.getLoanReport({ status, patronId, limit, offset });
  }

  @Get('fines')
  @Roles('LIBRARIAN', 'ADMIN')
  fines(
    @Query('status') status?: string,
    @Query('patronId') patronId?: string,
  ): Promise<FineReportRow[]> {
    return this.reportsService.getFineReport({ status, patronId });
  }

  @Get('export')
  @Roles('LIBRARIAN', 'ADMIN')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="libtrack-report.csv"')
  exportCsv(
    @Query('report') report?: string,
    @Query('format') format?: string,
    @Query('status') status?: string,
    @Query('patronId') patronId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<string> {
    return this.reportsService.exportCsv({
      report,
      format,
      status,
      patronId,
      limit,
      offset,
    });
  }
}
