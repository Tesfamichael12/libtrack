import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuditService } from './audit/audit.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { EventsService } from './events/events.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') ??
          'libtrack_dev_jwt_secret_change_me',
        signOptions: {
          expiresIn: (configService.get<string>('JWT_EXPIRES_IN') ?? '24h') as any,
        },
      }),
    }),
  ],
  providers: [JwtAuthGuard, RolesGuard, AuditService, EventsService],
  exports: [JwtModule, JwtAuthGuard, RolesGuard, AuditService, EventsService],
})
export class ServiceKitModule {}
