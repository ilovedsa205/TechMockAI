"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { PlanOrder } from "@/types/api";

export type OrderFormState = { errors?: string[] };

const text = (data: FormData, key: string) => {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
};

const failure = (error: unknown, fallback: string): OrderFormState => {
  if (error instanceof ApiError && error.status === 401) redirect("/login");
  return { errors: error instanceof ApiError ? error.messages : [fallback] };
};

/** UC33 steps 2-3: create the order for a plan, show its QR and continue to checkout. */
export async function buyPlanAction(_previous: OrderFormState, data: FormData): Promise<OrderFormState> {
  await requireUser("USER");
  let order: PlanOrder;
  try {
    order = await api<PlanOrder>("/orders", { method: "POST", auth: true, body: { planId: text(data, "planId") } });
    await api<PlanOrder>(`/orders/${order.id}/payments`, { method: "POST", auth: true });
  } catch (error) {
    return failure(error, "Không thể tạo đơn mua gói. Vui lòng thử lại sau.");
  }

  revalidatePath("/subscription");
  redirect(`/subscription/checkout/${order.id}`);
}

/** Issue a new QR for an unpaid order whose previous QR was declined or lapsed. */
export async function renewQrAction(_previous: OrderFormState, data: FormData): Promise<OrderFormState> {
  await requireUser("USER");
  const orderId = text(data, "orderId");
  try {
    await api<PlanOrder>(`/orders/${encodeURIComponent(orderId)}/payments`, { method: "POST", auth: true });
  } catch (error) {
    // A refused request may have cancelled the order, so the page must show its new state.
    revalidatePath(`/subscription/checkout/${orderId}`);
    return failure(error, "Không thể tạo mã QR mới. Vui lòng thử lại sau.");
  }

  revalidatePath(`/subscription/checkout/${orderId}`);
  return {};
}

export async function cancelOrderAction(_previous: OrderFormState, data: FormData): Promise<OrderFormState> {
  await requireUser("USER");
  try {
    await api<PlanOrder>(`/orders/${encodeURIComponent(text(data, "orderId"))}/cancel`, { method: "POST", auth: true });
  } catch (error) {
    return failure(error, "Không thể hủy đơn. Vui lòng thử lại sau.");
  }

  revalidatePath("/subscription", "layout");
  redirect("/subscription");
}

/**
 * The simulated bank app. Public on purpose: the phone that scans the QR is not signed in and the payment id in
 * the link is the only credential. A real gateway would call the API itself instead of this action.
 */
export async function confirmPaymentAction(_previous: OrderFormState, data: FormData): Promise<OrderFormState> {
  const paymentId = text(data, "paymentId");
  const decision = text(data, "decision");
  try {
    await api(`/payments/qr/${encodeURIComponent(paymentId)}/confirm`, { method: "POST", body: { decision } });
  } catch (error) {
    return { errors: error instanceof ApiError ? error.messages : ["Không thể xử lý thanh toán. Vui lòng thử lại sau."] };
  }

  revalidatePath(`/pay/qr/${paymentId}`);
  revalidatePath("/subscription", "layout");
  revalidatePath("/profile");
  return {};
}
