import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { BarChart } from "@/features/admin/dashboard/bar-chart";
import { NoData, RegionError, RegionHeading } from "@/features/admin/dashboard/region";
import {
  formatDay,
  formatNumber,
  isFailed,
  reportStatusLabels,
  sessionStatusLabels,
  type DashboardData,
} from "@/features/admin/dashboard/types";
import { FormErrors } from "@/features/auth/form-errors";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Tổng quan" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const time = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const from = DAY.test(first(params.from)) ? first(params.from) : "";
  const to = DAY.test(first(params.to)) ? first(params.to) : "";
  const query = new URLSearchParams();
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  const currentHref = query.toString() ? `/admin/dashboard?${query}` : "/admin/dashboard";

  let data: DashboardData | undefined;
  let rangeErrors: string[] | undefined;
  let loadError: string | undefined;

  const load = (search: URLSearchParams) =>
    api<DashboardData>(`/admin/dashboard${search.toString() ? `?${search}` : ""}`, { auth: true });

  try {
    data = await load(query);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");

    if (error instanceof ApiError && error.status === 400) {
      // An invalid range keeps showing the default period together with the reason.
      rangeErrors = error.messages;
      try {
        data = await load(new URLSearchParams());
      } catch (fallback) {
        if (fallback instanceof ApiError && fallback.status === 401) redirect("/login");
        loadError = fallback instanceof ApiError ? fallback.messages.join(" ") : "Không thể tải số liệu tổng quan.";
      }
    } else {
      loadError = error instanceof ApiError ? error.messages.join(" ") : "Không thể tải số liệu tổng quan.";
    }
  }

  const retryHref = data ? `/admin/dashboard?from=${data.range.from}&to=${data.range.to}` : currentHref;

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description="Số liệu hoạt động của hệ thống. Chỉ đọc, lấy trực tiếp từ dữ liệu nghiệp vụ."
      />

      <form action="/admin/dashboard" className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="dash-from" className="field-label">Từ ngày</label>
          <input key={data?.range.from ?? from} id="dash-from" name="from" type="date" required defaultValue={data?.range.from ?? from} className="field w-44" />
        </div>
        <div>
          <label htmlFor="dash-to" className="field-label">Đến ngày</label>
          <input key={data?.range.to ?? to} id="dash-to" name="to" type="date" required defaultValue={data?.range.to ?? to} className="field w-44" />
        </div>
        <button type="submit" className="btn btn-primary">Áp dụng</button>
        <Link href={retryHref} className="btn btn-secondary">Làm mới</Link>
        {(from || to) && <Link href="/admin/dashboard" className="btn btn-quiet">30 ngày gần nhất</Link>}
      </form>
      <p className="field-hint mb-4 mt-0">Khoảng thời gian tối đa 366 ngày. Mặc định là 30 ngày gần nhất.</p>

      <FormErrors errors={rangeErrors} />

      {loadError && (
        <div className="space-y-3">
          <ErrorState message={loadError} />
          <Link href={currentHref} className="btn btn-secondary">Thử lại</Link>
        </div>
      )}

      {data && <DashboardBody data={data} retryHref={retryHref} />}
    </>
  );
}

