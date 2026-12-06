import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RadarChart } from "@/components/app/charts";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { difficultyLabels } from "@/features/coding/difficulty-badge";
import { AutoRefresh, OptimizationPanel, RetryReportButton } from "@/features/interview/report-widgets";
import { api, ApiError } from "@/lib/api";
import type { ReportView } from "@/types/interview";

export const metadata: Metadata = { title: "Báo cáo đánh giá" };

const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let view: ReportView;

  try {
    view = await api<ReportView>(`/interview/sessions/${encodeURIComponent(id)}/report`, { auth: true });
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();

    if (error instanceof ApiError && error.status === 409) {
      return <ErrorState message="Phiên chưa kết thúc nên chưa có báo cáo." />;
    }

    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  const { session, report } = view;
  const ready = report?.status === "READY";
  const failed = report?.status === "FAILED";
  const waiting = !ready && !failed;
  const heading = `${session.topic}, ${session.position}`;
  const meta = [
    difficultyLabels[session.difficulty],
    `${session.durationMinutes} phút`,
    session.completedAt ? dateTime.format(new Date(session.completedAt)) : null,
    session.completionReason === "TIMEOUT" ? "kết thúc do hết giờ" : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <PageHeader
        title="Báo cáo đánh giá"
        description={`${heading}. ${meta}.`}
        actions={<Link href={`/interview/${session.id}`} className="btn btn-secondary">Xem lại hội thoại</Link>}
      />

      {waiting && (
        <div role="status" className="panel p-6">
          <AutoRefresh />
          <p className="font-medium">Đang chấm điểm phiên của bạn</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Hệ thống chạy toàn bộ Test Case cho bài nộp rồi nhờ AI chấm theo rubric. Trang tự cập nhật.
          </p>
          {view.canRetry && <RetryReportButton sessionId={session.id} />}
        </div>
      )}

      {failed && (
        <div role="alert" className="panel border-destructive/30 p-6">
          <p className="font-medium text-destructive">Không tạo được báo cáo</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Dịch vụ AI chưa phản hồi đúng ({report?.errorCode}). Phiên và câu trả lời của bạn vẫn được giữ nguyên, bạn có thể chấm lại.
          </p>
          <RetryReportButton sessionId={session.id} />
        </div>
      )}

      {ready && report && (
        <div className="space-y-8">
          <section className="panel grid gap-6 p-6 lg:grid-cols-[minmax(0,16rem)_1fr]">
            <div>
              <p className="text-sm text-muted-foreground">Tổng điểm</p>
              <p className="num mt-1 text-5xl font-semibold tracking-tight">
                {report.totalScore?.toFixed(1)}
                <span className="text-xl font-normal text-muted-foreground"> / 100</span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">Gợi ý đã dùng: {session.hintsUsed}</p>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-6">{report.summary}</p>
          </section>

          <section aria-labelledby="criteria" className="grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
            <div className="panel flex justify-center p-4">
              <RadarChart
                label="Biểu đồ radar điểm theo tiêu chí"
                axes={view.criteria.map((criterion) => ({ label: criterion.name, value: criterion.percent ?? 0 }))}
              />
            </div>
            <div className="panel overflow-x-auto">
              <table className="data-table">
                <caption id="criteria">Điểm theo tiêu chí</caption>
                <thead>
                  <tr>
                    <th scope="col">Tiêu chí</th>
                    <th scope="col" className="text-right">Trọng số</th>
                    <th scope="col" className="text-right">Điểm</th>
                    <th scope="col">Nhận xét</th>
                  </tr>
                </thead>
                <tbody>
                  {view.criteria.map((criterion) => (
                    <tr key={criterion.code}>
                      <td className="font-medium">{criterion.name}</td>
                      <td className="num text-right">{Math.round(criterion.weight * 100)}%</td>
                      <td className="num whitespace-nowrap text-right">{criterion.score} / {criterion.maxScore}</td>
                      <td className="text-muted-foreground">{criterion.comment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grid gap-6 md:grid-cols-3">
            {[
              ["Điểm mạnh", report.strengths],
              ["Điểm cần cải thiện", report.improvements],
              ["Đề xuất luyện tập", report.recommendations],
            ].map(([title, body]) => (
              <div key={title} className="panel p-5">
                <h2 className="font-medium">{title}</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{body}</p>
              </div>
            ))}
          </section>
        </div>
      )}

      {view.codeResults.length > 0 && (
        <section aria-labelledby="code" className="mt-8 space-y-4">
          <h2 id="code" className="text-lg font-semibold">Bài lập trình</h2>
          {view.codeResults.map((result) => {
            const optimization = view.optimizations.find((row) => row.answerId === result.answerId) ?? null;

            return (
              <div key={result.answerId} className="panel space-y-4 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-medium">{result.title}</h3>
                  {result.counts && !result.counts.unavailable ? (
                    <p className="num text-sm">
                      Đạt {result.counts.passed}/{result.counts.total} Test Case, trong đó Test Case ẩn {result.counts.hiddenPassed}/{result.counts.hiddenTotal}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">Chưa có kết quả chạy Test Case.</p>
                  )}
                </div>
                {result.tests.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <caption>Kết quả chạy cuối từng Test Case (Test Case ẩn chỉ hiện đạt hay không đạt)</caption>
                      <thead>
                        <tr>
                          <th scope="col">Test</th>
                          <th scope="col">Loại</th>
                          <th scope="col">Kết quả</th>
                          <th scope="col" className="text-right">Thời gian</th>
                          <th scope="col" className="text-right">Bộ nhớ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.tests.map((test) => (
                          <tr key={test.sequence}>
                            <td className="num">{test.sequence}</td>
                            <td>{test.type === "SAMPLE" ? "Mẫu" : test.label ? `Ẩn: ${test.label}` : "Ẩn"}</td>
                            <td>
                              <span className={`pill ${test.status === "PASS" ? "pill-success" : test.status === "FAIL" ? "pill-danger" : "pill-warning"}`}>
                                {test.status === "PASS" ? "Đạt" : test.status === "FAIL" ? "Không đạt" : test.status === "TIMEOUT" ? "Quá thời gian" : test.status === "MEMOUT" ? "Hết bộ nhớ" : "Lỗi chạy"}
                              </span>
                            </td>
                            <td className="num text-right">{test.timeMs === null ? "–" : `${test.timeMs.toFixed(0)} ms`}</td>
                            <td className="num text-right">{test.memoryKb === null ? "–" : `${test.memoryKb} KB`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {result.sourceCode && (
                  <OptimizationPanel
                    sessionId={session.id}
                    answerId={result.answerId}
                    originalCode={result.sourceCode}
                    language={result.language}
                    initial={optimization}
                  />
                )}
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
