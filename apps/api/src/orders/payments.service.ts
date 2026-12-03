import { randomBytes } from 'node:crypto';

import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import type { PaymentDecision } from './dto/orders.dto.js';
import { closeLapsedOrders } from './order-expiry.js';

const DAY_MS = 86_400_000;
const VIETNAM_OFFSET_MS = 7 * 3_600_000;

/**
 * UC33 steps 4-5 - settlement of a QR payment. The QR is simulated: the "bank app" page calls `confirm` with the
 * customer's decision. Only this class turns a payment into an entitlement, so a real gateway would replace the
 * caller (a signed webhook) and leave the rules below unchanged. The payment id is an unguessable UUID.
 */
@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** What the bank-app page shows. Nothing about the buyer is exposed. */
  async describe(paymentId: string) {
    await closeLapsedOrders(this.prisma);

    const payment = await this.prisma.paymentTransaction.findUnique({
      where: { id: paymentId },
      select: {
        id: true,
        status: true,
        amount: true,
        gatewayCode: true,
        failureReason: true,
        expiresAt: true,
        order: { select: { currencyCode: true, invoiceNumber: true, servicePlan: { select: { name: true } } } },
      },
    });

    if (!payment) {
      throw new NotFoundException('Không tìm thấy giao dịch thanh toán.');
    }

    const { order, ...rest } = payment;

    return { ...rest, currencyCode: order.currencyCode, invoiceNumber: order.invoiceNumber, planName: order.servicePlan.name };
  }

  /** Approve or decline a QR payment. Idempotent: a payment that is already settled is returned unchanged. */
  async confirm(paymentId: string, decision: PaymentDecision) {
    await this.prisma.$transaction(async (tx) => {
      const found = await tx.paymentTransaction.findUnique({ where: { id: paymentId }, select: { order: { select: { userProfileId: true } } } });

      if (!found) {
        throw new NotFoundException('Không tìm thấy giao dịch thanh toán.');
      }

      // Same lock order as OrdersService: the user row first.
      await tx.$queryRaw`SELECT id FROM "ho_so_nguoi_dung" WHERE id = ${found.order.userProfileId}::uuid FOR UPDATE`;

      const payment = await tx.paymentTransaction.findUniqueOrThrow({
        where: { id: paymentId },
        include: { order: { include: { servicePlan: true } } },
      });

      if (payment.status !== 'INITIATED') {
        return;
      }

      const { order } = payment;
      const plan = order.servicePlan;
      const now = new Date();
      let status: 'FAILED' | 'EXPIRED' | null = null;
      let reason = '';
      let cancelOrder = false;

      if (payment.expiresAt <= now || order.expiresAt <= now) {
        status = 'EXPIRED';
        reason = 'Mã QR đã hết hạn. Hãy tạo mã mới.';
      } else if (order.status !== 'PENDING') {
        status = 'FAILED';
        reason = 'Đơn mua gói không còn chờ thanh toán.';
      } else if (decision === 'DECLINE') {
        status = 'FAILED';
        reason = 'Bạn đã từ chối thanh toán trên ứng dụng ngân hàng.';
      } else if (!plan.isActive || !plan.isPublic) {
        status = 'FAILED';
        reason = 'Gói này không còn được bán nên đơn đã bị hủy.';
        cancelOrder = true;
      }

      if (status) {
        await tx.paymentTransaction.update({ where: { id: payment.id }, data: { status, failureReason: reason, completedAt: now } });

        if (cancelOrder) {
          await tx.planOrder.update({ where: { id: order.id }, data: { status: 'CANCELLED', cancelledAt: now } });
        }

        return;
      }

      const entitlement = await tx.userEntitlement.create({
        data: {
          userProfileId: order.userProfileId,
          servicePlanId: plan.id,
          startsAt: now,
          endsAt: plan.durationDays ? new Date(now.getTime() + plan.durationDays * DAY_MS) : null,
          sessionLimit: plan.sessionLimit,
          hintLimit: plan.hintLimit,
        },
        select: { id: true },
      });
      const day = new Date(now.getTime() + VIETNAM_OFFSET_MS).toISOString().slice(0, 10).replaceAll('-', '');

      await tx.planOrder.update({
        where: { id: order.id },
        data: { status: 'PAID', entitlementId: entitlement.id, paidAt: now, invoiceNumber: `HD-${day}-${randomBytes(4).toString('hex').toUpperCase()}` },
      });
      await tx.paymentTransaction.update({
        where: { id: payment.id },
        data: { status: 'SUCCEEDED', gatewayCode: `QR-${randomBytes(5).toString('hex').toUpperCase()}`, completedAt: now },
      });
    });

    return this.describe(paymentId);
  }
}