function DashboardBody({ data, retryHref }: { data: DashboardData; retryHref: string }) {
  const { users, sessions, sessionsPerDay, problems, feedback, reports } = data;
  const perDayTotal = isFailed(sessionsPerDay) ? 0 : sessionsPerDay.reduce((sum, row) => sum + row.count, 0);

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        Kỳ báo cáo từ <span className="num">{formatDay(data.range.from)}</span> đến{" "}
        <span className="num">{formatDay(data.range.to)}</span> (<span className="num">{data.range.days}</span> ngày).
        Cập nhật lúc <span className="num">{time.format(new Date(data.generatedAt))}</span>.
      </p>

      <section aria-label="Các chỉ số chính" className="panel grid gap-px overflow-hidden bg-border sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-card p-4">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Tài khoản người dùng</h2>
          {isFailed(users) ? (
            <RegionError retryHref={retryHref} />
          ) : (
            <>
              <p className="num text-3xl font-semibold">{formatNumber(users.total)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                <span className="num">{formatNumber(users.active)}</span> đang hoạt động,{" "}
                <span className="num">{formatNumber(users.locked)}</span> đã khóa
              </p>
              <Link href="/admin/users" className="link mt-3 inline-block text-sm">Quản lý tài khoản</Link>
            </>
          )}
        </div>

        <div className="bg-card p-4">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Phiên đã thi trong kỳ</h2>
          {isFailed(sessions) ? (
            <RegionError retryHref={retryHref} />
          ) : sessions.total === 0 ? (
            <NoData />
          ) : (
            <>
              <p className="num text-3xl font-semibold">{formatNumber(sessions.taken)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Phiên sẵn sàng (<span className="num">{formatNumber(sessions.byStatus.READY)}</span>) chưa bắt đầu nên không tính.
              </p>
            </>
          )}
        </div>

        <div className="bg-card p-4">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Bài toán công khai</h2>
          {isFailed(problems) ? (
            <RegionError retryHref={retryHref} />
          ) : (
            <>
              <p className="num text-3xl font-semibold">{formatNumber(problems.published)}</p>
              <p className="mt-1 text-sm text-muted-foreground">Bài toán người dùng đang thấy trong ngân hàng.</p>
              <Link href="/admin/problems" className="link mt-3 inline-block text-sm">Quản lý bài toán</Link>
            </>
          )}
        </div>

        <div className="bg-card p-4">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Phản hồi chờ xử lý</h2>
          {isFailed(feedback) ? (
            <RegionError retryHref={retryHref} />
          ) : (
            <>
              <p className="num text-3xl font-semibold">{formatNumber(feedback.awaiting)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                <span className="num">{formatNumber(feedback.open)}</span> mới tiếp nhận,{" "}
                <span className="num">{formatNumber(feedback.inProgress)}</span> đang xử lý
              </p>
              <Link href="/admin/feedback" className="link mt-3 inline-block text-sm">Xử lý phản hồi</Link>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="per-day-title">
        <RegionHeading id="per-day-title" title="Phiên đã thi theo ngày" />
        {isFailed(sessionsPerDay) ? (
          <RegionError retryHref={retryHref} />
        ) : perDayTotal === 0 ? (
          <div className="panel p-5"><NoData /></div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="panel p-4">
              <BarChart
                bars={sessionsPerDay.map((row) => ({ label: row.date.slice(5).split("-").reverse().join("/"), value: row.count }))}
                summary={`Số phiên đã thi mỗi ngày từ ${formatDay(data.range.from)} đến ${formatDay(data.range.to)}, tổng ${perDayTotal} phiên. Bảng số liệu bên cạnh có đủ từng ngày.`}
              />
            </div>
            <div className="panel max-h-72 overflow-auto">
              <table className="data-table">
                <caption>Số phiên đã thi theo từng ngày</caption>
                <thead>
                  <tr>
                    <th scope="col">Ngày</th>
                    <th scope="col" className="text-right">Số phiên</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionsPerDay.map((row) => (
                    <tr key={row.date}>
                      <td className="num">{formatDay(row.date)}</td>
                      <td className="num text-right">{formatNumber(row.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <section aria-labelledby="sessions-title">
          <RegionHeading id="sessions-title" title="Phiên theo trạng thái" />
          {isFailed(sessions) ? (
            <RegionError retryHref={retryHref} />
          ) : sessions.total === 0 ? (
            <div className="panel p-5"><NoData /></div>
          ) : (
            <div className="panel overflow-x-auto">
              <table className="data-table">
                <caption>Số phiên tạo trong kỳ theo trạng thái</caption>
                <thead>
                  <tr>
                    <th scope="col">Trạng thái</th>
                    <th scope="col" className="text-right">Số phiên</th>
                    <th scope="col" className="text-right">Tỷ lệ</th>
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(sessionStatusLabels) as (keyof typeof sessionStatusLabels)[]).map((key) => (
                    <tr key={key}>
                      <td>{sessionStatusLabels[key]}</td>
                      <td className="num text-right">{formatNumber(sessions.byStatus[key])}</td>
                      <td className="num text-right">{Math.round((sessions.byStatus[key] / sessions.total) * 100)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="reports-title">
          <RegionHeading id="reports-title" title="Báo cáo đánh giá" />
          {isFailed(reports) ? (
            <RegionError retryHref={retryHref} />
          ) : reports.total === 0 ? (
            <div className="panel p-5"><NoData /></div>
          ) : (
            <div className="panel">
              <div className="overflow-x-auto">
                <table className="data-table">
                  <caption>Số báo cáo đánh giá tạo trong kỳ theo trạng thái</caption>
                  <thead>
                    <tr>
                      <th scope="col">Trạng thái</th>
                      <th scope="col" className="text-right">Số báo cáo</th>
                      <th scope="col" className="text-right">Tỷ lệ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Object.keys(reportStatusLabels) as (keyof typeof reportStatusLabels)[]).map((key) => (
                      <tr key={key}>
                        <td>{reportStatusLabels[key]}</td>
                        <td className="num text-right">{formatNumber(reports.byStatus[key])}</td>
                        <td className="num text-right">{Math.round((reports.byStatus[key] / reports.total) * 100)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-border px-4 py-3 text-sm">
                {reports.averageScore === null ? (
                  <p className="text-muted-foreground">Chưa có báo cáo nào có điểm trong kỳ nên chưa tính điểm trung bình.</p>
                ) : (
                  <p>
                    Điểm trung bình <span className="num font-medium">{reports.averageScore.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}</span>
                    /100, tính trên <span className="num">{formatNumber(reports.scoredCount)}</span> báo cáo đã có điểm. Báo cáo thất bại không bị tính là 0 điểm.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
