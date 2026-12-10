import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServiceKitModule } from '@libtrack/service-kit';
import { FinesModule } from './fines/fines.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../../.env'],
    }),
    ServiceKitModule,
    FinesModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
