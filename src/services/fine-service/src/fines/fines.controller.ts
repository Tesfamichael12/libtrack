import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedUser, FineProfile } from '@libtrack/contracts';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { AssessFineDto } from './dto/assess-fine.dto';
import { FinesService } from './fines.service';

@Controller('api/fines')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FinesController {
  constructor(private readonly finesService: FinesService) {}

  @Get()
  @Roles('LIBRARIAN', 'ADMIN')
  listFines(
    @Query('patronId') patronId?: string,
    @Query('loanId') loanId?: string,
    @Query('status') status?: string,
  ): Promise<FineProfile[]> {
    return this.finesService.listFines({ patronId, loanId, status });
  }

  @Get('me')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  listMyFines(@CurrentUser() actor: AuthenticatedUser): Promise<FineProfile[]> {
    return this.finesService.listMyFines(actor);
  }

  @Post('assess')
  @Roles('LIBRARIAN', 'ADMIN')
  assess(
    @Body() dto: AssessFineDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<FineProfile> {
    return this.finesService.assessFine(dto, actor);
  }

  @Get(':id')
  @Roles('LIBRARIAN', 'ADMIN')
  getFine(@Param('id') id: string): Promise<FineProfile> {
    return this.finesService.getFine(id);
  }

  @Post(':id/waive')
  @Roles('LIBRARIAN', 'ADMIN')
  waive(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<FineProfile> {
    return this.finesService.waiveFine(id, actor);
  }
}
