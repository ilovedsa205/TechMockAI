import type { Metadata } from "next";
import Link from "next/link";

import { RadarChart, TrendChart } from "@/components/app/charts";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { api, ApiError } from "@/lib/api";
import type { StatsView } from "@/types/interview";

export const metadata: Metadata = { title: "Thống kê năng lực" };

const shortDate = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
const longDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

type Search = { from?: string; to?: string; topicId?: string; difficulty?: string };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function StatsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const filters: Search = {
    from: first(raw.from),
    to: first(raw.to),
    topicId: first(raw.topicId),
    difficulty: first(raw.difficulty),
  };
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value) query.set(key, value);
  }

  const filtered = query.size > 0;
  let stats: StatsView;
  let topics: { id: string; name: string }[] = [];

  try {
    [stats, topics] = await Promise.all([
      api<StatsView>(`/interview/stats${filtered ? `?${query}` : ""}`, { auth: true }),
      api<{ id: string; name: string }[]>("/problems/topics", { auth: true }).catch(() => []),
    ]);
  } catch (error) {
    return (
      <>
        <PageHeader title="Thống kê năng lực" />
        <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />
        {filtered && <p className="mt-4"><Link href="/stats" className="link">Xóa bộ lọc</Link></p>}
      </>
    );
  }

  const filterForm = (
    <form method="get" action="/stats" className="panel flex flex-wrap items-end gap-3 p-3" aria-label="Bộ lọc thống kê">
      <label className="grid gap-1 text-sm">
        Từ ngày
        <input type="date" name="from" defaultValue={filters.from} className="field h-9" />
      </label>
      <label className="grid gap-1 text-sm">
        Đến ngày
        <input type="date" name="to" defaultValue={filters.to} className="field h-9" />
      </label>
      <label className="grid gap-1 text-sm">
        Chủ đề
        <select name="topicId" defaultValue={filters.topicId} className="field h-9">
          <option value="">Tất cả chủ đề</option>
          {topics.map((topic) => (
            <option key={topic.id} value={topic.id}>{topic.name}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Độ khó
        <select name="difficulty" defaultValue={filters.difficulty} className="field h-9">
          <option value="">Tất cả</option>
          <option value="EASY">Dễ</option>
          <option value="MEDIUM">Trung bình</option>
          <option value="HARD">Khó</option>
        </select>
      </label>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary h-9">Áp dụng</button>
        {filtered && <Link href="/stats" className="btn btn-secondary h-9">Xóa bộ lọc</Link>}
      </div>
    </form>
  );

  if (stats.count === 0) {
    return (
      <div className="space-y-4">
        <PageHeader title="Thống kê năng lực" />
        {filterForm}
        {filtered ? (
          <EmptyState
            title="Không có phiên nào khớp bộ lọc"
            description="Thử nới khoảng ngày, chủ đề hoặc độ khó, hoặc xóa bộ lọc để xem toàn bộ."
            action={<Link href="/stats" className="btn btn-secondary">Xóa bộ lọc</Link>}
          />
        ) : (
          <EmptyState
            title="Chưa có dữ liệu để thống kê"
            description="Thống kê được tính từ các phiên đã kết thúc và chấm xong. Phiên lỗi chấm không bị tính là 0 điểm."
            action={<Link href="/interview/new" className="btn btn-primary">Tạo phiên phỏng vấn</Link>}
          />
        )}
      </div>
    );
  }

  const weakest = [...stats.criterionAverages].sort((a, b) => a.percent - b.percent)[0];

  return (
    <div className="space-y-4">
      <PageHeader title="Thống kê năng lực" actions={filterForm} />

      {stats.rubricVersions.length > 1 && (
        <p role="note" className="panel border-warning/40 p-4 text-sm">
          Các phiên dưới đây được chấm theo {stats.rubricVersions.length} phiên bản rubric khác nhau ({stats.rubricVersions.map((version) => `${version.label}: ${version.sessions} phiên`).join("; ")}).
          Điểm giữa các phiên bản rubric chỉ mang tính tham khảo khi so sánh.
        </p>
      )}

      <dl className="panel grid divide-y divide-border sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-4 py-2.5">
          <dt className="text-sm text-muted-foreground">Số phiên đã chấm</dt>
          <dd className="num mt-0.5 text-2xl font-semibold">{stats.count}</dd>
        </div>
        <div className="px-4 py-2.5">
          <dt className="text-sm text-muted-foreground">Điểm trung bình</dt>
          <dd className="num mt-0.5 text-2xl font-semibold">{stats.averageScore?.toFixed(1)}</dd>
        </div>
        <div className="px-4 py-2.5">
          <dt className="text-sm text-muted-foreground">Điểm cao nhất</dt>
          <dd className="num mt-0.5 text-2xl font-semibold">{stats.bestScore?.toFixed(1)}</dd>
        </div>
        <div className="min-w-0 px-4 py-2.5">
          <dt className="text-sm text-muted-foreground">Cần luyện nhiều nhất</dt>
          <dd className="mt-1 truncate font-semibold" title={weakest?.name}>{weakest ? `${weakest.name} (${weakest.percent.toFixed(0)}%)` : "—"}</dd>
        </div>
      </dl>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
        <div className="min-w-0 space-y-4">
          <section className="panel p-4" aria-labelledby="trend-heading">
            <h2 id="trend-heading" className="font-medium">Điểm qua từng phiên</h2>
            <TrendChart
              label="Biểu đồ điểm tổng theo thời gian"
              points={stats.sessions.map((session) => ({ label: shortDate.format(new Date(session.completedAt)), value: session.totalScore }))}
            />
          </section>

          <details className="group panel">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="font-medium">Lịch sử các phiên <span className="num text-sm font-normal text-muted-foreground">({stats.sessions.length})</span></span>
              <span className="btn btn-secondary btn-sm">
                <span className="group-open:hidden">Xem danh sách</span>
                <span className="hidden group-open:inline">Ẩn danh sách</span>
              </span>
            </summary>
            <div className="max-h-80 overflow-auto border-t border-border">
            <table className="data-table">
              <caption>Điểm từng phiên đã chấm</caption>
              <thead>
                <tr>
                  <th scope="col">Ngày</th>
                  <th scope="col">Chủ đề</th>
                  <th scope="col">Vị trí</th>
                  <th scope="col" className="text-right">Điểm</th>
                  <th scope="col"><span className="sr-only">Báo cáo</span></th>
                </tr>
              </thead>
              <tbody>
                {[...stats.sessions].reverse().map((session) => (
                  <tr key={session.sessionId}>
                    <td className="num whitespace-nowrap">{longDate.format(new Date(session.completedAt))}</td>
                    <td className="font-medium">{session.topic}</td>
                    <td>{session.position}</td>
                    <td className="num text-right">{session.totalScore.toFixed(1)}</td>
                    <td className="text-right"><Link href={`/interview/${session.sessionId}/report`} className="link">Báo cáo</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </details>
        </div>

        <section className="panel p-4" aria-labelledby="criteria-heading">
          <h2 id="criteria-heading" className="font-medium">Trung bình theo tiêu chí</h2>
          <div className="mt-2 flex justify-center">
            <RadarChart label="Biểu đồ radar điểm trung bình theo tiêu chí" axes={stats.criterionAverages.map((item) => ({ label: item.name, value: item.percent }))} />
          </div>
          <table className="data-table mt-2 [&_td]:py-1.5 [&_th]:py-2">
            <caption className="sr-only">Điểm trung bình theo từng tiêu chí</caption>
            <thead>
              <tr>
                <th scope="col">Tiêu chí</th>
                <th scope="col" className="text-right">Trung bình</th>
              </tr>
            </thead>
            <tbody>
              {stats.criterionAverages.map((item) => (
                <tr key={item.code}>
                  <td>{item.name}</td>
                  <td className="num text-right">{item.percent.toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
