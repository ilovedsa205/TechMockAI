"use client";

import { useActionState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import { cancelOrderAction, renewQrAction, type OrderFormState } from "@/features/subscription/actions";

const initialState: OrderFormState = {};

export function RenewQrForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(renewQrAction, initialState);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="orderId" value={orderId} />
      <FormErrors errors={state.errors} />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Đang tạo mã..." : "Tạo mã QR mới"}
      </button>
    </form>
  );
}

export function CancelOrderForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(cancelOrderAction, initialState);

  return (
    <form action={action} aria-label="Hủy đơn mua gói" className="space-y-2">
      <input type="hidden" name="orderId" value={orderId} />
      <FormErrors errors={state.errors} />
      <button type="submit" disabled={pending} className="btn btn-quiet w-full">
        {pending ? "Đang hủy..." : "Hủy đơn"}
      </button>
    </form>
  );
}
