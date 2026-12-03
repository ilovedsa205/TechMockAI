import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';

import { Public } from '../auth/auth.decorators.js';
import { ConfirmPaymentDto } from './dto/orders.dto.js';
import { PaymentsService } from './payments.service.js';

/**
 * The simulated bank app that opens when the QR is scanned. It is public because a phone that scans the code is
 * not signed in; the payment id in the link is the only credential and works for one payment only.
 */
@Public()
@Controller('payments/qr')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get(':id')
  describe(@Param('id', ParseUUIDPipe) id: string) {
    return this.payments.describe(id);
  }

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  confirm(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ConfirmPaymentDto) {
    return this.payments.confirm(id, dto.decision);
  }
}
