import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ErrorState } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { CancelOrderForm, RenewQrForm } from "@/features/subscription/order-actions";
import { QrCode } from "@/features/subscription/qr-code";
import { StatusRefresher } from "@/features/subscription/status-refresher";
import { formatClock, formatDateTime, formatMoney, limitText, orderStatusLabel, orderStatusPill } from "@/features/subscription/labels";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { PlanOrder } from "@/types/api";

export const metadata: Metadata = { title: "Thanh toán đơn mua gói" };

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-4 py-3">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-right font-medium">{children}</dd>
  </div>
);

export default async function CheckoutPage({ params }: { params: Promise<{ orderId: string }> }) {
  await requireUser("USER");
  const { orderId } = await params;
  let order: PlanOrder;
  try {
    order = await api<PlanOrder>(`/orders/${encodeURIComponent(orderId)}`, { auth: true });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    return <ErrorState message="Không tải được đơn mua gói. Vui lòng thử lại." />;
  }

  const amount = formatMoney(order.amount, order.currencyCode);
  const plan = order.servicePlan;
  const lastFailure = order.payments.find((payment) => payment.status === "FAILED" || payment.status === "EXPIRED");

  return (
    <>
      <PageHeader
        title={order.status === "PAID" ? "Biên lai thanh toán" : "Thanh toán đơn mua gói"}
        description={order.status === "PAID" ? "Gói đã được kích hoạt và dùng được ngay." : "Quét mã QR bằng ứng dụng ngân hàng để thanh toán. Mã QR này là mã ảo để thử nghiệm."}
        actions={<Link href="/subscription" className="btn btn-secondary">Về trang gói</Link>}
      />

      <div className="grid max-w-5xl items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <section className="panel p-5" aria-labelledby="order-summary">
          <h2 id="order-summary" className="font-semibold">Đơn mua gói</h2>
          <dl className="mt-3 divide-y divide-border text-sm">
            <Row label="Gói">{plan.name}</Row>
            <Row label="Số tiền"><span className="num">{amount}</span></Row>
            <Row label="Lượt phỏng vấn"><span className="num">{limitText(plan.sessionLimit, "lượt")}</span></Row>
            <Row label="Thời hạn"><span className="num">{limitText(plan.durationDays, "ngày")}</span></Row>
            <Row label="Trạng thái"><span className={`pill ${orderStatusPill[order.status]}`}>{orderStatusLabel[order.status]}</span></Row>
            <Row label="Tạo lúc"><time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time></Row>
            {order.status === "PENDING" && <Row label="Giữ đơn đến"><time dateTime={order.expiresAt}>{formatClock(order.expiresAt)}</time></Row>}
            {order.status === "PAID" && order.invoiceNumber && (
              <>
                <Row label="Số hóa đơn"><span className="num">{order.invoiceNumber}</span></Row>
                <Row label="Mã giao dịch"><span className="num">{order.payments.find((payment) => payment.status === "SUCCEEDED")?.gatewayCode ?? "—"}</span></Row>
                {order.paidAt && <Row label="Thanh toán lúc"><time dateTime={order.paidAt}>{formatDateTime(order.paidAt)}</time></Row>}
                {order.entitlement && (
                  <Row label="Dùng được đến">{order.entitlement.endsAt ? <time dateTime={order.entitlement.endsAt}>{formatDateTime(order.entitlement.endsAt)}</time> : "Không giới hạn"}</Row>
                )}
              </>
            )}
          </dl>
        </section>

        <section className="panel space-y-4 p-5" aria-labelledby="payment-heading">
          <h2 id="payment-heading" className="font-semibold">
            {order.status === "PAID" ? "Đã thanh toán" : order.status === "CANCELLED" ? "Đơn đã đóng" : "Thanh toán bằng QR"}
          </h2>

          {order.status === "PAID" && (
            <>
              <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">Thanh toán thành công. Gói {plan.name} đã được cộng vào tài khoản của bạn.</p>
              <Link href="/interview/new" className="btn btn-primary w-full">Tạo phiên phỏng vấn</Link>
            </>
          )}

          {order.status === "CANCELLED" && (
            <>
              <p className="text-sm text-muted-foreground">Đơn này đã bị hủy hoặc hết hạn nên không thanh toán được nữa.</p>
              <Link href="/subscription" className="btn btn-primary w-full">Chọn gói khác</Link>
            </>
          )}

          {order.status === "PENDING" && order.openPayment && (
            <>
              <StatusRefresher />
              <div className="flex flex-col items-center gap-3 text-center">
                <QrCode content={order.openPayment.qrContent} label={`Mã QR ảo thanh toán ${amount} cho gói ${plan.name}`} />
                <p className="num text-xl font-semibold">{amount}</p>
                <p className="text-sm text-muted-foreground">Mã hết hạn lúc <time dateTime={order.openPayment.expiresAt}>{formatClock(order.openPayment.expiresAt)}</time>. Trang tự cập nhật khi thanh toán xong.</p>
              </div>
              <p className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
                Đây là mã QR ảo, chưa phải mã ngân hàng chính thức. Quét bằng điện thoại cùng mạng hoặc bấm nút dưới đây để mở ứng dụng ngân hàng ảo.
              </p>
              <a href={`/pay/qr/${order.openPayment.id}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary w-full">Mở ứng dụng ngân hàng ảo</a>
              <CancelOrderForm orderId={order.id} />
            </>
          )}

          {order.status === "PENDING" && !order.openPayment && (
            <>
              <p role="status" className="rounded-md bg-warning-soft px-4 py-3 text-sm text-warning">
                {lastFailure?.failureReason ?? "Chưa có mã QR còn hiệu lực."} Bạn có thể tạo mã mới cho đơn này.
              </p>
              <RenewQrForm orderId={order.id} />
              <CancelOrderForm orderId={order.id} />
            </>
          )}
        </section>
      </div>
    </>
  );
}
