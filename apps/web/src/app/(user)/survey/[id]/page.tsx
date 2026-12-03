import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { FAILURE_TEXT, LEVEL_LABELS } from "@/features/questionnaire/labels";
import { ConfirmSurveyForm, RetrySurveyForm } from "@/features/questionnaire/survey-forms";
import { api, ApiError } from "@/lib/api";
import type { QuestionnaireAnalysis, QuestionnaireSummary } from "@/types/interview";

export const metadata: Metadata = { title: "Xem lại phiếu khảo sát" };

type Detail = QuestionnaireSummary & {
  confirmation: { id: string; confirmedAt: string; data: QuestionnaireAnalysis } | null;
};

export default async function SurveyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let survey: Detail;

  try {
    survey = await api<Detail>(`/questionnaires/${encodeURIComponent(id)}`, { auth: true });
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();

    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  const { answers, confirmation } = survey;

  return (
    <div className="max-w-3xl space-y-8">
      <PageHeader
        title="Phiếu khảo sát"
        description={confirmation ? "Phiếu này đã được xác nhận và dùng được khi tạo phiên." : "Xem lại kết quả phân tích và xác nhận."}
        actions={<Link href="/survey" className="btn btn-secondary">Danh sách phiếu</Link>}
      />

      <section aria-labelledby="answers-heading" className="panel p-5">
        <h2 id="answers-heading" className="font-medium">Câu trả lời của bạn</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Trình độ</dt>
            <dd>{LEVEL_LABELS[answers.level]}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Số năm kinh nghiệm</dt>
            <dd className="num">{answers.yearsExperience}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Ngôn ngữ</dt>
            <dd>{answers.languages.join(", ")}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Giờ luyện tập mỗi tuần</dt>
            <dd className="num">{answers.weeklyHours}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Điểm mạnh</dt>
            <dd className="whitespace-pre-line">{answers.strengths || "Không nhập"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Mục tiêu</dt>
            <dd className="whitespace-pre-line">{answers.goals || "Không nhập"}</dd>
          </div>
        </dl>
      </section>

      {survey.status === "FAILED" && (
        <div role="alert" className="panel border-destructive/30 p-5">
          <p className="font-medium text-destructive">Phân tích chưa thành công</p>
          <p className="mt-1 text-sm text-muted-foreground">{FAILURE_TEXT[survey.errorCode ?? ""] ?? "Đã xảy ra lỗi khi phân tích."}</p>
          <RetrySurveyForm id={survey.id} />
        </div>
      )}

      {survey.status === "SUBMITTED" && (
        <div className="panel p-5">
          <p className="font-medium">Phiếu chưa được phân tích</p>
          <p className="mt-1 text-sm text-muted-foreground">Quá trình phân tích bị gián đoạn. Bạn có thể chạy lại.</p>
          <RetrySurveyForm id={survey.id} />
        </div>
      )}

      {survey.status === "ANALYZED" && survey.analysis && <ConfirmSurveyForm id={survey.id} analysis={survey.analysis} />}

      {confirmation && (
        <section aria-labelledby="confirmed-heading" className="panel space-y-4 p-5">
          <h2 id="confirmed-heading" className="font-medium">Dữ liệu đã xác nhận</h2>
          <p className="text-sm">{confirmation.data.summary || "Không có tóm tắt."}</p>
          <div>
            <p className="text-sm text-muted-foreground">Kỹ năng</p>
            <p className="text-sm">{confirmation.data.skills.length ? confirmation.data.skills.join(", ") : "Không có"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Nên tập trung hỏi về</p>
            <p className="text-sm">{confirmation.data.interviewFocus.length ? confirmation.data.interviewFocus.join(", ") : "Không có"}</p>
          </div>
          <Link href="/interview/new" className="btn btn-primary">Tạo phiên phỏng vấn</Link>
        </section>
      )}
    </div>
  );
}
