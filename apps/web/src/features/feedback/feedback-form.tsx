"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { FormErrors } from "@/features/auth/form-errors";

import { submitFeedbackAction, type SubmitFeedbackState } from "./actions";
import {
  CONTENT_MAX,
  statusLabels,
  statusPills,
  typeLabels,
  type FeedbackType,
} from "./types";

const typeHints: Record<FeedbackType, string> = {
  QUESTION: "Câu hỏi phỏng vấn sai, khó hiểu hoặc lệch chủ đề.",
  PROBLEM: "Đề bài, ví dụ hoặc ràng buộc của bài toán chưa đúng.",
  GENERAL: "Góp ý về sản phẩm, đề xuất tính năng hoặc lỗi khác.",
};

export type FeedbackContext = {
  problem: { id: string; title: string } | null;
  question: { id: string; content: string } | null;
};

const initialState: SubmitFeedbackState = { revision: 0 };

export function FeedbackForm({
  context,
  initialType,
  notices,
}: {
  context: FeedbackContext;
  initialType: FeedbackType;
  notices: string[];
}) {
  const [state, action, pending] = useActionState(submitFeedbackAction, initialState);
  const [type, setType] = useState<FeedbackType>(initialType);
  const [content, setContent] = useState("");
  const [dismissed, setDismissed] = useState(0);
  // One key per form submission: a repeated send of the same form returns the stored row instead of a second one.
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());

  const available: FeedbackType[] = [
    ...(context.question ? (["QUESTION"] as const) : []),
    ...(context.problem ? (["PROBLEM"] as const) : []),
    "GENERAL",
  ];
  const receipt = state.receipt && state.revision !== dismissed ? state.receipt : null;

  if (receipt) {
    return (
      <section aria-labelledby="receipt-title" className="panel space-y-4 p-5">
        <div role="status">
          <h2 id="receipt-title" className="text-lg font-semibold">
            {receipt.duplicate ? "Phản hồi này đã được gửi trước đó" : "Đã nhận phản hồi của bạn"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {receipt.duplicate
              ? "Nội dung giống hệt vừa được gửi ít phút trước nên hệ thống không tạo thêm bản ghi."
              : "Quản trị viên sẽ xem và cập nhật trạng thái. Bạn theo dõi kết quả trong danh sách bên cạnh."}
          </p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Mã phản hồi</dt>
          <dd className="num font-medium">{receipt.referenceCode}</dd>
          <dt className="text-muted-foreground">Loại</dt>
          <dd>{typeLabels[receipt.type]}</dd>
          <dt className="text-muted-foreground">Trạng thái</dt>
          <dd>
            <span className={`pill ${statusPills[receipt.status]}`}>{statusLabels[receipt.status]}</span>
          </dd>
        </dl>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setContent("");
            setDismissed(state.revision);
            setRequestKey(crypto.randomUUID());
          }}
        >
          Gửi phản hồi khác
        </button>
      </section>
    );
  }

  const contentError = state.fieldErrors?.content;
  const typeError = state.fieldErrors?.type;

  return (
    <form action={action} className="panel space-y-5 p-5" noValidate>
      <input type="hidden" name="requestKey" value={requestKey} />
      <FormErrors errors={[...notices, ...(state.errors ?? [])]} />

      {available.length === 1 ? (
        <>
          <input type="hidden" name="type" value={type} />
          <p className="field-hint">
            Muốn báo lỗi một bài toán? Mở bài toán trong{" "}
            <Link href="/problems" className="link">
              ngân hàng bài toán
            </Link>{" "}
            và chọn Báo lỗi bài toán.
          </p>
        </>
      ) : (
        <fieldset disabled={pending} className="space-y-1">
          <legend className="field-label">Loại phản hồi</legend>
          {available.map((option) => (
            <label key={option} className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-muted">
              <input
                type="radio"
                name="type"
                value={option}
                checked={type === option}
                onChange={() => setType(option)}
                className="mt-1 size-4 accent-primary"
              />
              <span>
                <span className="block text-sm font-medium">{typeLabels[option]}</span>
                <span className="block text-sm text-muted-foreground">{typeHints[option]}</span>
              </span>
            </label>
          ))}
          {typeError && <p className="text-sm text-destructive">{typeError}</p>}
        </fieldset>
      )}

      {type === "PROBLEM" && context.problem && (
        <div className="border-l-2 border-border pl-3 text-sm">
          <p className="text-muted-foreground">Bài toán đang báo lỗi</p>
          <Link href={`/problems/${context.problem.id}`} className="link font-medium">
            {context.problem.title}
          </Link>
          <input type="hidden" name="problemId" value={context.problem.id} />
        </div>
      )}
      {type === "QUESTION" && context.question && (
        <div className="border-l-2 border-border pl-3 text-sm">
          <p className="text-muted-foreground">Câu hỏi đang báo lỗi</p>
          <p className="whitespace-pre-wrap break-words">{context.question.content}</p>
          <input type="hidden" name="questionId" value={context.question.id} />
        </div>
      )}

      <div>
        <label htmlFor="feedback-content" className="field-label">
          Nội dung
        </label>
        <textarea
          id="feedback-content"
          name="content"
          rows={7}
          required
          maxLength={CONTENT_MAX}
          disabled={pending}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          aria-invalid={contentError ? true : undefined}
          aria-describedby={contentError ? "feedback-content-error" : "feedback-content-hint"}
          placeholder="Mô tả điều bạn gặp: ở đâu, kết quả mong đợi và kết quả thực tế."
          className="field"
        />
        {contentError ? (
          <p id="feedback-content-error" className="mt-1.5 text-sm text-destructive">
            {contentError}
          </p>
        ) : (
          <p id="feedback-content-hint" className="field-hint">
            Chỉ nhập văn bản thường. <span className="num">{content.length}</span>/<span className="num">{CONTENT_MAX}</span> ký tự.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Đang gửi..." : "Gửi phản hồi"}
        </button>
        {context.problem && (
          <Link href={`/problems/${context.problem.id}`} className="btn btn-quiet">
            Hủy, quay lại bài toán
          </Link>
        )}
      </div>
    </form>
  );
}
