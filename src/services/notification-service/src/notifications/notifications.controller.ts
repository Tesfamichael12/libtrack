import { Controller, Get, Headers, Param, Patch, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser, NotificationProfile } from '@libtrack/contracts';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { NotificationsService } from './notifications.service';

@Controller('api/notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  list(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<NotificationProfile[]> {
    return this.notificationsService.listForUser(actor, authorization);
  }

  @Get('unread-count')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  unreadCount(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<{ unread: number }> {
    return this.notificationsService.unreadCount(actor, authorization);
  }

  @Patch(':id/read')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  markRead(
    @Param('id') id: string,
    @Headers('authorization') authorization: string | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<NotificationProfile> {
    return this.notificationsService.markRead(id, actor, authorization);
  }
}
