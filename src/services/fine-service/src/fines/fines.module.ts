import { Module } from '@nestjs/common';
import {
  MockPaymentGateway,
  PAYMENT_GATEWAY,
  StripePaymentGateway,
} from '@libtrack/payment-adapter';
import { PatronClient } from './clients/patron.client';
import { FinesController } from './fines.controller';
import { FinesEventConsumer } from './fines.event-consumer';
import { FinesService } from './fines.service';
import { PaymentsController } from './payments.controller';

@Module({
  controllers: [FinesController, PaymentsController],
  providers: [
    FinesService,
    FinesEventConsumer,
    PatronClient,
    {
      provide: PAYMENT_GATEWAY,
      useFactory: () => {
        const provider = (process.env.PAYMENT_PROVIDER ?? 'mock').toLowerCase();
        return provider === 'stripe' ? new StripePaymentGateway() : new MockPaymentGateway();
      },
    },
  ],
  exports: [FinesService],
})
export class FinesModule {}
