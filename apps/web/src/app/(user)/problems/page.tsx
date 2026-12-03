import { CodeXml, Layers, Search, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/app/states";
import { DifficultyBadge, difficultyLabels } from "@/features/coding/difficulty-badge";
import { FavoriteButton } from "@/features/coding/favorite-button";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { Difficulty, Option, Page, ProblemSummary } from "@/types/api";

export const metadata: Metadata = { title: "Ngân hàng bài toán" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function ProblemsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("USER");
  const params = await searchParams;
  const filters = {
    q: first(params.q),
    topicId: first(params.topicId),
    positionId: first(params.positionId),
    difficulty: first(params.difficulty),
    favoriteOnly: first(params.favoriteOnly),
  };
  const requestedPage = Number(first(params.page));
  const pageNumber = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const query = new URLSearchParams({ page: String(pageNumber), pageSize: "12" });

  for (const [key, value] of Object.entries(filters)) {
    if (value) query.set(key, value);
  }

  let result: Page<ProblemSummary>;
  let topics: Option[];
  let positions: Option[];

  try {
    [result, topics, positions] = await Promise.all([
      api<Page<ProblemSummary>>(`/problems?${query}`, { auth: true }),
      api<Option[]>("/problems/topics", { auth: true }),
      api<Option[]>("/public/positions"),
    ]);
  } catch (error) {
    // A hand-edited address (bad id or difficulty) falls back to the unfiltered list instead of an error page.
    if (error instanceof ApiError && error.status === 400 && (Object.values(filters).some(Boolean) || pageNumber > 1)) {
      redirect("/problems");
    }

    throw error;
  }

  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  if (pageNumber > totalPages) {
    const back = new URLSearchParams(query);

    back.set("page", String(totalPages));
    back.delete("pageSize");
    redirect(`/problems?${back}`);
  }
  const filtered = Object.values(filters).some(Boolean);

  const pageHref = (target: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(target));
    next.delete("pageSize");

    return `/problems?${next}`;
  };

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-primary px-5 py-6 text-primary-foreground sm:px-8 sm:py-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Ngân hàng bài toán</h1>
          <p className="mt-2 max-w-lg text-sm leading-6 text-primary-foreground/80">Chọn bài theo kỹ năng muốn rèn, viết lời giải và chạy thử ngay.</p>
        </div>
        <div className="flex items-center gap-2.5 rounded-full border border-primary-foreground/25 px-4 py-2 text-sm">
          <Layers aria-hidden="true" className="size-4" />
          <span>{topics.length} chủ đề lập trình</span>
        </div>
      </header>

      <form action="/problems" className="panel mb-6 p-4 sm:px-5">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="problem-q" className="sr-only">Từ khóa</label>
            <Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
            <input id="problem-q" name="q" type="search" defaultValue={filters.q} placeholder="Tên hoặc nội dung bài toán" className="field pl-9" />
          </div>
          <button type="submit" className="btn btn-primary">Tìm kiếm</button>
        </div>

        <details open={Boolean(filters.topicId || filters.positionId || filters.difficulty || filters.favoriteOnly)} className="mt-3 border-t border-border pt-3">
          <summary className="w-fit cursor-pointer list-none rounded text-sm font-medium text-link [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-2"><SlidersHorizontal aria-hidden="true" className="size-4" /> Bộ lọc nâng cao</span>
          </summary>
          <div className="mt-4 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="problem-topic" className="field-label">Chủ đề</label>
          <select id="problem-topic" name="topicId" defaultValue={filters.topicId} className="field">
            <option value="">Tất cả chủ đề</option>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="problem-position" className="field-label">Vị trí ứng tuyển</label>
          <select id="problem-position" name="positionId" defaultValue={filters.positionId} className="field">
            <option value="">Tất cả vị trí</option>
            {positions.map((position) => (
              <option key={position.id} value={position.id}>
                {position.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="problem-difficulty" className="field-label">Độ khó</label>
          <select id="problem-difficulty" name="difficulty" defaultValue={filters.difficulty} className="field">
            <option value="">Mọi độ khó</option>
            {(Object.keys(difficultyLabels) as Difficulty[]).map((level) => (
              <option key={level} value={level}>
                {difficultyLabels[level]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="flex h-10 items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="favoriteOnly"
              value="true"
              defaultChecked={filters.favoriteOnly === "true"}
              className="size-4 accent-primary"
            />
            Chỉ yêu thích
          </label>
        </div>
          </div>
        </details>
      </form>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          {filtered ? "Kết quả lọc" : "Danh sách bài toán"}
          <span className="num pill bg-brand-soft text-brand">{result.total}</span>
        </h2>
        {filtered && result.items.length > 0 && <Link href="/problems" className="link text-sm">Xóa bộ lọc</Link>}
      </div>
      {result.items.length === 0 ? (
        <EmptyState
          title={filtered ? "Không có bài toán phù hợp" : "Chưa có bài toán nào"}
          description={filtered ? "Hãy thử từ khóa hoặc bộ lọc khác." : "Bài toán sẽ xuất hiện ở đây khi được công khai."}
          action={filtered ? <Link href="/problems" className="btn btn-secondary">Xóa bộ lọc</Link> : undefined}
        />
      ) : (
        <div className="panel overflow-hidden">
          <table className="data-table">
            <caption>Danh sách bài toán</caption>
            <thead>
              <tr>
                <th scope="col">Bài toán</th>
                <th scope="col" className="hidden md:table-cell">Chủ đề</th>
                <th scope="col" className="hidden lg:table-cell">Vị trí</th>
                <th scope="col" className="hidden sm:table-cell">Độ khó</th>
                <th scope="col" className="w-16">
                  <span className="sr-only">Yêu thích</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((problem) => (
                <tr key={problem.id} className="hover:bg-brand-soft/35">
                  <td>
                    <div className="flex items-start gap-3">
                      <CodeXml aria-hidden="true" className="mt-0.5 hidden size-5 shrink-0 text-brand sm:block" />
                      <div>
                        <Link href={`/problems/${problem.id}`} className="rounded-sm font-semibold text-foreground hover:text-link hover:underline">{problem.title}</Link>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground lg:hidden">
                          <span className="sm:hidden"><DifficultyBadge difficulty={problem.difficulty} /></span>
                          <span className="md:hidden">{problem.topic.name}</span>
                          <span>{problem.jobPosition.name}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden md:table-cell">{problem.topic.name}</td>
                  <td className="hidden text-muted-foreground lg:table-cell">{problem.jobPosition.name}</td>
                  <td className="hidden sm:table-cell">
                    <DifficultyBadge difficulty={problem.difficulty} />
                  </td>
                  <td className="py-1.5">
                    <FavoriteButton problemId={problem.id} isFavorite={problem.isFavorite} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav aria-label="Phân trang bài toán" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span className="num">
          Trang {result.page} / {totalPages}
        </span>

        <div className="flex gap-3">
          {result.page > 1 && (
            <Link href={pageHref(result.page - 1)} className="btn btn-secondary btn-sm">
              Trang trước
            </Link>
          )}
          {result.page < totalPages && (
            <Link href={pageHref(result.page + 1)} className="btn btn-secondary btn-sm">
              Trang sau
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
