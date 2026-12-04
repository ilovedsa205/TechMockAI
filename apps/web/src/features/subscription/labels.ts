import type { OrderStatus, PaymentStatus } from "@/types/api";

export const orderStatusLabel: Record<OrderStatus, string> = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  CANCELLED: "Đã hủy",
};

export const orderStatusPill: Record<OrderStatus, string> = {
  PENDING: "pill-warning",
  PAID: "pill-success",
  CANCELLED: "pill-neutral",
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  INITIATED: "Đang chờ quét mã",
  SUCCEEDED: "Thành công",
  FAILED: "Không thành công",
  EXPIRED: "Mã đã hết hạn",
};

export const limitText = (value: number | null, unit: string) => (value === null ? "Không giới hạn" : `${value} ${unit}`);

export const formatMoney = (amount: string, currencyCode: string) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: currencyCode }).format(Number(amount));

const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const clock = new Intl.DateTimeFormat("vi-VN", { timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

export const formatDateTime = (value: string) => dateTime.format(new Date(value));
export const formatClock = (value: string) => clock.format(new Date(value));
