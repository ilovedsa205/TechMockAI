import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';

/** An unpaid order is held for this long before it lapses. */
export const ORDER_TTL_MS = 30 * 60_000;

/** A QR code stays scannable for this long (never past the order's own hold). */
export const PAYMENT_TTL_MS = 10 * 60_000;

/**
 * Close what ran out, for one user or for everybody: unpaid orders past their hold become CANCELLED, QR codes past
 * their time become EXPIRED, and a QR whose order is no longer waiting for payment is failed. Nothing is deleted.
 */
export async function closeLapsedOrders(db: PrismaService | Prisma.TransactionClient, userId?: string) {
  const now = new Date();
  const owner = userId ? { userProfileId: userId } : {};

  await db.planOrder.updateMany({
    where: { status: 'PENDING', expiresAt: { lte: now }, ...owner },
    data: { status: 'CANCELLED', cancelledAt: now },
  });
  await db.paymentTransaction.updateMany({
    where: { status: 'INITIATED', expiresAt: { lte: now }, order: owner },
    data: { status: 'EXPIRED', completedAt: now, failureReason: 'Mã QR đã hết hạn.' },
  });
  await db.paymentTransaction.updateMany({
    where: { status: 'INITIATED', order: { status: { not: 'PENDING' }, ...owner } },
    data: { status: 'FAILED', completedAt: now, failureReason: 'Đơn mua gói không còn chờ thanh toán.' },
  });
}
