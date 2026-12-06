import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { NewSessionForm } from "@/features/interview/new-session-form";
import { LEVEL_LABELS } from "@/features/questionnaire/labels";
import { api, ApiError } from "@/lib/api";
import type { Option, Profile } from "@/types/api";
import type { EntitlementSummary, QuestionnaireSummary, ResumeSummary } from "@/types/interview";

export const metadata: Metadata = { title: "Phiên phỏng vấn mới" };

const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

export default async function NewInterviewPage() {
  let topics: Option[];
  let positions: Option[];
  let resumes: ResumeSummary[];
  let surveys: QuestionnaireSummary[];
  let profile: Profile;
  let entitlement: { current: EntitlementSummary | null };

  try {
    [topics, positions, resumes, surveys, profile, entitlement] = await Promise.all([
      api<Option[]>("/problems/topics", { auth: true }),
      api<Option[]>("/public/positions"),
      api<ResumeSummary[]>("/resumes", { auth: true }),
      api<QuestionnaireSummary[]>("/questionnaires", { auth: true }),
      api<Profile>("/profile", { auth: true }),
      api<{ current: EntitlementSummary | null }>("/interview/entitlement", { auth: true }),
    ]);
  } catch (error) {
    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không kết nối được máy chủ."} />;
  }

  const confirmedResumes = resumes
    .filter((resume) => resume.latestConfirmationId)
    .map((resume) => ({ confirmationId: resume.latestConfirmationId!, label: resume.originalName }));
  const confirmedSurveys = surveys
    .filter((survey) => survey.confirmationId)
    .map((survey) => ({
      confirmationId: survey.confirmationId!,
      label: `Khảo sát ngày ${date.format(new Date(survey.createdAt))}, ${LEVEL_LABELS[survey.answers.level]}`,
    }));

  return (
    <>
      <PageHeader title="Phiên phỏng vấn mới" description="Chọn vị trí, chủ đề, độ khó và thời lượng. Chưa tính giờ cho đến khi bạn bấm bắt đầu." />
      <NewSessionForm entitlement={entitlement.current} topics={topics} positions={positions} resumes={confirmedResumes} surveys={confirmedSurveys} defaultPositionId={profile.desiredPosition?.id ?? ""} />
    </>
  );
}
