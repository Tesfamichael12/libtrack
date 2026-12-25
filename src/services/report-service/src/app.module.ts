import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServiceKitModule } from '@libtrack/service-kit';
import { HealthController } from './health.controller';
import { ReportsModule } from './reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../../.env'],
    }),
    ServiceKitModule,
    ReportsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
