import { Module } from '@nestjs/common';
import { PatronsController } from './patrons.controller';
import { DirectoryClient } from './clients/directory.client';
import { PatronsService } from './patrons.service';

@Module({
  controllers: [PatronsController],
  providers: [PatronsService, DirectoryClient],
  exports: [PatronsService],
})
export class PatronsModule {}
