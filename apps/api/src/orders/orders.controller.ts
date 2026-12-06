import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';

import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CreateOrderDto } from './dto/orders.dto.js';
import { OrdersService } from './orders.service.js';

/** UC33 - the buyer is always the authenticated user. */
@Roles('USER')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.accountId, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.orders.list(user.accountId);
  }

  /** Declared before `:id` so it is not read as an order id. */
  @Get('active-plans')
  activePlans(@CurrentUser() user: AuthenticatedUser) {
    return this.orders.activePlans(user.accountId);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.get(user.accountId, id);
  }

  /** Show the payment QR of the order (issues a new one when none is valid). */
  @Post(':id/payments')
  @HttpCode(HttpStatus.OK)
  startPayment(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.startPayment(user.accountId, id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.cancel(user.accountId, id);
  }
}
