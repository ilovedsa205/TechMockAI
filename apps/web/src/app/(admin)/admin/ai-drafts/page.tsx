import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { kindLabel, statusLabel, statusPill, type DraftStatus, type DraftSummary } from "@/features/admin/ai-drafts/types";
import { load } from "@/features/admin/shared/api-call";
import { difficultyLabel, formatDateTime } from "@/features/admin/shared/format";
import { requireUser } from "@/lib/auth";
import type { Page } from "@/types/api";

export const metadata: Metadata = { title: "Sinh nội dung bằng AI" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const statuses = Object.keys(statusLabel) as DraftStatus[];

export default async function AiDraftsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const rawStatus = first(params.status);
  const status = statuses.find((item) => item === rawStatus) ?? "";
  const requestedPage = Number(first(params.page));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const query = new URLSearchParams({ page: String(page), pageSize: "20" });

  if (status) {
    query.set("status", status);
  }

  const pageHref = (target: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(target));
    next.delete("pageSize");

    return `/admin/ai-drafts?${next}`;
  };
  const result = await load<Page<DraftSummary>>(`/admin/ai-drafts?${query}`);
  const totalPages = result.data ? Math.max(1, Math.ceil(result.data.total / result.data.pageSize)) : 1;

  if (result.data && result.data.page > totalPages) {
    redirect(pageHref(totalPages));
  }

  const create = <Link href="/admin/ai-drafts/new" className="btn btn-primary">Sinh bằng AI</Link>;

  return (
    <>
      <PageHeader
        title="Sinh nội dung bằng AI"
        description="AI đề xuất đề bài hoặc Test Case dưới dạng bản nháp. Chỉ khi bạn xem lại, chỉnh sửa và duyệt thì nội dung mới vào ngân hàng bài toán, ở trạng thái Nháp."
        actions={create}
      />
      <form action="/admin/ai-drafts" className="panel mb-6 flex flex-wrap items-end gap-4 p-4">
        <div className="w-56">
          <label htmlFor="draft-status" className="field-label">Trạng thái</label>
          <select key={status} id="draft-status" name="status" defaultValue={status} className="field">
            <option value="">Tất cả trạng thái</option>
            {statuses.map((item) => <option key={item} value={item}>{statusLabel[item]}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="btn btn-primary">Lọc</button>
          {status && <Link href="/admin/ai-drafts" className="link text-sm">Xóa bộ lọc</Link>}
        </div>
      </form>
      {result.error !== null ? (
        <ErrorState message={result.error} />
      ) : result.data.items.length === 0 ? (
        <EmptyState
          title={status ? "Không có bản nháp nào ở trạng thái này" : "Chưa có bản nháp AI nào"}
          description={status ? "Thử trạng thái khác hoặc xóa bộ lọc." : "Chọn Sinh bằng AI để yêu cầu đề bài hoặc Test Case đầu tiên."}
          action={status ? <Link href="/admin/ai-drafts" className="btn btn-secondary">Xóa bộ lọc</Link> : create}
        />
      ) : (
        <>
          <div className="panel overflow-x-auto">
            <table className="data-table min-w-[56rem]">
              <caption>Danh sách bản nháp do AI sinh</caption>
              <thead>
                <tr>
                  <th scope="col">Yêu cầu</th>
                  <th scope="col">Chủ đề và vị trí</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Tạo lúc</th>
                  <th scope="col"><span className="sr-only">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                {result.data.items.map((draft) => (
                  <tr key={draft.id}>
                    <td className="max-w-sm">
                      <p className="font-medium">{kindLabel[draft.kind]}</p>
                      <p className="mt-0.5 line-clamp-2 text-muted-foreground">{draft.request || "Không có yêu cầu thêm"}</p>
                    </td>
                    <td>
                      <p>{draft.topic}</p>
                      <p className="mt-0.5 text-muted-foreground">{draft.position}, {difficultyLabel[draft.difficulty] ?? draft.difficulty}</p>
                    </td>
                    <td><span className={`pill whitespace-nowrap ${statusPill[draft.status]}`}>{statusLabel[draft.status]}</span></td>
                    <td className="num whitespace-nowrap text-muted-foreground">
                      <p>{formatDateTime(draft.createdAt)}</p>
                      <p>{draft.adminName}</p>
                    </td>
                    <td className="text-right"><Link href={`/admin/ai-drafts/${draft.id}`} className="link">{draft.status === "READY" ? "Xem và duyệt" : "Xem"}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav aria-label="Phân trang bản nháp" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <p className="num">Trang {result.data.page} trên {totalPages}, tổng {result.data.total} bản nháp</p>
            <div className="flex gap-2">
              {result.data.page > 1 && <Link href={pageHref(result.data.page - 1)} className="btn btn-secondary btn-sm">Trang trước</Link>}
              {result.data.page < totalPages && <Link href={pageHref(result.data.page + 1)} className="btn btn-secondary btn-sm">Trang sau</Link>}
            </div>
          </nav>
        </>
      )}
    </>
  );
}
