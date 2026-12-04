import Link from "next/link";

import { EmptyState, ErrorState } from "@/components/app/states";
import { api } from "@/lib/api";
import type { HeldPlan } from "@/types/api";

const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "Asia/Ho_Chi_Minh" });

const SOURCE: Record<HeldPlan["source"], string> = {
  PURCHASED: "Đã mua",
  GRANTED: "Quản trị viên cấp",
  REGISTRATION: "Cấp khi đăng ký",
};

const STATUS: Record<HeldPlan["status"], { text: string; tone: string }> = {
  ACTIVE: { text: "Đang dùng", tone: "pill-success" },
  EXHAUSTED: { text: "Hết lượt", tone: "pill-warning" },
  EXPIRED: { text: "Hết hạn", tone: "pill-neutral" },
};

const money = (amount: string) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(amount));

function PlanCard({ plan }: { plan: HeldPlan }) {
  const status = STATUS[plan.status];

  return (
    <article className="panel p-4" aria-label={`${plan.planName}, ${status.text}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold">{plan.planName}</h3>
          <p className="text-sm text-muted-foreground">{SOURCE[plan.source]}</p>
        </div>
        <span className={`pill ${status.tone}`}>{status.text}</span>
      </div>

      <dl className="mt-3 divide-y divide-border text-sm">
        <div className="flex justify-between gap-3 py-2">
          <dt className="text-muted-foreground">Lượt phỏng vấn</dt>
          <dd className="num font-medium">
            {plan.sessionLimit === null ? "Không giới hạn" : `Đã dùng ${plan.used}/${plan.sessionLimit}`}
          </dd>
        </div>
        <div className="flex justify-between gap-3 py-2">
          <dt className="text-muted-foreground">Gợi ý mỗi phiên</dt>
          <dd className="num">{plan.hintLimit === null ? "Không giới hạn" : plan.hintLimit}</dd>
        </div>
        <div className="flex justify-between gap-3 py-2">
          <dt className="text-muted-foreground">Hiệu lực</dt>
          <dd className="text-right">
            <time dateTime={plan.startsAt}>{date.format(new Date(plan.startsAt))}</time>
            {" – "}
            {plan.endsAt ? <time dateTime={plan.endsAt}>{date.format(new Date(plan.endsAt))}</time> : "không hết hạn"}
          </dd>
        </div>
        {plan.order && (
          <div className="flex justify-between gap-3 py-2">
            <dt className="text-muted-foreground">Hóa đơn</dt>
            <dd className="text-right">
              <Link href={`/subscription/checkout/${plan.order.id}`} className="link num">{plan.order.invoiceNumber ?? "Xem đơn"}</Link>
              <span className="num block text-muted-foreground">{money(plan.order.amount)}</span>
            </dd>
          </div>
        )}
      </dl>

      {plan.status === "ACTIVE" && <Link href="/interview/new" className="btn btn-secondary btn-sm mt-3 w-full">Tạo phiên phỏng vấn</Link>}
    </article>
  );
}

/** Every plan the user has held: what is in use now first, then spent periods, each with how it was obtained. */
export async function AccountPlan() {
  let plans: HeldPlan[];
  try {
    plans = await api<HeldPlan[]>("/profile/entitlements", { auth: true });
  } catch {
    return <ErrorState message="Không tải được danh sách gói. Vui lòng thử lại." />;
  }

  const active = plans.filter((plan) => plan.status === "ACTIVE");
  const spent = plans.filter((plan) => plan.status !== "ACTIVE");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {plans.length} gói đã có: {active.length} đang dùng, {spent.length} đã hết hạn hoặc hết lượt.
        </p>
        <Link href="/subscription" className="btn btn-primary btn-sm">Mua gói</Link>
      </div>

      {plans.length === 0 ? (
        <EmptyState title="Bạn chưa có gói nào" description="Vào Gói dịch vụ để chọn và mua gói." />
      ) : (
        <>
          <section aria-labelledby="held-active">
            <h2 id="held-active" className="mb-3 font-semibold">Đang dùng</h2>
            {active.length === 0 ? (
              <p className="panel px-4 py-3 text-sm text-muted-foreground">Hiện không có gói nào còn hiệu lực và còn lượt.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">{active.map((plan) => <PlanCard key={plan.id} plan={plan} />)}</div>
            )}
          </section>

          {spent.length > 0 && (
            <section aria-labelledby="held-spent">
              <h2 id="held-spent" className="mb-3 font-semibold">Đã hết hạn hoặc hết lượt</h2>
              <div className="grid gap-4 md:grid-cols-2">{spent.map((plan) => <PlanCard key={plan.id} plan={plan} />)}</div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
