import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { FormErrors } from "@/features/auth/form-errors";
import {
  feedbackStatuses,
  feedbackTypes,
  formatDateTime,
  statusLabels,
  statusPills,
  typeLabels,
  type AdminFeedbackRow,
} from "@/features/feedback/types";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { Page } from "@/types/api";

export const metadata: Metadata = { title: "Phản hồi của người dùng" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export default async function AdminFeedbackPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const q = first(params.q).trim().slice(0, 200);
  const type = feedbackTypes.find((candidate) => candidate === first(params.type)) ?? "";
  const status = feedbackStatuses.find((candidate) => candidate === first(params.status)) ?? "";
  const from = DAY.test(first(params.from)) ? first(params.from) : "";
  const to = DAY.test(first(params.to)) ? first(params.to) : "";
  const requestedPage = Number(first(params.page));
  const pageNumber = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const filters = new URLSearchParams();
  if (q) filters.set("q", q);
  if (type) filters.set("type", type);
  if (status) filters.set("status", status);
  if (from) filters.set("from", from);
  if (to) filters.set("to", to);
  const filtered = filters.toString() !== "";
  const query = new URLSearchParams(filters);
  query.set("page", String(pageNumber));
  query.set("pageSize", "20");

  const hrefFor = (page: number) => {
    const next = new URLSearchParams(filters);
    if (page > 1) next.set("page", String(page));
    const text = next.toString();
    return text ? `/admin/feedback?${text}` : "/admin/feedback";
  };
  const retryHref = hrefFor(pageNumber);

  let result: Page<AdminFeedbackRow> | undefined;
  let errors: string[] | undefined;
  let loadError: string | undefined;
  try {
    result = await api<Page<AdminFeedbackRow>>(`/admin/feedback?${query}`, { auth: true });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && error.status === 400) errors = error.messages;
    else loadError = error instanceof ApiError ? error.messages.join(" ") : "Không thể tải danh sách phản hồi.";
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  if (result && result.page > totalPages) redirect(hrefFor(totalPages));
  const detailQuery = new URLSearchParams(filters);
  if (pageNumber > 1) detailQuery.set("page", String(pageNumber));
  const backParam = detailQuery.toString();

  return (
    <>
      <PageHeader
        title="Phản hồi của người dùng"
        description="Xem báo lỗi câu hỏi, báo lỗi bài toán và góp ý chung, rồi ghi lại kết quả xử lý."
      />

      <form action="/admin/feedback" className="panel mb-6 grid items-end gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))_auto]">
        <div>
          <label htmlFor="fb-q" className="field-label">Tìm kiếm</label>
          <input key={q} id="fb-q" name="q" defaultValue={q} maxLength={200} placeholder="Nội dung, người gửi hoặc mã PH-..." className="field" />
        </div>
        <div>
          <label htmlFor="fb-type" className="field-label">Loại</label>
          <select key={type} id="fb-type" name="type" defaultValue={type} className="field">
            <option value="">Tất cả loại</option>
            {feedbackTypes.map((value) => <option key={value} value={value}>{typeLabels[value]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="fb-status" className="field-label">Trạng thái</label>
          <select key={status} id="fb-status" name="status" defaultValue={status} className="field">
            <option value="">Tất cả trạng thái</option>
            {feedbackStatuses.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="fb-from" className="field-label">Từ ngày</label>
          <input key={from} id="fb-from" name="from" type="date" defaultValue={from} className="field" />
        </div>
        <div>
          <label htmlFor="fb-to" className="field-label">Đến ngày</label>
          <input key={to} id="fb-to" name="to" type="date" defaultValue={to} className="field" />
        </div>
        <div className="flex items-center gap-2">
          <button type="submit" className="btn btn-primary">Lọc</button>
          {filtered && <Link href="/admin/feedback" className="btn btn-quiet">Xóa lọc</Link>}
        </div>
      </form>

      <FormErrors errors={errors} />

      {loadError && (
        <div className="space-y-3">
          <ErrorState message={loadError} />
          <Link href={retryHref} className="btn btn-secondary">Thử lại</Link>
        </div>
      )}

      {result && result.items.length === 0 && (
        <EmptyState
          title={filtered ? "Không có phản hồi khớp bộ lọc" : "Chưa có phản hồi nào"}
          description={filtered ? "Thử bỏ bớt điều kiện lọc hoặc mở rộng khoảng ngày." : "Phản hồi người dùng gửi sẽ xuất hiện ở đây."}
          action={filtered ? <Link href="/admin/feedback" className="btn btn-secondary">Xóa bộ lọc</Link> : undefined}
        />
      )}

      {result && result.items.length > 0 && (
        <div className="space-y-3">
          <div className="panel overflow-x-auto">
            <table className="data-table min-w-[52rem]">
              <caption>Danh sách phản hồi, mới nhất trước</caption>
              <thead>
                <tr>
                  <th scope="col">Mã</th>
                  <th scope="col">Loại</th>
                  <th scope="col">Nội dung</th>
                  <th scope="col">Người gửi</th>
                  <th scope="col">Gửi lúc</th>
                  <th scope="col">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((item) => (
                  <tr key={item.id}>
                    <td className="whitespace-nowrap">
                      <Link
                        href={`/admin/feedback/${item.id}${backParam ? `?list=${encodeURIComponent(backParam)}` : ""}`}
                        className="link num font-medium"
                      >
                        {item.referenceCode}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap">{typeLabels[item.type]}</td>
                    <td className="max-w-sm break-words">{item.preview}</td>
                    <td>
                      <span className="block">{item.sender.fullName}</span>
                      <span className="block break-all text-muted-foreground">{item.sender.email}</span>
                    </td>
                    <td className="num whitespace-nowrap">{formatDateTime(item.createdAt)}</td>
                    <td className="whitespace-nowrap">
                      <span className={`pill ${statusPills[item.status]}`}>{statusLabels[item.status]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav aria-label="Phân trang phản hồi" className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
            <span className="num">Trang {result.page}/{totalPages}, {result.total} phản hồi</span>
            <div className="flex gap-3">
              {result.page > 1 && <Link href={hrefFor(result.page - 1)} className="link">Trang trước</Link>}
              {result.page < totalPages && <Link href={hrefFor(result.page + 1)} className="link">Trang sau</Link>}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
