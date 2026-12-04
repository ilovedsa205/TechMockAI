import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { LEVEL_LABELS, STATUS_PILLS } from "@/features/questionnaire/labels";
import { SurveyForm } from "@/features/questionnaire/survey-forms";
import { api, ApiError } from "@/lib/api";
import type { QuestionnaireSummary } from "@/types/interview";

export const metadata: Metadata = { title: "Phiếu khảo sát" };

const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

export default async function SurveyPage() {
  let surveys: QuestionnaireSummary[];

  try {
    surveys = await api<QuestionnaireSummary[]>("/questionnaires", { auth: true });
  } catch (error) {
    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Phiếu khảo sát"
        description="Chưa có CV? Trả lời vài câu hỏi để AI đặt câu hỏi phỏng vấn sát với trình độ và mục tiêu của bạn. Bước này không bắt buộc."
        actions={<Link href="/cv" className="btn btn-secondary">Dùng CV thay thế</Link>}
      />
      <SurveyForm />
      {surveys.length === 0 ? (
        <EmptyState title="Chưa có phiếu khảo sát nào" description="Điền phiếu ở trên và gửi để bắt đầu." />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <caption>Các phiếu khảo sát đã gửi</caption>
            <thead>
              <tr>
                <th scope="col">Ngày gửi</th>
                <th scope="col">Trình độ</th>
                <th scope="col">Ngôn ngữ</th>
                <th scope="col">Trạng thái</th>
                <th scope="col"><span className="sr-only">Mở</span></th>
              </tr>
            </thead>
            <tbody>
              {surveys.map((survey) => (
                <tr key={survey.id}>
                  <td className="num whitespace-nowrap">{date.format(new Date(survey.createdAt))}</td>
                  <td>{LEVEL_LABELS[survey.answers.level]}</td>
                  <td>{survey.answers.languages.join(", ")}</td>
                  <td>
                    <span className={`pill ${STATUS_PILLS[survey.status].tone}`}>{STATUS_PILLS[survey.status].text}</span>
                  </td>
                  <td className="text-right"><Link href={`/survey/${survey.id}`} className="link">Mở</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
