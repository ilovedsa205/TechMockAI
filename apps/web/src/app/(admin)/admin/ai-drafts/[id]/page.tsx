import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { AutoRefresh } from "@/features/admin/ai-drafts/auto-refresh";
import { RejectForm, ReviewForm } from "@/features/admin/ai-drafts/review-form";
import { errorLabel, kindLabel, statusLabel, statusPill, type DraftDetail } from "@/features/admin/ai-drafts/types";
import { load } from "@/features/admin/shared/api-call";
import { difficultyLabel, formatDateTime } from "@/features/admin/shared/format";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Bản nháp AI" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words">{children}</dd>
    </div>
  );
}

export default async function AiDraftPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const { id } = await params;
  const query = await searchParams;
  const result = await load<DraftDetail>(`/admin/ai-drafts/${encodeURIComponent(id)}`, true);
  const back = <Link href="/admin/ai-drafts" className="btn btn-quiet">Về danh sách</Link>;

  if (result.error !== null) {
    return (
      <>
        <PageHeader title="Bản nháp AI" actions={back} />
        <ErrorState message={result.error} />
      </>
    );
  }

  const draft = result.data;
  const proposal = draft.proposal;
  const isProblem = draft.kind === "PROBLEM";
  const regenerate = <Link href={`/admin/ai-drafts/new?from=${draft.id}`} className="btn btn-secondary">Sinh lại với tham số này</Link>;
  const problemId = draft.resultProblem?.id ?? draft.target?.id ?? draft.meta?.problemId ?? null;

  return (
    <>
      <PageHeader
        title={isProblem ? "Bản nháp đề bài" : "Bản nháp Test Case"}
        description={
          draft.status === "READY"
            ? "Nội dung do AI đề xuất, chưa được duyệt và chưa nằm trong ngân hàng bài toán. Sửa từng mục, xóa phần không phù hợp rồi lưu."
            : undefined
        }
        actions={back}
      />
      {query.approved === "1" && (
        <p role="status" className="mb-4 rounded-md border border-border bg-success-soft px-4 py-3 text-sm text-success">
          Đã lưu nội dung đã duyệt.{" "}
          {problemId && <Link href={`/admin/problems/${problemId}`} className="link">Mở bài toán</Link>}
          {isProblem ? " Bài toán đang ở trạng thái Nháp; công khai ở trang bài toán." : ""}
        </p>
      )}
      {query.rejected === "1" && <p role="status" className="mb-4 text-sm text-success">Đã từ chối bản nháp. Không có nội dung nào được lưu vào ngân hàng bài toán.</p>}
      {draft.status === "PENDING" && <AutoRefresh />}

      <section aria-labelledby="meta-heading" className="panel mb-6 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 id="meta-heading" className="font-medium">Yêu cầu</h2>
          <span className={`pill ${statusPill[draft.status]}`}>{statusLabel[draft.status]}</span>
          {draft.status === "READY" && <span className="pill pill-warning">Chưa duyệt</span>}
        </div>
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <Meta label="Loại nội dung">{kindLabel[draft.kind]}</Meta>
          <Meta label="Chủ đề">{draft.topic}</Meta>
          <Meta label="Vị trí">{draft.position}</Meta>
          <Meta label="Độ khó">{difficultyLabel[draft.difficulty] ?? draft.difficulty}</Meta>
          <Meta label="Người tạo">{draft.adminName}</Meta>
          <Meta label="Tạo lúc"><span className="num">{formatDateTime(draft.createdAt)}</span></Meta>
          {draft.meta?.constraints && <Meta label="Ràng buộc">{draft.meta.constraints}</Meta>}
          {draft.meta?.request && <Meta label="Yêu cầu thêm">{draft.meta.request}</Meta>}
          <Meta label="Phiên bản prompt">{draft.promptVersion.name}, phiên bản {draft.promptVersion.versionNumber}</Meta>
          {draft.target && (
            <Meta label="Bài toán nhận Test Case">
              <Link href={`/admin/problems/${draft.target.id}`} className="link">{draft.target.title}</Link>
              <span className="num text-muted-foreground"> (hiện có {draft.target.testCaseCount} Test Case)</span>
            </Meta>
          )}
          {draft.reviewedAt && <Meta label="Duyệt lúc"><span className="num">{formatDateTime(draft.reviewedAt)}</span></Meta>}
        </dl>
      </section>

      {draft.status === "PENDING" && (
        <div role="status" aria-busy="true" className="panel space-y-3 p-6">
          <p className="font-medium">AI đang sinh bản nháp</p>
          <p className="text-sm text-muted-foreground">Trang tự cập nhật khi có kết quả. Nếu quá vài phút, yêu cầu sẽ được đánh dấu Thất bại và bạn có thể sinh lại.</p>
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-4 w-1/2" />
        </div>
      )}

      {draft.status === "FAILED" && (
        <section role="alert" className="mb-6 rounded-lg border border-destructive/30 bg-danger-soft px-5 py-4 text-sm text-destructive">
          <p className="font-medium">Không sinh được bản nháp</p>
          <p className="mt-1">{errorLabel[draft.errorCode ?? ""] ?? "Có lỗi khi gọi dịch vụ AI."} Không có nội dung nào được lưu vào ngân hàng bài toán.</p>
          {draft.errorCode && <p className="mt-1 font-mono text-xs">Mã lỗi: {draft.errorCode}</p>}
          <div className="mt-4">{regenerate}</div>
        </section>
      )}

      {draft.status === "READY" && proposal && (
        <>
          <ReviewForm key={draft.id} draft={draft} />
          <section aria-labelledby="reject-heading" className="mt-10 border-t border-border pt-6">
            <h2 id="reject-heading" className="mb-3 font-medium">Không dùng bản nháp này</h2>
            <RejectForm id={draft.id} />
          </section>
        </>
      )}

      {(draft.status === "APPROVED" || draft.status === "REJECTED") && proposal && (
        <section aria-labelledby="proposal-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="proposal-heading" className="text-lg font-semibold">Đề xuất gốc của AI</h2>
            {draft.status === "REJECTED" && regenerate}
          </div>
          <p className="text-sm text-muted-foreground">
            {draft.status === "APPROVED"
              ? "Đây là nội dung AI đề xuất, không đổi sau khi tạo. Phần bạn đã chỉnh được lưu trong bài toán."
              : "Bản nháp bị từ chối, không có nội dung nào được lưu."}
          </p>
          {isProblem && (
            <div className="panel space-y-3 p-4">
              <p className="font-medium">{proposal.title}</p>
              <p className="whitespace-pre-wrap text-sm">{proposal.description}</p>
              {proposal.constraints && <p className="whitespace-pre-wrap text-sm text-muted-foreground">Ràng buộc: {proposal.constraints}</p>}
            </div>
          )}
          <div className="panel overflow-x-auto">
            <table className="data-table min-w-[40rem]">
              <caption>Test Case do AI đề xuất</caption>
              <thead>
                <tr>
                  <th scope="col">STT</th>
                  <th scope="col">Loại</th>
                  <th scope="col">Dữ liệu vào</th>
                  <th scope="col">Kết quả mong đợi</th>
                </tr>
              </thead>
              <tbody>
                {proposal.testCases.map((testCase, index) => (
                  <tr key={index}>
                    <td className="num">{index + 1}</td>
                    <td>{testCase.visibility === "SAMPLE" ? "Mẫu" : "Ẩn"}</td>
                    <td><pre className="whitespace-pre-wrap font-mono text-[13px]">{testCase.input}</pre></td>
                    <td><pre className="whitespace-pre-wrap font-mono text-[13px]">{testCase.expectedOutput}</pre></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
