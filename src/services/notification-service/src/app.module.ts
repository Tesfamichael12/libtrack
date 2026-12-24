import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServiceKitModule } from '@libtrack/service-kit';
import { HealthController } from './health.controller';
import { NotificationsModule } from './notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../../.env'],
    }),
    ServiceKitModule,
    NotificationsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
