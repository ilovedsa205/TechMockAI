import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ListDialog } from "@/components/app/list-dialog";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { BarChart } from "@/features/admin/dashboard/bar-chart";
import { NoData, RegionError } from "@/features/admin/dashboard/region";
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

  const filter = (
    <form action="/admin/dashboard" className="panel flex flex-wrap items-end gap-3 p-3" aria-label="Khoảng thời gian">
      <div>
        <label htmlFor="dash-from" className="mb-1 block text-sm text-muted-foreground">Từ ngày</label>
        <input key={data?.range.from ?? from} id="dash-from" name="from" type="date" required defaultValue={data?.range.from ?? from} className="field h-9 w-40" />
      </div>
      <div>
        <label htmlFor="dash-to" className="mb-1 block text-sm text-muted-foreground">Đến ngày</label>
        <input key={data?.range.to ?? to} id="dash-to" name="to" type="date" required defaultValue={data?.range.to ?? to} className="field h-9 w-40" />
      </div>
      <button type="submit" className="btn btn-primary h-9">Áp dụng</button>
      <Link href={retryHref} className="btn btn-secondary h-9">Làm mới</Link>
      {(from || to) && <Link href="/admin/dashboard" className="btn btn-quiet h-9">30 ngày gần nhất</Link>}
    </form>
  );

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description="Số liệu chỉ đọc, lấy trực tiếp từ dữ liệu nghiệp vụ."
        actions={filter}
      />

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

function Kpi({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card px-4 py-3">
      <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
      {children}
    </div>
  );
}

function DashboardBody({ data, retryHref }: { data: DashboardData; retryHref: string }) {
  const { users, sessions, sessionsPerDay, problems, feedback, reports } = data;
  const perDayTotal = isFailed(sessionsPerDay) ? 0 : sessionsPerDay.reduce((sum, row) => sum + row.count, 0);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Kỳ báo cáo từ <span className="num">{formatDay(data.range.from)}</span> đến{" "}
        <span className="num">{formatDay(data.range.to)}</span> (<span className="num">{data.range.days}</span> ngày, tối đa 366 ngày).
        Cập nhật lúc <span className="num">{time.format(new Date(data.generatedAt))}</span>.
      </p>

      <section aria-label="Các chỉ số chính" className="panel grid gap-px overflow-hidden bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Kpi title="Tài khoản người dùng">
          {isFailed(users) ? (
            <RegionError retryHref={retryHref} />
          ) : (
            <>
              <p className="num mt-1 text-2xl font-semibold">{formatNumber(users.total)}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                <span className="num">{formatNumber(users.active)}</span> hoạt động, <span className="num">{formatNumber(users.locked)}</span> đã khóa
              </p>
              <Link href="/admin/users" className="link mt-2 inline-block text-sm">Quản lý tài khoản</Link>
            </>
          )}
        </Kpi>

        <Kpi title="Phiên đã thi trong kỳ">
          {isFailed(sessions) ? (
            <RegionError retryHref={retryHref} />
          ) : sessions.total === 0 ? (
            <div className="mt-1"><NoData /></div>
          ) : (
            <>
              <p className="num mt-1 text-2xl font-semibold">{formatNumber(sessions.taken)}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                <span className="num">{formatNumber(sessions.byStatus.READY)}</span> phiên sẵn sàng chưa bắt đầu, không tính.
              </p>
            </>
          )}
        </Kpi>

        <Kpi title="Bài toán công khai">
          {isFailed(problems) ? (
            <RegionError retryHref={retryHref} />
          ) : (
            <>
              <p className="num mt-1 text-2xl font-semibold">{formatNumber(problems.published)}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">Người dùng đang thấy trong ngân hàng.</p>
              <Link href="/admin/problems" className="link mt-2 inline-block text-sm">Quản lý bài toán</Link>
            </>
          )}
        </Kpi>

        <Kpi title="Phản hồi chờ xử lý">
          {isFailed(feedback) ? (
            <RegionError retryHref={retryHref} />
          ) : (
            <>
              <p className="num mt-1 text-2xl font-semibold">{formatNumber(feedback.awaiting)}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                <span className="num">{formatNumber(feedback.open)}</span> mới, <span className="num">{formatNumber(feedback.inProgress)}</span> đang xử lý
              </p>
              <Link href="/admin/feedback" className="link mt-2 inline-block text-sm">Xử lý phản hồi</Link>
            </>
          )}
        </Kpi>
      </section>

      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="panel p-4" aria-labelledby="per-day-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="per-day-title" className="font-semibold">Phiên đã thi theo ngày</h2>
            {!isFailed(sessionsPerDay) && perDayTotal > 0 && (
              <ListDialog bare title="Số phiên theo từng ngày" count={sessionsPerDay.length} buttonLabel="Xem số liệu từng ngày">
                <table className="data-table [&_th]:sticky [&_th]:top-0">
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
              </ListDialog>
            )}
          </div>
          {isFailed(sessionsPerDay) ? (
            <div className="mt-3"><RegionError retryHref={retryHref} /></div>
          ) : perDayTotal === 0 ? (
            <div className="mt-3"><NoData /></div>
          ) : (
            <BarChart
              bars={sessionsPerDay.map((row) => ({ label: row.date.slice(5).split("-").reverse().join("/"), value: row.count }))}
              summary={`Số phiên đã thi mỗi ngày từ ${formatDay(data.range.from)} đến ${formatDay(data.range.to)}, tổng ${perDayTotal} phiên. Bảng số liệu có đủ từng ngày.`}
            />
          )}
        </section>

        <section className="panel" aria-labelledby="sessions-title">
          <h2 id="sessions-title" className="px-4 pt-4 font-semibold">Phiên theo trạng thái</h2>
          {isFailed(sessions) ? (
            <div className="p-4"><RegionError retryHref={retryHref} /></div>
          ) : sessions.total === 0 ? (
            <div className="p-4"><NoData /></div>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="data-table [&_td]:py-2.5 [&_th]:py-2.5">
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
      </div>

      <section className="panel" aria-labelledby="reports-title">
        <h2 id="reports-title" className="px-4 pt-4 font-semibold">Báo cáo đánh giá</h2>
        {isFailed(reports) ? (
          <div className="p-4"><RegionError retryHref={retryHref} /></div>
        ) : reports.total === 0 ? (
          <div className="p-4"><NoData /></div>
        ) : (
          <div className="mt-2 grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="overflow-x-auto">
              <table className="data-table [&_td]:py-2 [&_th]:py-2">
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
            <div className="flex flex-col justify-center gap-1 border-t border-border p-4 text-sm md:border-l md:border-t-0">
              {reports.averageScore === null ? (
                <p className="text-muted-foreground">Chưa có báo cáo nào có điểm trong kỳ nên chưa tính điểm trung bình.</p>
              ) : (
                <>
                  <p className="text-muted-foreground">Điểm trung bình</p>
                  <p className="num text-3xl font-semibold">
                    {reports.averageScore.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}
                    <span className="text-base font-normal text-muted-foreground">/100</span>
                  </p>
                  <p className="text-muted-foreground">
                    Tính trên <span className="num">{formatNumber(reports.scoredCount)}</span> báo cáo đã có điểm. Báo cáo thất bại không bị tính là 0 điểm.
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
