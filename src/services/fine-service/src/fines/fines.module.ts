import { Module } from '@nestjs/common';
import { FinesController } from './fines.controller';
import { FinesEventConsumer } from './fines.event-consumer';
import { FinesService } from './fines.service';
import { MockPaymentGateway } from './mock-payment.gateway';
import { PAYMENT_GATEWAY } from './payment-gateway.interface';
import { PaymentsController } from './payments.controller';

@Module({
  controllers: [FinesController, PaymentsController],
  providers: [
    FinesService,
    FinesEventConsumer,
    {
      provide: PAYMENT_GATEWAY,
      useClass: MockPaymentGateway,
    },
  ],
  exports: [FinesService],
})
export class FinesModule {}
