import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.PORT ?? 3006);
  await app.listen(port);
  console.log(`[notification-service] listening on http://localhost:${port}`);
}

void bootstrap();
