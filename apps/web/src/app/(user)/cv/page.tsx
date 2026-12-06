import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { UploadForm } from "@/features/cv/cv-forms";
import { api, ApiError } from "@/lib/api";
import type { ResumeSummary } from "@/types/interview";

export const metadata: Metadata = { title: "CV của tôi" };

const STATUS: Record<ResumeSummary["status"], { text: string; tone: string }> = {
  UPLOADED: { text: "Đã tải lên", tone: "pill-neutral" },
  EXTRACTED: { text: "Đã đọc nội dung", tone: "pill-neutral" },
  ANALYZED: { text: "Chờ bạn xác nhận", tone: "pill-warning" },
  FAILED: { text: "Phân tích lỗi", tone: "pill-danger" },
};

const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

export default async function CvPage() {
  let resumes: ResumeSummary[];

  try {
    resumes = await api<ResumeSummary[]>("/resumes", { auth: true });
  } catch (error) {
    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="CV của tôi"
        description="Tải CV để AI đặt câu hỏi sát với kinh nghiệm của bạn. Bước này không bắt buộc."
        actions={<Link href="/survey" className="btn btn-secondary">Chưa có CV? Điền phiếu khảo sát</Link>}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <UploadForm />
      {resumes.length === 0 ? (
        <EmptyState title="Chưa có CV nào" description="Tải một tệp PDF hoặc DOCX để bắt đầu." />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <caption>Danh sách CV đã tải lên</caption>
            <thead>
              <tr>
                <th scope="col">Tệp</th>
                <th scope="col">Tải lên</th>
                <th scope="col">Trạng thái</th>
                <th scope="col"><span className="sr-only">Mở</span></th>
              </tr>
            </thead>
            <tbody>
              {resumes.map((resume) => (
                <tr key={resume.id}>
                  <td className="font-medium">{resume.originalName}</td>
                  <td className="num whitespace-nowrap">{date.format(new Date(resume.createdAt))}</td>
                  <td>
                    <span className={`pill ${resume.latestConfirmationId ? "pill-success" : STATUS[resume.status].tone}`}>
                      {resume.latestConfirmationId ? "Đã xác nhận" : STATUS[resume.status].text}
                    </span>
                  </td>
                  <td className="text-right"><Link href={`/cv/${resume.id}`} className="link">Mở</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>
    </div>
  );
}
