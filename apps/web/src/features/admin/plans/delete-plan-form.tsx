"use client";

import { useActionState } from "react";
import { FormErrors } from "@/features/auth/form-errors";
import { deletePlanAction, type PlanState } from "./actions";
import type { AdminPlan } from "./types";

export function DeletePlanForm({ plan }: { plan: AdminPlan }) {
  const [state, action, pending] = useActionState(deletePlanAction, {} as PlanState);
  if (plan.isDefault || plan._count.entitlements > 0) {
    return <p className="text-sm text-muted-foreground">Không thể xóa {plan.isDefault ? "gói mặc định" : "gói đã được cấp"}. Chỉ ngừng áp dụng sau khi đã chọn gói mặc định khác nếu cần.</p>;
  }
  return (
    <form action={action} className="panel max-w-2xl space-y-4 p-5">
      <h2 className="font-semibold">Xóa gói dịch vụ</h2>
      <input type="hidden" name="id" value={plan.id} />
      <FormErrors errors={state.errors} />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="confirmed" value="yes" required disabled={pending} className="size-4 accent-primary" />
        Xác nhận xóa vĩnh viễn gói “{plan.name}”.
      </label>
      <button type="submit" className="btn btn-danger" disabled={pending}>{pending ? "Đang xóa..." : "Xóa gói dịch vụ"}</button>
    </form>
  );
}
