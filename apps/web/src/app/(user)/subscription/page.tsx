import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState, ErrorState } from "@/components/app/states";
import { ListDialog } from "@/components/app/list-dialog";
import { PageHeader } from "@/components/app/page-header";
import { BuyPlanForm } from "@/features/subscription/buy-plan-form";
import { formatDateTime, formatMoney, limitText, orderStatusLabel, orderStatusPill } from "@/features/subscription/labels";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { PlanOrder, ServicePlan } from "@/types/api";
import type { EntitlementSummary } from "@/types/interview";

export const metadata: Metadata = { title: "Gói dịch vụ" };

const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "Asia/Ho_Chi_Minh" });

export default async function SubscriptionPage() {
  await requireUser("USER");
  let plans: ServicePlan[];
  let orders: PlanOrder[];
  let current: EntitlementSummary | null;
  let inUse: string[];
  try {
    const [catalog, mine, entitlement, active] = await Promise.all([
      api<ServicePlan[]>("/public/plans"),
      api<PlanOrder[]>("/orders", { auth: true }),
      api<{ current: EntitlementSummary | null }>("/interview/entitlement", { auth: true }),
      api<{ planIds: string[] }>("/orders/active-plans", { auth: true }),
    ]);
    plans = catalog;
    orders = mine;
    current = entitlement.current;
    inUse = active.planIds;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    return <ErrorState message="Không tải được danh sách gói. Vui lòng thử lại." />;
  }

  const waiting = orders.find((order) => order.status === "PENDING");

  return (
    <>
      <PageHeader
        title="Gói dịch vụ"
        description="Chọn gói, quét mã QR để thanh toán và dùng ngay. Mã QR hiện là mã ảo để thử nghiệm: không có tiền thật được chuyển."
      />

      <div className="space-y-8">
        <section className="panel p-5" aria-labelledby="current-plan">
          <h2 id="current-plan" className="font-semibold">Gói đang dùng</h2>
          {current ? (
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="text-lg font-semibold tracking-tight text-foreground">{current.planName}</span>
              {" · "}
              {current.remaining === null ? "Không giới hạn lượt" : `còn ${current.remaining}/${current.sessionLimit} lượt`}
              {" · "}
              {current.endsAt ? `hết hạn ${date.format(new Date(current.endsAt))}` : "không hết hạn"}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Bạn chưa có gói còn hiệu lực và còn lượt.</p>
          )}
        </section>

        {waiting && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-warning-soft px-4 py-3 text-sm text-warning">
            <p>Bạn có một đơn chưa thanh toán: gói {waiting.servicePlan.name}, {formatMoney(waiting.amount, waiting.currencyCode)}.</p>
            <Link href={`/subscription/checkout/${waiting.id}`} className="btn btn-secondary btn-sm">Tiếp tục thanh toán</Link>
          </div>
        )}

        <section aria-labelledby="plan-catalog">
          <h2 id="plan-catalog" className="mb-4 font-semibold">Các gói đang bán</h2>
          {plans.length === 0 ? (
            <EmptyState title="Chưa có gói nào được công khai" description="Vui lòng quay lại sau." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan) => (
                <article key={plan.id} className="panel flex flex-col p-6">
                  <h3 className="font-medium">{plan.name}</h3>
                  <p className="num mt-3 text-3xl font-semibold tracking-tight">{formatMoney(plan.publishedPrice, plan.currencyCode)}</p>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{plan.benefits}</p>
                  <dl className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
                    <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Lượt phỏng vấn</dt><dd className="num">{limitText(plan.sessionLimit, "lượt")}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Gợi ý mỗi phiên</dt><dd className="num">{limitText(plan.hintLimit, "gợi ý")}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Thời hạn</dt><dd className="num">{limitText(plan.durationDays, "ngày")}</dd></div>
                  </dl>
                  <div className="mt-auto">
                    {plan.isDefault || Number(plan.publishedPrice) <= 0 ? (
                      <p className="mt-6 text-sm text-muted-foreground">Gói mặc định, được cấp khi đăng ký tài khoản.</p>
                    ) : inUse.includes(plan.id) ? (
                      <p role="status" className="mt-6 rounded-md bg-success-soft px-4 py-2.5 text-center text-sm font-medium text-success">Đang sử dụng. Mua lại khi hết hạn hoặc hết lượt.</p>
                    ) : (
                      <BuyPlanForm planId={plan.id} planName={plan.name} />
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section aria-label="Lịch sử đơn mua">
          {orders.length === 0 ? (
            <p className="panel px-4 py-3 text-sm text-muted-foreground"><span className="font-medium text-foreground">Lịch sử đơn mua</span> · Bạn chưa mua gói nào.</p>
          ) : (
            <ListDialog title="Lịch sử đơn mua" count={orders.length}>
              <table className="data-table [&_th]:sticky [&_th]:top-0">
                <caption>Lịch sử đơn mua gói</caption>
                <thead>
                  <tr>
                    <th scope="col">Gói</th>
                    <th scope="col">Số tiền</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Ngày tạo</th>
                    <th scope="col">Hóa đơn</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <Link href={`/subscription/checkout/${order.id}`} className="link font-medium">{order.servicePlan.name}</Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">{order.status === "PENDING" ? "Bấm để thanh toán" : order.status === "PAID" ? "Bấm để xem biên lai" : "Bấm để xem chi tiết"}</p>
                      </td>
                      <td className="num">{formatMoney(order.amount, order.currencyCode)}</td>
                      <td><span className={`pill ${orderStatusPill[order.status]}`}>{orderStatusLabel[order.status]}</span></td>
                      <td className="num"><time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time></td>
                      <td className="num">{order.invoiceNumber ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ListDialog>
          )}
        </section>
      </div>
    </>
  );
}
