import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type {
  AuthenticatedUser,
  PaymentConfirmationResult,
  PaymentProfile,
} from '@libtrack/contracts';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@libtrack/service-kit';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
import { FinesService } from './fines.service';

@Controller('api/payments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(private readonly finesService: FinesService) {}

  @Post('initiate')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  initiate(
    @Body() dto: InitiatePaymentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PaymentProfile> {
    return this.finesService.initiatePayment(dto, actor);
  }

  @Get(':reference')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  getPayment(
    @Param('reference') reference: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PaymentProfile> {
    return this.finesService.getPayment(reference, actor);
  }

  @Post(':reference/confirm')
  @Roles('PATRON', 'LIBRARIAN', 'ADMIN')
  confirm(
    @Param('reference') reference: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PaymentConfirmationResult> {
    return this.finesService.confirmPayment(reference, actor);
  }
}
