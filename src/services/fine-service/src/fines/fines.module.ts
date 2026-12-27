import { Module } from '@nestjs/common';
import { FinesController } from './fines.controller';
import { FinesEventConsumer } from './fines.event-consumer';
import { FinesService } from './fines.service';
import { MockPaymentGateway } from './mock-payment.gateway';
import { PAYMENT_GATEWAY } from './payment-gateway.interface';
import { PaymentsController } from './payments.controller';
import { StripePaymentGateway } from './stripe-payment.gateway';

@Module({
  controllers: [FinesController, PaymentsController],
  providers: [
    FinesService,
    FinesEventConsumer,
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
