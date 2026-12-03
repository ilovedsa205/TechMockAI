"use client";

import { useActionState } from "react";

import { buyPlanAction, type OrderFormState } from "@/features/subscription/actions";

const initialState: OrderFormState = {};

export function BuyPlanForm({ planId, planName }: { planId: string; planName: string }) {
  const [state, action, pending] = useActionState(buyPlanAction, initialState);

  return (
    <form action={action} className="mt-6 space-y-2">
      <input type="hidden" name="planId" value={planId} />
      <button type="submit" disabled={pending} aria-label={`Mua gói ${planName}`} className="btn btn-primary w-full">
        {pending ? "Đang tạo đơn..." : "Mua gói"}
      </button>
      {state.errors?.map((message) => (
        <p key={message} role="alert" className="text-sm text-destructive">{message}</p>
      ))}
    </form>
  );
}
