"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { optimizationAction, retryReportAction } from "@/features/interview/actions";
import type { Optimization } from "@/types/interview";

/** Re-reads the server page every few seconds while the evaluation is still being produced. */
export function AutoRefresh({ everyMs = 4000 }: { everyMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), everyMs);

    return () => clearInterval(timer);
  }, [router, everyMs]);

  return null;
}

export function RetryReportButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retry() {
    setPending(true);
    setError(null);

    const result = await retryReportAction(sessionId);

    if (result.ok) {
      router.refresh();
    } else {
      setError(result.error);
    }

    setPending(false);
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <button type="button" className="btn btn-secondary" onClick={retry} disabled={pending}>
        {pending ? "Đang gửi yêu cầu..." : "Thử tạo lại báo cáo"}
      </button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

/** UC15 - ask for an improved version of one submitted solution and compare it with the original. */
export function OptimizationPanel({
  sessionId,
  answerId,
  originalCode,
  language,
  initial,
}: {
  sessionId: string;
  answerId: string;
  originalCode: string;
  language: string | null;
  initial: Optimization | null;
}) {
  const [suggestion, setSuggestion] = useState<Optimization | null>(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function request() {
    setPending(true);
    setError(null);

    const result = await optimizationAction(sessionId, { answerId, requestKey: crypto.randomUUID() });

    if (result.ok) {
      setSuggestion(result.value);
    } else {
      setError(result.error);
    }

    setPending(false);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {suggestion?.status !== "READY" && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={request} disabled={pending}>
            {pending
              ? "Đang tạo đề xuất..."
              : suggestion?.status === "PROCESSING"
                ? "Kiểm tra lại"
                : suggestion?.status === "FAILED"
                  ? "Thử lại"
                  : "Đề xuất tối ưu mã"}
          </button>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {suggestion?.status === "PROCESSING" && (
          <p role="status" className="text-sm text-muted-foreground">Đang xử lý. Đề xuất của bài này đang được tạo, bấm “Kiểm tra lại” sau ít phút.</p>
        )}
        {suggestion?.status === "FAILED" && (
          <p role="alert" className="text-sm text-destructive">Không tạo được đề xuất ({suggestion.errorCode}). Hãy thử lại.</p>
        )}
      </div>

      {suggestion?.status === "READY" && (
        <div className="space-y-3">
          <p className="whitespace-pre-wrap text-sm leading-6">{suggestion.explanation}</p>
          <div className="grid gap-3 lg:grid-cols-2">
            <div>
              <p className="mb-1 text-sm text-muted-foreground">Bài nộp của bạn ({language})</p>
              <pre className="max-h-96 overflow-auto rounded-md bg-muted p-3 font-mono text-xs leading-5">{originalCode}</pre>
            </div>
            <div>
              <p className="mb-1 text-sm text-muted-foreground">Phiên bản đề xuất</p>
              <pre className="max-h-96 overflow-auto rounded-md border border-border p-3 font-mono text-xs leading-5">{suggestion.suggestedSourceCode}</pre>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Đề xuất do AI tạo, chưa được chạy kiểm tra. Hãy tự chạy thử trước khi dùng.</p>
        </div>
      )}
    </div>
  );
}
