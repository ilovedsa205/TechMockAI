import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { FeedbackForm, type FeedbackContext } from "@/features/feedback/feedback-form";
import { MyFeedbackList } from "@/features/feedback/my-feedback-list";
import { feedbackTypes, type FeedbackType, type MyFeedback, type QuestionContext } from "@/features/feedback/types";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { Page, ProblemDetail } from "@/types/api";

export const metadata: Metadata = { title: "Phản hồi và báo lỗi" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Look up the context named in the URL. Anything the user cannot attach becomes a notice, never a silent drop. */
async function loadContext(problemId: string, questionId: string) {
  const context: FeedbackContext = { problem: null, question: null };
  const notices: string[] = [];

  if (problemId) {
    try {
      if (!UUID.test(problemId)) throw new ApiError(400, []);
      const problem = await api<ProblemDetail>(`/problems/${problemId}`, { auth: true });
      context.problem = { id: problem.id, title: problem.title };
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) redirect("/login");
      notices.push("Bài toán trong liên kết không còn công khai hoặc không tồn tại nên không thể gắn vào phản hồi. Bạn vẫn có thể gửi phản hồi chung.");
    }
  }

  if (questionId) {
    try {
      if (!UUID.test(questionId)) throw new ApiError(400, []);
      context.question = await api<QuestionContext>(`/feedback/questions/${questionId}`, { auth: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) redirect("/login");
      notices.push("Câu hỏi trong liên kết không thuộc phiên phỏng vấn của bạn nên không thể gắn vào phản hồi. Bạn vẫn có thể gửi phản hồi chung.");
    }
  }

  return { context, notices };
}

export default async function FeedbackPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("USER");
  const params = await searchParams;
  const problemId = first(params.problemId);
  const questionId = first(params.questionId);
  const requestedPage = Number(first(params.page));
  const pageNumber = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const { context, notices } = await loadContext(problemId, questionId);
  const requestedType = feedbackTypes.find((type) => type === first(params.type));
  const allowed: FeedbackType[] = [
    ...(context.question ? (["QUESTION"] as const) : []),
    ...(context.problem ? (["PROBLEM"] as const) : []),
    "GENERAL",
  ];
  const initialType = requestedType && allowed.includes(requestedType) ? requestedType : allowed[0];

  let mine: Page<MyFeedback> | undefined;
  let loadError: string | undefined;
  try {
    mine = await api<Page<MyFeedback>>(`/feedback/mine?page=${pageNumber}&pageSize=10`, { auth: true });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    loadError = error instanceof ApiError ? error.messages.join(" ") : "Không thể tải danh sách phản hồi.";
  }

  const pageHref = (target: number) => {
    const next = new URLSearchParams();
    if (problemId) next.set("problemId", problemId);
    if (questionId) next.set("questionId", questionId);
    if (requestedType) next.set("type", requestedType);
    next.set("page", String(target));
    return `/feedback?${next}`;
  };

  return (
    <>
      <PageHeader
        title="Phản hồi và báo lỗi"
        description="Báo lỗi câu hỏi hoặc bài toán, hoặc gửi góp ý chung đến quản trị viên."
      />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div>
          <FeedbackForm
            key={`${initialType}-${problemId}-${questionId}`}
            context={context}
            initialType={initialType}
            notices={notices}
          />
        </div>
        <section aria-labelledby="mine-title" className="min-w-0">
          <h2 id="mine-title" className="mb-3 text-lg font-semibold">
            Phản hồi đã gửi
          </h2>
          {loadError ? (
            <ErrorState message={loadError} />
          ) : (
            mine && <MyFeedbackList result={mine} pageHref={pageHref} />
          )}
        </section>
      </div>
    </>
  );
}
