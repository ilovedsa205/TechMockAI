"use client";

import Link from "next/link";
import { useState } from "react";

import { InterviewRoom } from "@/features/interview/interview-room";
import { loadStateAction, startSessionAction } from "@/features/interview/actions";
import type { InterviewState } from "@/types/interview";
import { difficultyLabels } from "@/features/coding/difficulty-badge";

/** READY shows the start screen; once started (or when resuming ACTIVE/COMPLETED) the room takes over. */
export function SessionView({ initial }: { initial: InterviewState }) {
  const [state, setState] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (state.session.status !== "READY") {
    return <InterviewRoom initial={state} />;
  }

  async function start() {
    setPending(true);
    setError(null);

    const result = await startSessionAction(state.session.id);

    if (result.ok) {
      setState(result.value);
    } else if (result.status === 409) {
      // The session was already started (another tab or a repeated click): show its real state instead of an error.
      const current = await loadStateAction(state.session.id);

      if (current.ok) {
        setState(current.value);
      } else {
        setError(current.error);
      }
    } else {
      setError(result.error);
    }

    setPending(false);
  }

  const { session } = state;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="panel p-6">
        <h2 className="text-lg font-semibold">Sẵn sàng bắt đầu</h2>
        <dl className="mt-4 grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Chủ đề</dt>
          <dd>{session.topic}</dd>
          <dt className="text-muted-foreground">Vị trí</dt>
          <dd>{session.position}</dd>
          <dt className="text-muted-foreground">Độ khó</dt>
          <dd>{difficultyLabels[session.difficulty]}</dd>
          <dt className="text-muted-foreground">Thời lượng</dt>
          <dd className="num">{session.durationMinutes} phút</dd>
          <dt className="text-muted-foreground">Gợi ý</dt>
          <dd className="num">{session.hintLimit === null ? "Không giới hạn" : `Tối đa ${session.hintLimit} lần`}</dd>
        </dl>
      </div>

      <div className="panel p-6 text-sm leading-6">
        <p className="font-medium">Trước khi bắt đầu</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Phiên gồm {session.totalQuestions} câu: hai câu thảo luận và một bài lập trình chạy thử trong môi trường cách ly.</li>
          <li>Đồng hồ chạy ngay khi bạn bấm bắt đầu và tiêu tốn một lượt phỏng vấn trong gói của bạn.</li>
          <li>Hết giờ, phiên tự đóng và được chấm với những gì bạn đã trả lời.</li>
        </ul>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-danger-soft px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={start} disabled={pending}>
          {pending ? "Đang bắt đầu..." : "Bắt đầu phỏng vấn"}
        </button>
        <Link href="/interview/new" className="btn btn-secondary">Tạo phiên mới</Link>
      </div>
      <p className="field-hint">Cấu hình này đã được xác nhận và không sửa được. Muốn đổi, hãy tạo phiên mới; phiên này vẫn nằm trong lịch sử và không tốn lượt.</p>
    </div>
  );
}
