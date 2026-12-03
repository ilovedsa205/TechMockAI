import { EntryLink } from "@/components/layout/entry-link";

import { RetryButton } from "@/components/app/retry-button";
import { formatMoney, limitText as limit } from "@/features/subscription/labels";
import { api } from "@/lib/api";
import type { ServicePlan } from "@/types/api";

export async function PlanList() {
  let plans: ServicePlan[];

  try {
    plans = await api<ServicePlan[]>("/public/plans");
  } catch {
    return (
      <div role="alert" className="rounded-md border border-destructive/30 bg-danger-soft px-4 py-3 text-sm text-destructive">
        <p>Không tải được bảng giá.</p>
        <RetryButton />
      </div>
    );
  }

  if (plans.length === 0) {
    return <p className="text-sm text-muted-foreground">Chưa có gói dịch vụ nào được công khai.</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {plans.map((plan) => (
        <article key={plan.id} className="panel flex flex-col p-6">
          <h3 className="font-medium">{plan.name}</h3>
          <p className="num mt-3 text-3xl font-semibold tracking-tight">
            {formatMoney(plan.publishedPrice, plan.currencyCode)}
          </p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{plan.benefits}</p>
          <dl className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Lượt phỏng vấn</dt><dd className="num">{limit(plan.sessionLimit, "lượt")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Gợi ý mỗi phiên</dt><dd className="num">{limit(plan.hintLimit, "gợi ý")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Thời hạn</dt><dd className="num">{limit(plan.durationDays, "ngày")}</dd></div>
          </dl>
          {plan.isDefault ? (
            <EntryLink guestLabel="Đăng ký để dùng" className="btn btn-secondary mt-6" />
          ) : (
            <EntryLink guestLabel="Mua gói" guestHref="/login?next=/subscription" className="btn btn-secondary mt-6" user={{ href: "/subscription", label: "Mua gói" }} />
          )}
        </article>
      ))}
    </div>
  );
}
