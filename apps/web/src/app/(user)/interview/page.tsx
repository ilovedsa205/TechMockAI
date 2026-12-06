import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { difficultyLabels } from "@/features/coding/difficulty-badge";
import { api, ApiError } from "@/lib/api";
import type { Page } from "@/types/api";
import type { SessionStatus, SessionSummary } from "@/types/interview";

export const metadata: Metadata = { title: "Lịch sử phỏng vấn" };

const STATUS: Record<SessionStatus, { text: string; tone: string }> = {
  READY: { text: "Sẵn sàng", tone: "pill-neutral" },
  ACTIVE: { text: "Đang diễn ra", tone: "pill-warning" },
  COMPLETED: { text: "Đã kết thúc", tone: "pill-success" },
};

const OPEN_LABEL: Record<SessionStatus, string> = { READY: "Bắt đầu", ACTIVE: "Tiếp tục", COMPLETED: "Hội thoại" };

const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function InterviewHistoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const requested = Number(single(params.page));
  const page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;
  const statusParam = single(params.status);
  const status = statusParam && statusParam in STATUS ? (statusParam as SessionStatus) : undefined;
  const fromParam = single(params.from);
  const toParam = single(params.to);
  const from = fromParam && DAY.test(fromParam) ? fromParam : undefined;
  const to = toParam && DAY.test(toParam) ? toParam : undefined;
  const filtered = Boolean(status || from || to);
  const query = new URLSearchParams({ page: String(page), pageSize: "10" });

  if (status) query.set("status", status);
  if (from) query.set("from", from);
  if (to) query.set("to", to);

  let result: Page<SessionSummary>;

  try {
    result = await api<Page<SessionSummary>>(`/interview/sessions?${query.toString()}`, { auth: true });
  } catch (error) {
    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const newButton = <Link href="/interview/new" className="btn btn-primary">Phiên mới</Link>;
  const keep = new URLSearchParams();

  if (status) keep.set("status", status);
  if (from) keep.set("from", from);
  if (to) keep.set("to", to);

  const pageHref = (target: number) => `/interview?${new URLSearchParams([...keep.entries(), ["page", String(target)]]).toString()}`;

  return (
    <>
      <PageHeader title="Phỏng vấn" description="Các phiên bạn đã tạo. Bắt đầu phiên sẵn sàng, tiếp tục phiên đang diễn ra hoặc mở phiên đã kết thúc để xem hội thoại và báo cáo." actions={newButton} />

      {(filtered || result.total > 0) && (
        <form method="get" action="/interview" className="panel mb-4 flex flex-wrap items-end gap-4 p-4" aria-label="Lọc lịch sử phiên">
          <div>
            <label htmlFor="status" className="field-label">Trạng thái</label>
            <select id="status" name="status" className="field w-44" defaultValue={status ?? ""}>
              <option value="">Tất cả</option>
              {(Object.keys(STATUS) as SessionStatus[]).map((key) => (
                <option key={key} value={key}>{STATUS[key].text}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="from" className="field-label">Từ ngày</label>
            <input id="from" name="from" type="date" lang="vi" className="field w-44" defaultValue={from ?? ""} />
          </div>
          <div>
            <label htmlFor="to" className="field-label">Đến ngày</label>
            <input id="to" name="to" type="date" lang="vi" className="field w-44" defaultValue={to ?? ""} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-secondary">Lọc</button>
            {filtered && <Link href="/interview" className="btn btn-quiet">Xóa bộ lọc</Link>}
          </div>
        </form>
      )}

      {result.items.length === 0 ? (
        filtered ? (
          <EmptyState title="Không có phiên nào khớp bộ lọc" description="Đổi hoặc xóa bộ lọc để xem các phiên khác." action={<Link href="/interview" className="btn btn-secondary">Xóa bộ lọc</Link>} />
        ) : (
          <EmptyState title="Bạn chưa có phiên phỏng vấn nào" description="Bấm Phiên mới ở góc trên để chọn vị trí, chủ đề và bắt đầu buổi phỏng vấn đầu tiên." />
        )
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <caption>Lịch sử các phiên phỏng vấn</caption>
            <thead>
              <tr>
                <th scope="col">Chủ đề</th>
                <th scope="col">Vị trí</th>
                <th scope="col">Độ khó</th>
                <th scope="col">Tạo lúc</th>
                <th scope="col">Trạng thái</th>
                <th scope="col" className="text-right">Điểm</th>
                <th scope="col"><span className="sr-only">Mở</span></th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium">{item.topic}</td>
                  <td>{item.position}</td>
                  <td>{difficultyLabels[item.difficulty]}</td>
                  <td className="num whitespace-nowrap">{dateTime.format(new Date(item.createdAt))}</td>
                  <td>
                    <span className={`pill ${STATUS[item.status].tone}`}>{STATUS[item.status].text}</span>
                    {item.completionReason === "TIMEOUT" && <span className="ml-2 text-muted-foreground">hết giờ</span>}
                  </td>
                  <td className="num text-right">
                    {item.totalScore !== null ? item.totalScore.toFixed(1) : item.reportStatus === "FAILED" ? "Lỗi chấm" : item.status === "COMPLETED" ? "Đang chấm" : "Chưa có"}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    {item.status === "COMPLETED" && <Link href={`/interview/${item.id}/report`} className="link mr-4">Báo cáo</Link>}
                    <Link href={`/interview/${item.id}`} className="link">{OPEN_LABEL[item.status]}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Phân trang" className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <span className="num">Trang {result.page} trên {totalPages}, tổng {result.total} phiên</span>
          <div className="flex gap-4">
            {page > 1 && <Link href={pageHref(page - 1)} className="link">Trang trước</Link>}
            {page < totalPages && <Link href={pageHref(page + 1)} className="link">Trang sau</Link>}
          </div>
        </nav>
      )}
    </>
  );
}
