import Link from "next/link";

import { ErrorState } from "@/components/app/states";
import { api } from "@/lib/api";
import type { EntitlementSummary } from "@/types/interview";

const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "Asia/Ho_Chi_Minh" });

export async function AccountPlan() {
  let plan: EntitlementSummary | null;
  try {
    ({ current: plan } = await api<{ current: EntitlementSummary | null }>("/interview/entitlement", { auth: true }));
  } catch {
    return <ErrorState message="Không tải được gói phỏng vấn. Vui lòng thử lại." />;
  }

  return (
    <section className="panel p-5" aria-labelledby="account-plan">
      <h2 id="account-plan" className="font-semibold">Gói phỏng vấn</h2>
      {!plan ? (
        <p className="mt-2 text-sm text-muted-foreground">Bạn chưa có gói phỏng vấn còn hiệu lực và còn lượt.</p>
      ) : (
        <>
          <p className="mt-2 text-lg font-semibold tracking-tight">{plan.planName}</p>
          <dl className="mt-3 divide-y divide-border text-sm">
            <div className="flex justify-between gap-3 py-3">
              <dt className="text-muted-foreground">Lượt còn lại</dt>
              <dd className="num font-medium">{plan.remaining === null ? "Không giới hạn" : `${plan.remaining}/${plan.sessionLimit}`}</dd>
            </div>
            <div className="flex justify-between gap-3 py-3">
              <dt className="text-muted-foreground">Hết hạn</dt>
              <dd className="text-right">{plan.endsAt ? <time dateTime={plan.endsAt}>{date.format(new Date(plan.endsAt))}</time> : "Không giới hạn"}</dd>
            </div>
          </dl>
          <Link href="/interview/new" className="btn btn-secondary mt-3 w-full">Tạo phiên phỏng vấn</Link>
        </>
      )}
      <Link href="/subscription" className="btn btn-quiet mt-2 w-full">Mua gói hoặc xem đơn mua</Link>
    </section>
  );
}
