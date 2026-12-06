"use client";

import { useActionState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import { confirmPaymentAction, type OrderFormState } from "@/features/subscription/actions";

const initialState: OrderFormState = {};

/** Both buttons post the same form; the clicked one supplies `decision`. */
export function BankAppForm({ paymentId, amountLabel }: { paymentId: string; amountLabel: string }) {
  const [state, action, pending] = useActionState(confirmPaymentAction, initialState);

  return (
    <form action={action} className="space-y-3" aria-label="Xác nhận thanh toán trên ứng dụng ngân hàng ảo">
      <input type="hidden" name="paymentId" value={paymentId} />
      <FormErrors errors={state.errors} />
      <button type="submit" name="decision" value="APPROVE" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Đang xử lý..." : `Xác nhận thanh toán ${amountLabel}`}
      </button>
      <button type="submit" name="decision" value="DECLINE" disabled={pending} className="btn btn-secondary w-full">
        Từ chối
      </button>
    </form>
  );
}
