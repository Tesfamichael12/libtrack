import { Controller, Get, Query, StreamableFile, UseGuards } from '@nestjs/common';
import type { FineReportRow, LoanReportRow, ReportOverview } from '@libtrack/contracts';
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
  async exportReport(
    @Query('report') report?: string,
    @Query('format') format?: string,
    @Query('status') status?: string,
    @Query('patronId') patronId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<StreamableFile> {
    const file = await this.reportsService.exportReport({
      report,
      format,
      status,
      patronId,
      limit,
      offset,
    });
    const buffer = Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data, 'utf8');
    return new StreamableFile(buffer, {
      type: file.contentType,
      disposition: `attachment; filename="${file.filename}"`,
      length: buffer.length,
    });
  }
}
