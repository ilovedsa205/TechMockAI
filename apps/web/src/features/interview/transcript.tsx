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

const LABEL: Record<Exclude<Entry["type"], "QUESTION">, string> = {
  ANSWER: "Câu trả lời của bạn",
  HINT: "Gợi ý",
  FEEDBACK: "Nhận xét",
};

/** Each block of a question's exchange has its own look, so a long exchange does not read as one pile of text. */
const BLOCK: Record<Exclude<Entry["type"], "QUESTION">, string> = {
  ANSWER: "border-l-2 border-l-link bg-card pl-3",
  HINT: "rounded-md bg-warning-soft px-3 py-2.5",
  FEEDBACK: "rounded-md bg-muted px-3 py-2.5",
};

/** The automatic feedback is plain text: "Heading:" lines open a list of "- item" lines. Show it that way. */
function FeedbackText({ content }: { content: string }) {
  const blocks: { heading: string | null; items: string[]; text: string[] }[] = [];

  for (const line of content.split("\n")) {
    const text = line.trim();

    if (!text) continue;

    if (text.startsWith("- ")) {
      let block = blocks.at(-1);

      if (!block) {
        block = { heading: null, items: [], text: [] };
        blocks.push(block);
      }

      block.items.push(text.slice(2));
    } else if (text.endsWith(":")) {
      blocks.push({ heading: text.slice(0, -1), items: [], text: [] });
    } else {
      blocks.push({ heading: null, items: [], text: [text] });
    }
  }

  return (
    <div className="mt-1 space-y-2 text-sm leading-6">
      {blocks.map((block, index) => (
        <div key={index}>
          {block.heading && <p className="font-medium">{block.heading}</p>}
          {block.text.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {block.items.length > 0 && (
            <ul className="mt-0.5 list-disc space-y-0.5 pl-5">
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

type Group = { question: Entry; rest: Entry[] };

/** The conversation is a flat list; a question opens a group that holds its hints, the answer and the feedback. */
function groupByQuestion(entries: Entry[]): Group[] {
  const groups: Group[] = [];

  for (const entry of entries) {
    if (entry.type === "QUESTION") {
      groups.push({ question: entry, rest: [] });
    } else {
      groups.at(-1)?.rest.push(entry);
    }
  }

  return groups;
}

/** Read-only conversation, one card per question. Used live in the room and as the saved record (UC17). */
export function Transcript({ entries, runs = [], busyLabel }: { entries: Entry[]; runs?: SessionRun[]; busyLabel?: string }) {
  if (entries.length === 0 && !busyLabel) {
    return <p className="panel px-4 py-6 text-sm text-muted-foreground">Chưa có nội dung hội thoại.</p>;
  }

  return (
    <ol className="space-y-4">
      {groupByQuestion(entries).map(({ question, rest }, index) => {
        const detail = question.question;
        const questionRuns = detail?.type === "CODE" ? runs.filter((run) => run.questionId === detail.id) : [];

        return (
          <li key={question.id} className="panel overflow-hidden">
            <header className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/60 px-4 py-2 text-sm">
              <span className="font-semibold">Câu {index + 1}</span>
              <span className="pill pill-neutral">{detail?.type === "CODE" ? "Lập trình" : "Hỏi đáp"}</span>
              {detail?.problem && <span className="min-w-0 truncate text-muted-foreground">{detail.problem.title}</span>}
            </header>

            <div className="space-y-3 p-4">
              <div>
                <p className="whitespace-pre-wrap text-sm font-medium leading-6">{detail?.content}</p>
                {detail && (
                  <p className="mt-1.5 text-xs">
                    <Link href={`/feedback?type=QUESTION&questionId=${detail.id}`} className="link">
                      Báo lỗi câu hỏi
                    </Link>
                  </p>
                )}
                {questionRuns.length > 0 && <RunHistory runs={questionRuns} />}
              </div>

              {rest.map((entry) => {
                const type = entry.type as Exclude<Entry["type"], "QUESTION">;
                const content = entry.answer?.content ?? entry.hint?.content ?? entry.feedback?.content ?? null;

                return (
                  <div key={entry.id} className={BLOCK[type]}>
                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{LABEL[type]}</p>
                    {content && (type === "FEEDBACK" ? <FeedbackText content={content} /> : <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{content}</p>)}
                    {entry.answer?.sourceCode && (
                      <div className="mt-2">
                        <p className="text-sm text-muted-foreground">Mã nguồn ({entry.answer.language})</p>
                        <pre className="mt-1 max-h-72 overflow-auto rounded-md bg-muted p-3 font-mono text-xs leading-5">{entry.answer.sourceCode}</pre>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </li>
        );
      })}
      {busyLabel && (
        <li aria-live="polite" className="panel px-4 py-3 text-sm text-muted-foreground">
          {busyLabel}
        </li>
      )}
    </ol>
  );
}
