import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServiceKitModule } from '@libtrack/service-kit';
import { HealthController } from './health.controller';
import { PatronsModule } from './patrons/patrons.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../../.env'],
    }),
    ServiceKitModule,
    PatronsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
