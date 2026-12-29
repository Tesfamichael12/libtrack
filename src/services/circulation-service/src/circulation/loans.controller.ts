import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedUser, LoanProfile } from '@libtrack/contracts';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { CirculationService } from './circulation.service';
import { CreateLoanDto } from './dto/create-loan.dto';

@Controller('api/loans')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LoansController {
  constructor(private readonly circulationService: CirculationService) {}

  @Get()
  @Roles('LIBRARIAN', 'ADMIN')
  listLoans(
    @Query('patronId') patronId?: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<LoanProfile[]> {
    return this.circulationService.listLoans({ patronId, status, limit, offset });
  }

  @Post()
  @Roles('LIBRARIAN', 'ADMIN')
  borrow(
    @Body() dto: CreateLoanDto,
    @Headers('authorization') authorization: string | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<LoanProfile> {
    return this.circulationService.borrow(dto, authorization, actor);
  }

  @Get('patron/:patronId/active-count')
  @Roles('LIBRARIAN', 'ADMIN')
  async activeLoanCount(
    @Param('patronId') patronId: string,
  ): Promise<{ patronId: string; activeLoans: number }> {
    const activeLoans = await this.circulationService.countActiveLoansForPatron(patronId);
    return { patronId, activeLoans };
  }

  @Get(':id')
  @Roles('LIBRARIAN', 'ADMIN')
  getLoan(@Param('id') id: string): Promise<LoanProfile> {
    return this.circulationService.getLoan(id);
  }

  @Post(':id/return')
  @Roles('LIBRARIAN', 'ADMIN')
  returnLoan(
    @Param('id') id: string,
    @Headers('authorization') authorization: string | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<LoanProfile> {
    return this.circulationService.returnLoan(id, authorization, actor);
  }

  @Post(':id/renew')
  @Roles('LIBRARIAN', 'ADMIN')
  renewLoan(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<LoanProfile> {
    return this.circulationService.renewLoan(id, actor);
  }
}
