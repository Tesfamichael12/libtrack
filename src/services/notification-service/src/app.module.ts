import { Controller, Get, Module } from '@nestjs/common';
import type { ServiceHealth } from '@libtrack/contracts';

@Controller('health')
export class HealthController {
  @Get()
  getHealth(): ServiceHealth {
    return {
      status: 'ok',
      service: 'notification-service',
      timestamp: new Date().toISOString(),
    };
  }
}

@Module({
  controllers: [HealthController],
})
export class AppModule {}
