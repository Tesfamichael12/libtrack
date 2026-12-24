import { Module } from '@nestjs/common';
import { CatalogClient } from './clients/catalog.client';
import { PatronClient } from './clients/patron.client';
import { CirculationService } from './circulation.service';
import { LoansController } from './loans.controller';
import { ReservationsController } from './reservations.controller';

@Module({
  controllers: [LoansController, ReservationsController],
  providers: [CirculationService, PatronClient, CatalogClient],
  exports: [CirculationService],
})
export class CirculationModule {}
