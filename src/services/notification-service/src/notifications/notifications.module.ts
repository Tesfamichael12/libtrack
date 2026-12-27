import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsEventConsumer } from './notifications.event-consumer';
import { NotificationsService } from './notifications.service';

@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService, MailService, NotificationsEventConsumer],
  exports: [NotificationsService],
})
export class NotificationsModule {}
