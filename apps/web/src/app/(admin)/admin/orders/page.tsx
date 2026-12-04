import { ReceiptText, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState, ErrorState } from "@/components/app/states";
import { formatDateTime, formatMoney, orderStatusLabel, orderStatusPill } from "@/features/subscription/labels";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { AdminOrder, OrderStatus, Page } from "@/types/api";

export const metadata: Metadata = { title: "Đơn mua gói" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const statuses: OrderStatus[] = ["PENDING", "PAID", "CANCELLED"];

export default async function AdminOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const q = first(params.q);
  const rawStatus = first(params.status);
  const status = statuses.find((value) => value === rawStatus) ?? "";
  const requestedPage = Number(first(params.page));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const query = new URLSearchParams({ page: String(page), pageSize: "20" });
  if (q) query.set("q", q);
  if (status) query.set("status", status);
  const pageHref = (target: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(target));
    next.delete("pageSize");
    return `/admin/orders?${next}`;
  };
  let result: Page<AdminOrder> | undefined;
  let error: string | undefined;
  try {
    result = await api<Page<AdminOrder>>(`/admin/orders?${query}`, { auth: true });
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 401) redirect("/login");
    error = caught instanceof ApiError ? caught.messages.join(" ") : "Không thể tải danh sách đơn mua gói.";
  }
  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  if (result && result.page > totalPages) redirect(pageHref(totalPages));

  return (
    <>
      <header className="mb-6 flex items-center gap-4 rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <ReceiptText aria-hidden="true" className="size-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Đơn mua gói</h1>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Theo dõi các đơn mua gói và thanh toán bằng mã QR ảo. Danh sách chỉ để xem; đơn không được sửa hay hoàn tiền từ đây.</p>
        </div>
      </header>
      <form action="/admin/orders" className="panel mb-6 flex flex-wrap items-end gap-3 p-4" aria-label="Lọc đơn mua gói">
        <div className="min-w-0 basis-full sm:basis-56 sm:flex-1">
          <label htmlFor="order-search" className="field-label">Email, tên, số hóa đơn hoặc mã giao dịch</label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
            <input key={q} id="order-search" name="q" type="search" defaultValue={q} maxLength={200} placeholder="Tìm đơn mua gói" className="field pl-9" />
          </div>
        </div>
        <div className="w-52">
          <label htmlFor="order-status" className="field-label">Trạng thái</label>
          <select key={status} id="order-status" name="status" defaultValue={status} className="field">
            <option value="">Tất cả trạng thái</option>
            {statuses.map((value) => <option key={value} value={value}>{orderStatusLabel[value]}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="btn btn-secondary">Áp dụng</button>
          {(q || status) && <Link href="/admin/orders" scroll={false} className="link text-sm">Xóa bộ lọc</Link>}
        </div>
      </form>
      {error ? (
        <ErrorState message={error} />
      ) : result && result.items.length === 0 ? (
        <EmptyState
          title="Chưa có đơn mua gói phù hợp"
          description="Đơn xuất hiện khi người dùng bấm Mua gói."
          action={(q || status) ? <Link href="/admin/orders" className="btn btn-secondary">Xóa bộ lọc</Link> : undefined}
        />
      ) : result ? (
        <>
          <div className="panel overflow-x-auto">
            <table className="data-table">
              <caption>Danh sách đơn mua gói</caption>
              <thead>
                <tr>
                  <th scope="col">Người mua</th>
                  <th scope="col">Gói</th>
                  <th scope="col">Số tiền</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Hóa đơn</th>
                  <th scope="col">Mã giao dịch</th>
                  <th scope="col">Lần quét</th>
                  <th scope="col">Tạo lúc</th>
                  <th scope="col">Thanh toán lúc</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <p className="font-medium">{order.userName}</p>
                      <p className="text-muted-foreground">{order.userEmail}</p>
                    </td>
                    <td>{order.planName}</td>
                    <td className="num">{formatMoney(order.amount, order.currencyCode)}</td>
                    <td><span className={`pill ${orderStatusPill[order.status]}`}>{orderStatusLabel[order.status]}</span></td>
                    <td className="num">{order.invoiceNumber ?? "—"}</td>
                    <td className="num">{order.transactionCode ?? "—"}</td>
                    <td className="num">{order.paymentAttempts}</td>
                    <td className="num"><time dateTime={order.createdAt}>{formatDateTime(order.createdAt)}</time></td>
                    <td className="num">{order.paidAt ? <time dateTime={order.paidAt}>{formatDateTime(order.paidAt)}</time> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav aria-label="Phân trang đơn mua gói" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <p className="num">Trang {result.page} trên {totalPages}, tổng {result.total} đơn</p>
            <div className="flex gap-2">
              {result.page > 1 && <Link href={pageHref(result.page - 1)} className="btn btn-secondary btn-sm">Trang trước</Link>}
              {result.page < totalPages && <Link href={pageHref(result.page + 1)} className="btn btn-secondary btn-sm">Trang sau</Link>}
            </div>
          </nav>
        </>
      ) : null}
    </>
  );
}
