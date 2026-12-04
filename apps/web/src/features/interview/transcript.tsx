import Link from "next/link";

import { LANGUAGE_LABEL, RESULT_LABEL } from "@/features/interview/code-constants";
import type { Entry, Language, SessionRun } from "@/types/interview";

const timeFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

const RUN_STATUS: Record<string, string> = {
  QUEUED: "Đang chờ",
  RUNNING: "Đang chạy",
  READY: "Hoàn tất",
  FAILED: "Không chạy được",
};

function languageName(value: string): string {
  return LANGUAGE_LABEL[value as Language] ?? value;
}

/** Saved runs of one coding question (UC17). Hidden tests only show pass/fail and the admin label, never their data. */
function RunHistory({ runs }: { runs: SessionRun[] }) {
  return (
    <div className="mt-3 space-y-3">
      <p className="text-sm font-medium text-muted-foreground">Lịch sử chạy mã ({runs.length})</p>
      {runs.map((run) => (
        <div key={run.id} className="rounded-md border border-border p-3 text-sm">
          <p>
            <span className="font-medium">{run.purpose === "FINAL" ? "Chấm bài nộp" : "Chạy thử"}</span>
            <span className="text-muted-foreground">
              {" "}
              · {languageName(run.language)} · {RUN_STATUS[run.status] ?? run.status} · {timeFormat.format(new Date(run.createdAt))}
            </span>
          </p>
          {run.results.length > 0 && (
            <ul className="mt-2 space-y-1">
              {run.results.map((result) => {
                const label = RESULT_LABEL[result.status as keyof typeof RESULT_LABEL];

                return (
                  <li key={`${result.kind}-${result.sequence}`} className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground">{result.kind === "HIDDEN" ? "Test ẩn" : "Test mẫu"} {result.sequence}</span>
                    {result.kind === "HIDDEN" ? (
                      <span className={`pill ${result.status === "PASS" ? "pill-success" : "pill-danger"}`}>
                        {result.status === "PASS" ? "Đạt" : "Không đạt"}
                      </span>
                    ) : (
                      <span className={`pill ${label?.tone ?? "pill-neutral"}`}>{label?.text ?? result.status}</span>
                    )}
                    {result.kind === "SAMPLE" && result.timeMs !== null && (
                      <span className="num text-muted-foreground">{Math.round(result.timeMs)} ms</span>
                    )}
                    {result.kind === "HIDDEN" && result.label && <span className="text-muted-foreground">({result.label})</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

const LABEL: Record<Entry["type"], string> = {
  QUESTION: "Người phỏng vấn",
  ANSWER: "Bạn",
  HINT: "Gợi ý",
  FEEDBACK: "Nhận xét",
};

const EDGE: Record<Entry["type"], string> = {
  QUESTION: "border-l-foreground",
  ANSWER: "border-l-link",
  HINT: "border-l-warning",
  FEEDBACK: "border-l-border",
};

/** Read-only conversation. Used live in the room and as the saved record (UC17). */
export function Transcript({ entries, runs = [], busyLabel }: { entries: Entry[]; runs?: SessionRun[]; busyLabel?: string }) {
  if (entries.length === 0 && !busyLabel) {
    return <p className="panel px-4 py-6 text-sm text-muted-foreground">Chưa có nội dung hội thoại.</p>;
  }

  return (
    <ol className="panel divide-y divide-border">
      {entries.map((entry) => {
        const content =
          entry.question?.content ?? entry.answer?.content ?? entry.hint?.content ?? entry.feedback?.content ?? null;

        const questionRuns = entry.question?.type === "CODE" ? runs.filter((run) => run.questionId === entry.question?.id) : [];

        return (
          <li key={entry.id} className={`border-l-2 px-4 py-3 ${EDGE[entry.type]}`}>
            <p className="text-sm font-medium text-muted-foreground">
              {LABEL[entry.type]}
              {entry.question?.problem && <span> – {entry.question.problem.title}</span>}
            </p>
            {content && <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{content}</p>}
            {entry.answer?.sourceCode && (
              <div className="mt-2">
                <p className="text-sm text-muted-foreground">Mã nguồn ({entry.answer.language})</p>
                <pre className="mt-1 max-h-72 overflow-auto rounded-md bg-muted p-3 font-mono text-xs leading-5">{entry.answer.sourceCode}</pre>
              </div>
            )}
            {questionRuns.length > 0 && <RunHistory runs={questionRuns} />}
            {entry.question && (
              <p className="mt-2 text-sm">
                <Link href={`/feedback?type=QUESTION&questionId=${entry.question.id}`} className="link">
                  Báo lỗi câu hỏi
                </Link>
              </p>
            )}
          </li>
        );
      })}
      {busyLabel && (
        <li aria-live="polite" className="border-l-2 border-l-foreground px-4 py-3 text-sm text-muted-foreground">
          {busyLabel}
        </li>
      )}
    </ol>
  );
}
