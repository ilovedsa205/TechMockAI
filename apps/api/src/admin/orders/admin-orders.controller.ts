import { Controller, Get, Query } from '@nestjs/common';

import { Roles } from '../../auth/auth.decorators.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { ListOrdersDto } from '../../orders/dto/orders.dto.js';
import { closeLapsedOrders } from '../../orders/order-expiry.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** UC34 - read-only list of plan orders. Orders are never edited by an admin. */
@Roles('ADMIN')
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query() query: ListOrdersDto) {
    await closeLapsedOrders(this.prisma);

    const where: Prisma.PlanOrderWhereInput = {
      status: query.status,
      ...(query.q
        ? {
            OR: [
              { invoiceNumber: { contains: query.q, mode: 'insensitive' } },
              { payments: { some: { gatewayCode: { contains: query.q, mode: 'insensitive' } } } },
              { userProfile: { fullName: { contains: query.q, mode: 'insensitive' } } },
              { userProfile: { account: { email: { contains: query.q, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.planOrder.count({ where }),
      this.prisma.planOrder.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          amount: true,
          currencyCode: true,
          status: true,
          invoiceNumber: true,
          createdAt: true,
          paidAt: true,
          servicePlan: { select: { name: true } },
          userProfile: { select: { fullName: true, account: { select: { email: true } } } },
          payments: { where: { status: 'SUCCEEDED' }, take: 1, select: { gatewayCode: true } },
          _count: { select: { payments: true } },
        },
      }),
    ]);

    return {
      total,
      page: query.page,
      pageSize: query.pageSize,
      items: rows.map(({ userProfile, servicePlan, payments, _count, ...order }) => ({
        ...order,
        planName: servicePlan.name,
        userName: userProfile.fullName,
        userEmail: userProfile.account.email,
        transactionCode: payments[0]?.gatewayCode ?? null,
        paymentAttempts: _count.payments,
      })),
    };
  }
}
