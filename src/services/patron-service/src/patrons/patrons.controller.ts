import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type {
  AuthenticatedUser,
  PatronEligibility,
  PatronProfile,
} from '@libtrack/contracts';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { CreatePatronDto } from './dto/create-patron.dto';
import { UpdatePatronDto } from './dto/update-patron.dto';
import { PatronsService } from './patrons.service';

@Controller('api/patrons')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PatronsController {
  constructor(private readonly patronsService: PatronsService) {}

  @Get('me')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  getMe(@CurrentUser() user: AuthenticatedUser): Promise<PatronProfile> {
    return this.patronsService.getOrCreateForUser(user);
  }

  @Get()
  @Roles('LIBRARIAN', 'ADMIN')
  listPatrons(
    @Query('status') status?: string,
    @Query('q') q?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<PatronProfile[]> {
    return this.patronsService.listPatrons({ status, q, limit, offset });
  }

  @Post()
  @Roles('LIBRARIAN', 'ADMIN')
  createPatron(
    @Body() dto: CreatePatronDto,
    @Headers('authorization') authorization: string | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PatronProfile> {
    return this.patronsService.createPatron(dto, actor, authorization);
  }

  @Get(':id')
  @Roles('LIBRARIAN', 'ADMIN')
  getPatron(@Param('id') id: string): Promise<PatronProfile> {
    return this.patronsService.getPatron(id);
  }

  @Patch(':id')
  @Roles('LIBRARIAN', 'ADMIN')
  updatePatron(
    @Param('id') id: string,
    @Body() dto: UpdatePatronDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PatronProfile> {
    return this.patronsService.updatePatron(id, dto, actor);
  }

  @Get(':id/eligibility')
  @Roles('LIBRARIAN', 'ADMIN')
  getEligibility(
    @Param('id') id: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<PatronEligibility> {
    return this.patronsService.getEligibility(id, authorization);
  }
}
