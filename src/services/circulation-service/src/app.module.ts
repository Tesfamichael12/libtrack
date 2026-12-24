import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServiceKitModule } from '@libtrack/service-kit';
import { CirculationModule } from './circulation/circulation.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../../.env'],
    }),
    ServiceKitModule,
    CirculationModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
