import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BankAppForm } from "@/features/subscription/bank-app-form";
import { formatClock, formatMoney, paymentStatusLabel } from "@/features/subscription/labels";
import { api, ApiError } from "@/lib/api";
import type { QrPayment } from "@/types/api";

export const metadata: Metadata = { title: "Ứng dụng ngân hàng ảo", robots: { index: false } };

type Props = { params: Promise<{ paymentId: string }> };

async function BankApp({ params }: Props) {
  const { paymentId } = await params;
  let payment: QrPayment;
  try {
    payment = await api<QrPayment>(`/payments/qr/${encodeURIComponent(paymentId)}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    return (
      <main className="mx-auto flex min-h-screen max-w-sm items-center px-4">
        <p role="alert" className="rounded-md border border-destructive/30 bg-danger-soft px-4 py-3 text-sm text-destructive">Không tải được giao dịch. Vui lòng thử lại sau.</p>
      </main>
    );
  }

  const amount = formatMoney(payment.amount, payment.currencyCode);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-4 py-8">
      <p className="rounded-md bg-warning-soft px-3 py-2 text-center text-xs font-medium text-warning">
        ỨNG DỤNG NGÂN HÀNG ẢO · chỉ để thử nghiệm, không chuyển tiền thật
      </p>

      <section className="panel space-y-4 p-6" aria-labelledby="bank-title">
        <h1 id="bank-title" className="text-lg font-semibold tracking-tight">Xác nhận chuyển khoản</h1>
        <dl className="divide-y divide-border text-sm">
          <div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">Người nhận</dt><dd className="font-medium">TechMock AI</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">Nội dung</dt><dd className="text-right font-medium">Mua gói {payment.planName}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">Số tiền</dt><dd className="num text-lg font-semibold">{amount}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">Mã hết hạn lúc</dt><dd className="num"><time dateTime={payment.expiresAt}>{formatClock(payment.expiresAt)}</time></dd></div>
        </dl>

        {payment.status === "INITIATED" ? (
          <BankAppForm paymentId={payment.id} amountLabel={amount} />
        ) : (
          <div className="space-y-3">
            <p
              role="status"
              className={`rounded-md px-4 py-3 text-sm ${payment.status === "SUCCEEDED" ? "bg-success-soft text-success" : "bg-danger-soft text-destructive"}`}
            >
              <span className="font-medium">{paymentStatusLabel[payment.status]}.</span>{" "}
              {payment.status === "SUCCEEDED" ? `Mã giao dịch ${payment.gatewayCode ?? ""}${payment.invoiceNumber ? `, hóa đơn ${payment.invoiceNumber}` : ""}.` : payment.failureReason}
            </p>
            <Link href="/subscription" className="btn btn-secondary w-full">Về trang gói dịch vụ</Link>
          </div>
        )}
      </section>
    </main>
  );
}

export default function BankAppPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main aria-busy="true" className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-4 py-8">
          <div className="skeleton h-72 w-full" />
        </main>
      }
    >
      <BankApp params={params} />
    </Suspense>
  );
}
