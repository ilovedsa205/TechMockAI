import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { formatDateTime } from "@/features/admin/problems/format";
import { ProblemLifecycle } from "@/features/admin/problems/problem-lifecycle";
import { difficultyLabels, statusLabels, statusPill, type ProblemListItem } from "@/features/admin/problems/types";
import type { CatalogRow } from "@/features/admin/catalog/types";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { Page } from "@/types/api";

export const metadata: Metadata = { title: "Quản lý bài toán" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const difficultyPill: Record<string, string> = { EASY: "pill-success", MEDIUM: "pill-warning", HARD: "pill-danger" };
const notices: Record<string, string> = {
  hidden: "Đã ẩn bài toán. Người dùng không còn thấy bài này.",
  restored: "Đã hiện lại bài toán.",
  deleted: "Đã xóa bài toán và Test Case của nó.",
};

export default async function AdminProblemsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const filters = {
    q: first(params.q).trim(),
    topicId: first(params.topicId),
    jobPositionId: first(params.jobPositionId),
    difficulty: first(params.difficulty),
    status: first(params.status),
  };
  const requestedPage = Number(first(params.page));
  const pageNumber = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const query = new URLSearchParams({ page: String(pageNumber), pageSize: "20" });
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
  const filtered = Object.values(filters).some(Boolean);
  const notice = notices[first(params.notice)];

  let result: Page<ProblemListItem> | undefined;
  let topics: CatalogRow[] = [];
  let positions: CatalogRow[] = [];
  let error: string | undefined;
  try {
    [result, topics, positions] = await Promise.all([
      api<Page<ProblemListItem>>(`/admin/problems?${query}`, { auth: true }),
      api<CatalogRow[]>("/admin/catalog/topics", { auth: true }),
      api<CatalogRow[]>("/admin/catalog/positions", { auth: true }),
    ]);
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 401) redirect("/login");
    error = caught instanceof ApiError ? caught.messages.join(" ") : "Không thể kết nối tới máy chủ.";
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const pageHref = (target: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(target));
    next.delete("pageSize");
    return `/admin/problems?${next}`;
  };
  if (result && result.page > totalPages) redirect(pageHref(totalPages));

  return (
    <>
      <PageHeader
        title="Quản lý bài toán"
        description="Ngân hàng bài toán gồm cả bài Nháp và bài Ẩn. Chỉ bài Công khai mới hiện với người dùng."
        actions={<Link href="/admin/problems/new" className="btn btn-primary">Thêm bài toán</Link>}
      />

      <form action="/admin/problems" className="panel mb-6 grid items-end gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto]">
        <div>
          <label className="field-label" htmlFor="f-q">Tiêu đề</label>
          <input key={filters.q} id="f-q" name="q" className="field" maxLength={200} defaultValue={filters.q} placeholder="Tìm theo tiêu đề" />
        </div>
        <div>
          <label className="field-label" htmlFor="f-topic">Chủ đề</label>
          <select key={filters.topicId} id="f-topic" name="topicId" className="field" defaultValue={filters.topicId}>
            <option value="">Tất cả</option>
            {topics.map((item) => <option key={item.id} value={item.id}>{item.name}{item.isActive ? "" : " (ẩn)"}</option>)}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-position">Vị trí</label>
          <select key={filters.jobPositionId} id="f-position" name="jobPositionId" className="field" defaultValue={filters.jobPositionId}>
            <option value="">Tất cả</option>
            {positions.map((item) => <option key={item.id} value={item.id}>{item.name}{item.isActive ? "" : " (ẩn)"}</option>)}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-difficulty">Độ khó</label>
          <select key={filters.difficulty} id="f-difficulty" name="difficulty" className="field" defaultValue={filters.difficulty}>
            <option value="">Tất cả</option>
            {Object.entries(difficultyLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="f-status">Trạng thái</label>
          <select key={filters.status} id="f-status" name="status" className="field" defaultValue={filters.status}>
            <option value="">Tất cả</option>
            {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="btn btn-primary">Lọc</button>
          {filtered && <Link href="/admin/problems" className="link text-sm">Xóa bộ lọc</Link>}
        </div>
      </form>

      {notice && <p role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 ml-auto max-w-sm rounded-xl border border-success/25 bg-success-soft p-4 text-sm text-success shadow-lg sm:right-6 sm:bottom-6">{notice}</p>}

      {error ? (
        <ErrorState message={error} />
      ) : result && result.items.length === 0 ? (
        <EmptyState
          title={filtered ? "Không có bài toán nào khớp bộ lọc" : "Chưa có bài toán nào"}
          description={filtered ? "Thử bỏ bớt bộ lọc hoặc đổi từ khóa." : "Thêm bài toán đầu tiên, lưu nháp rồi bổ sung Test Case để công khai."}
          action={filtered ? <Link href="/admin/problems" className="btn btn-secondary">Xóa bộ lọc</Link> : <Link href="/admin/problems/new" className="btn btn-primary">Thêm bài toán</Link>}
        />
      ) : result ? (
        <>
          <div className="panel overflow-x-auto">
            <table className="data-table min-w-[56rem]">
              <caption>Danh sách bài toán</caption>
              <thead>
                <tr>
                  <th scope="col">Bài toán</th>
                  <th scope="col">Độ khó</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Test Case</th>
                  <th scope="col">Cập nhật</th>
                  <th scope="col"><span className="sr-only">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((problem) => (
                  <tr key={problem.id}>
                    <td>
                      <Link href={`/admin/problems/${problem.id}`} className="link font-medium">{problem.title}</Link>
                      <p className="mt-0.5 text-muted-foreground">{problem.topic.name}, {problem.jobPosition.name}</p>
                    </td>
                    <td><span className={`pill ${difficultyPill[problem.difficulty] ?? "pill-neutral"}`}>{difficultyLabels[problem.difficulty] ?? problem.difficulty}</span></td>
                    <td><span className={`pill ${statusPill[problem.status]}`}>{statusLabels[problem.status]}</span></td>
                    <td className="num whitespace-nowrap">
                      {problem.testCaseCount} Test Case
                      <p className={problem.sampleCount === 0 ? "text-warning" : "text-muted-foreground"}>{problem.sampleCount === 0 ? "Chưa có mẫu" : `${problem.sampleCount} mẫu`}</p>
                    </td>
                    <td className="num whitespace-nowrap">{formatDateTime(problem.updatedAt)}</td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/admin/problems/${problem.id}`} className="btn btn-secondary btn-sm" aria-label={`Sửa bài toán ${problem.title}`}>Sửa</Link>
                        <ProblemLifecycle mode="list" problem={{ id: problem.id, title: problem.title, status: problem.status, updatedAt: problem.updatedAt }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav aria-label="Phân trang bài toán" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <p className="num">Trang {result.page} trên {totalPages}, tổng {result.total} bài toán</p>
            <div className="flex gap-2">
              {result.page > 1 ? <Link href={pageHref(result.page - 1)} className="btn btn-secondary btn-sm">Trang trước</Link> : null}
              {result.page < totalPages ? <Link href={pageHref(result.page + 1)} className="btn btn-secondary btn-sm">Trang sau</Link> : null}
            </div>
          </nav>
        </>
      ) : null}
    </>
  );
}
