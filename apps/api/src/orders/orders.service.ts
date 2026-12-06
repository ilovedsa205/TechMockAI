import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateOrderDto } from './dto/orders.dto.js';
import { closeLapsedOrders, ORDER_TTL_MS, PAYMENT_TTL_MS } from './order-expiry.js';

const orderSelect = {
  id: true,
  amount: true,
  currencyCode: true,
  status: true,
  invoiceNumber: true,
  createdAt: true,
  expiresAt: true,
  paidAt: true,
  cancelledAt: true,
  servicePlan: { select: { id: true, name: true, sessionLimit: true, hintLimit: true, durationDays: true } },
  entitlement: { select: { startsAt: true, endsAt: true } },
  payments: {
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { id: true, status: true, gatewayCode: true, failureReason: true, createdAt: true, expiresAt: true, completedAt: true },
  },
} satisfies Prisma.PlanOrderSelect;

type OrderRow = Prisma.PlanOrderGetPayload<{ select: typeof orderSelect }>;

/**
 * UC33 - buying a plan. The order records the price at the moment it is created. It is paid by scanning a QR
 * code, which is simulated (see PaymentsService): a successful payment creates a new entitlement period that
 * starts at once. The interview flow always spends the newest usable period, so a purchased plan is used before
 * what is left of an older one.
 */
@Injectable()
export class OrdersService {
  private readonly frontendUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.frontendUrl = (config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000').replace(/\/+$/, '');
  }

  /** Start an order for a sold plan. A previous unpaid order of the same user is replaced. */
  async create(userId: string, dto: CreateOrderDto) {
    const order = await this.prisma.$transaction(async (tx) => {
      await this.lockUser(tx, userId);
      await closeLapsedOrders(tx, userId);

      const plan = await tx.servicePlan.findFirst({ where: { id: dto.planId, isActive: true, isPublic: true, isDefault: false } });

      if (!plan || !plan.publishedPrice.gt(0)) {
        throw new ConflictException('Gói này hiện không được bán. Hãy chọn gói khác.');
      }

      if ((await this.inUsePlanIds(tx, userId)).includes(plan.id)) {
        throw new ConflictException('Bạn đang dùng gói này và vẫn còn lượt. Hãy mua lại khi gói hết hạn hoặc hết lượt.');
      }

      const now = new Date();

      await tx.planOrder.updateMany({
        where: { userProfileId: userId, status: 'PENDING' },
        data: { status: 'CANCELLED', cancelledAt: now },
      });
      await closeLapsedOrders(tx, userId);

      return tx.planOrder.create({
        data: {
          userProfileId: userId,
          servicePlanId: plan.id,
          amount: plan.publishedPrice,
          currencyCode: plan.currencyCode,
          expiresAt: new Date(now.getTime() + ORDER_TTL_MS),
        },
        select: orderSelect,
      });
    });

    return this.present(order);
  }

  /** Plans the user is using right now: a period that has started, has not ended and still has interview turns left. */
  async activePlans(userId: string) {
    return { planIds: await this.inUsePlanIds(this.prisma, userId) };
  }

  private async inUsePlanIds(db: PrismaService | Prisma.TransactionClient, userId: string) {
    const now = new Date();
    const periods = await db.userEntitlement.findMany({
      where: { userProfileId: userId, startsAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      select: { servicePlanId: true, sessionLimit: true, _count: { select: { interviewUsages: true } } },
    });

    return [...new Set(periods.filter((row) => row.sessionLimit === null || row._count.interviewUsages < row.sessionLimit).map((row) => row.servicePlanId))];
  }

  async list(userId: string) {
    await closeLapsedOrders(this.prisma, userId);

    const orders = await this.prisma.planOrder.findMany({
      where: { userProfileId: userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: orderSelect,
    });

    return orders.map((order) => this.present(order));
  }

  async get(userId: string, orderId: string) {
    await closeLapsedOrders(this.prisma, userId);

    const order = await this.prisma.planOrder.findFirst({ where: { id: orderId, userProfileId: userId }, select: orderSelect });

    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn mua gói.');
    }

    return this.present(order);
  }

  /** Show the QR of an unpaid order. The current QR is reused while it is valid; otherwise a new one is issued. */
  async startPayment(userId: string, orderId: string) {
    const refusal = await this.prisma.$transaction(async (tx) => {
      await this.lockUser(tx, userId);
      await closeLapsedOrders(tx, userId);

      const order = await tx.planOrder.findFirst({
        where: { id: orderId, userProfileId: userId },
        include: { servicePlan: true, payments: { where: { status: 'INITIATED' }, select: { id: true } } },
      });

      if (!order) {
        throw new NotFoundException('Không tìm thấy đơn mua gói.');
      }

      if (order.status === 'PAID') {
        return 'Đơn này đã được thanh toán.';
      }

      if (order.status === 'CANCELLED') {
        return 'Đơn mua gói đã bị hủy hoặc hết hạn. Hãy tạo đơn mới.';
      }

      if (!order.servicePlan.isActive || !order.servicePlan.isPublic || !order.servicePlan.publishedPrice.equals(order.amount)) {
        await tx.planOrder.update({ where: { id: order.id }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
        await closeLapsedOrders(tx, userId);

        return 'Gói không còn được bán hoặc giá đã thay đổi nên đơn đã bị hủy. Hãy tạo đơn mới với giá hiện hành.';
      }

      if (order.payments.length === 0) {
        const now = Date.now();

        await tx.paymentTransaction.create({
          data: { orderId: order.id, amount: order.amount, expiresAt: new Date(Math.min(order.expiresAt.getTime(), now + PAYMENT_TTL_MS)) },
        });
      }

      return null;
    });

    if (refusal) {
      throw new ConflictException(refusal);
    }

    return this.get(userId, orderId);
  }

  /** Cancel an unpaid order. Cancelling a cancelled order is a no-op; a paid order cannot be cancelled. */
  async cancel(userId: string, orderId: string) {
    await this.prisma.$transaction(async (tx) => {
      await this.lockUser(tx, userId);
      const order = await tx.planOrder.findFirst({ where: { id: orderId, userProfileId: userId }, select: { id: true, status: true } });

      if (!order) {
        throw new NotFoundException('Không tìm thấy đơn mua gói.');
      }

      if (order.status === 'PAID') {
        throw new ConflictException('Đơn đã thanh toán nên không thể hủy.');
      }

      if (order.status === 'PENDING') {
        await tx.planOrder.update({ where: { id: order.id }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
        await closeLapsedOrders(tx, userId);
      }
    });

    return this.get(userId, orderId);
  }

  /** The QR content is a link to the simulated bank-app page; `openPayment` is the QR that can still be scanned. */
  private present({ payments, ...order }: OrderRow) {
    const open = payments.find((payment) => payment.status === 'INITIATED') ?? null;

    return {
      ...order,
      payments,
      openPayment: open ? { id: open.id, expiresAt: open.expiresAt, qrContent: `${this.frontendUrl}/pay/qr/${open.id}` } : null,
    };
  }

  /** Serialise this user's purchases and admin grants so two requests cannot interleave. */
  private async lockUser(tx: Prisma.TransactionClient, userId: string) {
    await tx.$queryRaw`SELECT id FROM "ho_so_nguoi_dung" WHERE id = ${userId}::uuid FOR UPDATE`;
  }
}
