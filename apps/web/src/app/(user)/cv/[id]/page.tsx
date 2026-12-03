import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { ConfirmForm, DeleteForm, RetryAnalysisForm } from "@/features/cv/cv-forms";
import { api, ApiError } from "@/lib/api";
import type { ResumeSummary } from "@/types/interview";

export const metadata: Metadata = { title: "Xem lại CV" };

const FAILURE: Record<string, string> = {
  EMPTY_TEXT: "Không đọc được chữ trong tệp. Tệp có thể là ảnh quét; hãy tải bản có thể chọn chữ.",
  EXTRACT_ERROR: "Không đọc được nội dung tệp.",
  AI_NOT_CONFIGURED: "Dịch vụ AI chưa được cấu hình.",
  AI_TIMEOUT: "Dịch vụ AI phản hồi quá chậm.",
  AI_BAD_OUTPUT: "AI trả về kết quả không đúng định dạng.",
  AI_ERROR: "Dịch vụ AI đang gặp lỗi.",
  AI_NO_PROMPT: "Chưa có mẫu prompt phân tích CV còn hiệu lực.",
};

type Detail = ResumeSummary & { confirmations: { id: string; confirmedAt: string }[] };

export default async function CvDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let resume: Detail;

  try {
    resume = await api<Detail>(`/resumes/${encodeURIComponent(id)}`, { auth: true });
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();

    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  return (
    <div className="max-w-3xl space-y-8">
      <PageHeader
        title={resume.originalName}
        description={resume.confirmations.length ? "CV này đã có dữ liệu xác nhận và dùng được khi tạo phiên." : "Xem lại kết quả phân tích và xác nhận."}
        actions={<Link href="/cv" className="btn btn-secondary">Danh sách CV</Link>}
      />

      {resume.status === "FAILED" && (
        <div role="alert" className="panel border-destructive/30 p-5">
          <p className="font-medium text-destructive">Phân tích chưa thành công</p>
          <p className="mt-1 text-sm text-muted-foreground">{FAILURE[resume.errorCode ?? ""] ?? "Đã xảy ra lỗi khi phân tích."}</p>
          {!resume.fileDeleted && <RetryAnalysisForm id={resume.id} />}
        </div>
      )}

      {resume.status === "ANALYZED" && resume.analysis && <ConfirmForm id={resume.id} analysis={resume.analysis} />}

      {!resume.fileDeleted && <DeleteForm id={resume.id} />}
    </div>
  );
}
