import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';
import { AuthFeatureModule } from './auth/auth.module';
import { betterAuthInstance } from './auth/better-auth.config';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../../.env'],
    }),
    BetterAuthModule.forRoot({
      auth: betterAuthInstance,
      disableGlobalAuthGuard: true,
      bodyParser: {
        json: { limit: '2mb' },
        urlencoded: { limit: '2mb', extended: true },
        rawBody: true,
      },
    }),
    AuthFeatureModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
