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
import type { AuthenticatedUser, ReservationProfile } from '@libtrack/contracts';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { CirculationService } from './circulation.service';
import { CreateReservationDto } from './dto/create-reservation.dto';

@Controller('api/reservations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReservationsController {
  constructor(private readonly circulationService: CirculationService) {}

  @Get()
  @Roles('LIBRARIAN', 'ADMIN')
  listReservations(
    @Query('patronId') patronId?: string,
    @Query('bookId') bookId?: string,
    @Query('status') status?: string,
  ): Promise<ReservationProfile[]> {
    return this.circulationService.listReservations({ patronId, bookId, status });
  }

  @Post()
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  createReservation(
    @Body() dto: CreateReservationDto,
    @Headers('authorization') authorization: string | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ReservationProfile> {
    return this.circulationService.createReservation(dto, authorization, actor);
  }

  @Patch(':id/ready')
  @Roles('LIBRARIAN', 'ADMIN')
  markReady(
    @Param('id') id: string,
    @Headers('authorization') authorization: string | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ReservationProfile> {
    return this.circulationService.markReservationReady(id, actor, authorization);
  }

  @Patch(':id/cancel')
  @Roles('LIBRARIAN', 'ADMIN')
  cancel(@Param('id') id: string, @CurrentUser() actor: AuthenticatedUser): Promise<ReservationProfile> {
    return this.circulationService.cancelReservation(id, actor);
  }
}
