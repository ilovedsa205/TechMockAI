"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  advanceAction,
  answerAction,
  hintAction,
  loadStateAction,
  runAction,
  submitSessionAction,
  type RoomResult,
} from "@/features/interview/actions";
import { CODE_TOO_LONG, LANGUAGE_LABEL, MAX_CODE_LENGTH, RESULT_LABEL, STARTER, toLanguage } from "@/features/interview/code-constants";
import { CodeEditor } from "@/features/interview/code-editor";
import { Transcript } from "@/features/interview/transcript";
import { useLocalDraft } from "@/features/interview/use-local-draft";
import type { InterviewState, Language, RunView } from "@/types/interview";

type Busy = "answer" | "hint" | "run" | "submit" | null;

/** Fixed session plan (câu 1 hỏi đáp, câu 2 lập trình, câu 3 hỏi đáp), mirrored from the server. */
const PLAN_LABELS = ["Hỏi đáp", "Lập trình", "Hỏi đáp"];

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(total / 60)).padStart(2, "0");
  const seconds = String(total % 60).padStart(2, "0");

  return `${minutes}:${seconds}`;
}

export function InterviewRoom({ initial }: { initial: InterviewState }) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(initial.aiError ?? null);
  const [aiStalled, setAiStalled] = useState(Boolean(initial.aiError));
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [runs, setRuns] = useState<Record<string, RunView>>({});
  // Server clock estimate: the server time at the last response plus the browser time elapsed since.
  const [base, setBase] = useState<{ server: number; client: number | null }>({ server: new Date(initial.serverNow).getTime(), client: null });
  const [nowMs, setNowMs] = useState<number | null>(null);
  const keys = useRef<Record<string, string>>({});
  const [languageSwitch, setLanguageSwitch] = useState<Language | null>(null);
  const advancing = useRef(false);
  const timeoutHandled = useRef(false);

  const pending = useMemo(
    () => state.entries.find((entry) => entry.id === state.pendingQuestionId)?.question ?? null,
    [state.entries, state.pendingQuestionId],
  );
  const questionId = pending?.id ?? null;
  const [text, setText, clearText, draftNotice] = useLocalDraft(questionId && `tm-text-${questionId}`, "");
  const [storedLanguage, setLanguage] = useLocalDraft(questionId && `tm-lang-${questionId}`, "javascript");
  const language: Language = toLanguage(storedLanguage);
  const [code, setCode, clearCode] = useLocalDraft(questionId && `tm-code-${questionId}`, STARTER.javascript);

  const active = state.session.status === "ACTIVE";
  const elapsed = nowMs !== null && base.client !== null ? Math.max(0, nowMs - base.client) : 0;
  const remainingMs = state.session.expiresAt ? new Date(state.session.expiresAt).getTime() - (base.server + elapsed) : 0;
  // The AI step (feedback, next question) is derived, not stored: it is pending while the server says so.
  const aiWorking = active && state.needsAdvance && !aiStalled;
  const run = questionId ? (runs[questionId] ?? state.lastRun) : null;

  const apply = useCallback(<T,>(result: RoomResult<T>, onOk: (value: T) => void) => {
    if (result.ok) {
      setError(null);
      onOk(result.value);
    } else {
      setError(result.error);
    }
  }, []);

  const receive = useCallback((next: InterviewState) => {
    setBase({ server: new Date(next.serverNow).getTime(), client: Date.now() });
    setState(next);
  }, []);

  // One stable idempotency key per user intent; it is dropped once the intent succeeds.
  function keyFor(intent: string): string {
    keys.current[intent] ??= crypto.randomUUID();

    return keys.current[intent];
  }

  useEffect(() => {
    const timer = setInterval(() => {
      const current = Date.now();

      setNowMs(current);
      setBase((previous) => (previous.client === null ? { ...previous, client: current } : previous));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Runs the missing AI step once; on failure the user retries explicitly instead of looping.
  useEffect(() => {
    if (!aiWorking || advancing.current) return;

    advancing.current = true;

    void (async () => {
      const result = await advanceAction(state.session.id);

      advancing.current = false;
      setAiStalled(!result.ok);
      apply(result, receive);
    })();
  }, [aiWorking, apply, receive, state.session.id]);

  // Deadline reached: ask the server, which closes the session (TIMEOUT) and starts the evaluation.
  useEffect(() => {
    if (active && state.session.expiresAt && remainingMs <= 0 && !timeoutHandled.current) {
      timeoutHandled.current = true;
      void loadStateAction(state.session.id).then((result) => apply(result, receive));
    }
  }, [active, remainingMs, state.session.expiresAt, apply, receive, state.session.id]);

  // Another tab may have used a hint or ended the session: coming back to this tab shows the server's state, not a stale copy.
  useEffect(() => {
    if (!active || busy !== null) return;

    const refresh = () => {
      if (document.visibilityState === "visible") {
        void loadStateAction(state.session.id).then((result) => apply(result, receive));
      }
    };

    document.addEventListener("visibilitychange", refresh);

    return () => document.removeEventListener("visibilitychange", refresh);
  }, [active, busy, apply, receive, state.session.id]);

  // Last seconds: send the code being written with a submit, so it is stored while time remains (UC13) instead of being lost at the deadline.
  const autoSubmitted = useRef(false);

  useEffect(() => {
    if (!active || autoSubmitted.current || !state.session.expiresAt || remainingMs <= 0 || remainingMs > 10_000) return;
    if (pending?.type !== "CODE" || code.trim() === "" || code === STARTER[language]) return;

    autoSubmitted.current = true;
    void submitSessionAction(state.session.id, { sourceCode: code, language }).then((result) => {
      apply(result, receive);
      if (result.ok) router.push(`/interview/${state.session.id}/report`);
    });
  }, [active, remainingMs, state.session.expiresAt, pending, code, language, apply, receive, router, state.session.id]);

  async function sendAnswer() {
    if (!pending) return;

    const isCode = pending.type === "CODE";

    if (isCode ? !code.trim() : !text.trim()) {
      setError(isCode ? "Hãy viết mã trước khi nộp." : "Hãy nhập câu trả lời trước khi gửi.");

      return;
    }

    if (isCode && code.length > MAX_CODE_LENGTH) {
      setError(CODE_TOO_LONG);

      return;
    }

    setBusy("answer");
    const result = await answerAction(state.session.id, {
      questionId: pending.id,
      requestKey: keyFor(`answer:${pending.id}`),
      content: text.trim() || undefined,
      ...(isCode ? { sourceCode: code, language } : {}),
    });

    apply(result, (next) => {
      delete keys.current[`answer:${pending.id}`];
      clearText();
      clearCode();
      setAiStalled(false);
      receive(next);
    });
    setBusy(null);
  }

  async function sendHint() {
    if (!pending) return;

    const intent = `hint:${pending.id}:${state.session.hintsUsed}`;

    setBusy("hint");
    const result = await hintAction(state.session.id, {
      questionId: pending.id,
      requestKey: keyFor(intent),
      draft: (pending.type === "CODE" ? code : text) || undefined,
    });

    apply(result, (next) => {
      delete keys.current[intent];
      receive(next);
    });
    setBusy(null);
  }

  async function runSamples() {
    if (!pending || !code.trim()) {
      setError("Hãy viết mã trước khi chạy thử.");

      return;
    }

    if (code.length > MAX_CODE_LENGTH) {
      setError(CODE_TOO_LONG);

      return;
    }

    // One stable key per (question, language, code): a retry after a lost response never creates a second run.
    let hash = 0;

    for (let index = 0; index < code.length; index += 1) {
      hash = (Math.imul(hash, 31) + code.charCodeAt(index)) | 0;
    }

    const intent = `run:${pending.id}:${language}:${code.length}:${hash}`;

    setBusy("run");
    const result = await runAction(state.session.id, {
      questionId: pending.id,
      requestKey: keyFor(intent),
      language,
      sourceCode: code,
    });

    apply(result, (view) => {
      delete keys.current[intent];
      setRuns((previous) => ({ ...previous, [pending.id]: view }));
    });
    setBusy(null);
  }

  async function finish() {
    if (pending?.type === "CODE" && code.length > MAX_CODE_LENGTH) {
      setError(CODE_TOO_LONG);
      setConfirmSubmit(false);

      return;
    }

    setBusy("submit");
    // The editor draft of a coding question travels with the submit request; the server stores it while time remains.
    const draft = pending?.type === "CODE" && code.trim() !== "" && code !== STARTER[language] ? { sourceCode: code, language } : undefined;
    const result = await submitSessionAction(state.session.id, draft);

    apply(result, (next) => {
      receive(next);
      router.push(`/interview/${state.session.id}/report`);
    });
    setConfirmSubmit(false);
    setBusy(null);
  }

  if (state.session.status === "COMPLETED") {
    const reportStatus = state.session.reportStatus;
    const reportText =
      reportStatus === "READY"
        ? "Báo cáo đánh giá đã sẵn sàng."
        : reportStatus === "FAILED"
          ? "Chưa tạo được báo cáo đánh giá; bạn có thể thử tạo lại ở trang báo cáo."
          : "Đang đánh giá; báo cáo được tạo ngay sau khi phiên kết thúc và có thể mất vài chục giây.";

    return (
      <div className="space-y-6">
        <div className="panel p-6">
          <h2 className="text-lg font-semibold">
            {state.session.completionReason === "TIMEOUT" ? "Phiên đã hết giờ" : "Bạn đã nộp bài"}
          </h2>
          <p role="status" className="mt-1 text-sm text-muted-foreground">{reportText}</p>
          <Link href={`/interview/${state.session.id}/report`} className="btn btn-primary mt-4">
            Xem báo cáo đánh giá
          </Link>
        </div>
        <Transcript entries={state.entries} runs={state.runs ?? []} />
      </div>
    );
  }

  const hintsLeft = state.session.hintLimit === null ? null : Math.max(0, state.session.hintLimit - state.session.hintsUsed);
  const allAnswered = !pending && !state.needsAdvance && state.session.questionCount >= state.session.totalQuestions;
  const answeredCount = state.entries.filter((entry) => entry.type === "ANSWER").length;
  const currentNumber = allAnswered ? 0 : answeredCount + 1;
  const clockTone = remainingMs < 60_000 ? "text-destructive" : remainingMs < 300_000 ? "text-warning" : "text-foreground";
  const hintLabel = busy === "hint" ? "Đang lấy gợi ý..." : hintsLeft === null ? "Xin gợi ý" : `Xin gợi ý (còn ${hintsLeft})`;

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{state.session.topic}</p>
          <p className="truncate text-sm text-muted-foreground">
            {state.session.position}, câu {Math.min(state.session.questionCount, state.session.totalQuestions)}/{state.session.totalQuestions}
          </p>
          <ol aria-label="Kế hoạch phiên" className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {PLAN_LABELS.slice(0, state.session.totalQuestions).map((label, index) => {
              const position = index + 1;
              const tone = position < answeredCount + 1 ? "pill-success" : position === currentNumber ? "pill-warning" : "pill-neutral";

              return (
                <li key={label + position} className={`pill ${tone}`} aria-current={position === currentNumber ? "step" : undefined}>
                  {position}. {label}
                </li>
              );
            })}
          </ol>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Còn lại</p>
            <p className={`num font-mono text-xl font-semibold ${clockTone}`}>{formatRemaining(remainingMs)}</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setConfirmSubmit(true)} disabled={confirmSubmit}>
            Nộp bài
          </button>
        </div>
      </div>

      {confirmSubmit && (
        <div role="alertdialog" aria-labelledby="submit-title" className="panel space-y-3 border-foreground/30 p-4">
          <h2 id="submit-title" className="font-medium">Nộp bài và kết thúc phiên?</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Đã trả lời {answeredCount}/{state.session.totalQuestions} câu; các câu chưa trả lời sẽ được chấm theo những gì bạn đã gửi.</li>
            {pending?.type === "CODE" && code.trim() !== "" && code !== STARTER[language] && (
              <li>Mã đang soạn của câu lập trình ({LANGUAGE_LABEL[language]}) sẽ được nộp kèm làm câu trả lời của câu này.</li>
            )}
            <li>Sau khi nộp, phiên đóng lại và bạn không thể làm tiếp.</li>
          </ul>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmSubmit(false)} disabled={busy === "submit"}>
              Hủy
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={finish} disabled={busy !== null}>
              {busy === "submit" ? "Đang nộp..." : "Nộp bài"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 bg-danger-soft px-4 py-3 text-sm text-destructive">
          <span>{error}</span>
          {aiStalled && state.needsAdvance && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setAiStalled(false); setError(null); }}>
              Thử lại
            </button>
          )}
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section aria-label="Hội thoại" className="lg:sticky lg:top-20">
          <Transcript entries={state.entries} busyLabel={aiWorking ? (state.entries.at(-1)?.type === "ANSWER" ? "Đang chấm câu trả lời của bạn..." : "Người phỏng vấn đang soạn câu tiếp theo...") : undefined} />
        </section>

        <section aria-label="Trả lời" className="panel p-4">
          {!pending && !aiWorking && !allAnswered && (
            <p className="text-sm text-muted-foreground">Chưa có câu hỏi mới. Dùng nút Thử lại phía trên để yêu cầu lại.</p>
          )}
          {!pending && aiWorking && (
            <div aria-busy="true" className="space-y-2">
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-4 w-1/2" />
            </div>
          )}
          {allAnswered && (
            <p className="text-sm">Bạn đã trả lời đủ {state.session.totalQuestions} câu. Hãy nộp bài để nhận báo cáo đánh giá.</p>
          )}

          {pending?.type === "TEXT" && (
            <div className="space-y-3">
              <label htmlFor="answer" className="field-label">Câu trả lời của bạn</label>
              <textarea
                id="answer"
                className="field min-h-48"
                value={text}
                disabled={busy !== null}
                maxLength={10000}
                onChange={(event) => setText(event.target.value)}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" className="btn btn-secondary" onClick={sendHint} disabled={busy !== null || hintsLeft === 0}>
                  {hintLabel}
                </button>
                <button type="button" className="btn btn-primary" onClick={sendAnswer} disabled={busy !== null}>
                  {busy === "answer" ? "Đang gửi..." : "Gửi câu trả lời"}
                </button>
              </div>
            </div>
          )}

          {pending?.type === "CODE" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <label htmlFor="language" className="field-label">Ngôn ngữ</label>
                  <select
                    id="language"
                    className="field w-60"
                    value={language}
                    disabled={busy !== null}
                    onChange={(event) => {
                      const next = toLanguage(event.target.value);

                      if (next === language) return;

                      // Replacing the skeleton of an untouched editor needs no confirmation; replacing written code does.
                      if (code === STARTER[language]) {
                        setLanguage(next);
                        setCode(STARTER[next]);
                      } else {
                        setLanguageSwitch(next);
                      }
                    }}
                  >
                    {state.languages.map((key) => (
                      <option key={key} value={key}>{LANGUAGE_LABEL[key]}</option>
                    ))}
                  </select>
                </div>
                <button type="button" className="btn btn-secondary" onClick={sendHint} disabled={busy !== null || hintsLeft === 0}>
                  {hintLabel}
                </button>
              </div>

              {languageSwitch && (
                <div role="alertdialog" aria-label="Xác nhận đổi ngôn ngữ" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning-soft px-4 py-3 text-sm">
                  <span>Đổi sang {LANGUAGE_LABEL[languageSwitch]} sẽ thay mã hiện tại bằng khung mã mới. Bản nháp cũ sẽ mất.</span>
                  <span className="flex gap-2">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLanguageSwitch(null)}>Giữ mã hiện tại</button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setLanguage(languageSwitch);
                        setCode(STARTER[languageSwitch]);
                        setLanguageSwitch(null);
                      }}
                    >
                      Đồng ý
                    </button>
                  </span>
                </div>
              )}

              <div>
                <label id="code-label" htmlFor="code" className="field-label">
                  Mã nguồn <span className="pill pill-neutral ml-2 align-middle">Bản nháp chưa nộp</span>
                </label>
                <CodeEditor
                  id="code"
                  value={code}
                  onChange={setCode}
                  language={language}
                  disabled={busy === "answer"}
                  labelledBy="code-label"
                  describedBy="code-hint"
                />
                <p id="code-hint" className="field-hint">
                  Chương trình đọc từ stdin và in ra stdout. Phím Tab thụt dòng; để rời khỏi ô soạn mã bằng bàn phím, nhấn Esc rồi nhấn Tab.
                  {" "}Bản nháp được lưu trong trình duyệt, chưa gửi lên máy chủ.
                </p>
                {draftNotice && <p role="status" className="field-hint text-warning">{draftNotice}</p>}
              </div>

              <div>
                <label htmlFor="note" className="field-label">Giải thích cách làm (không bắt buộc)</label>
                <textarea id="note" className="field min-h-16" value={text} disabled={busy !== null} maxLength={10000} onChange={(event) => setText(event.target.value)} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" className="btn btn-secondary" onClick={runSamples} disabled={busy !== null}>
                  {busy === "run" ? "Đang chạy..." : "Chạy thử với Test Case mẫu"}
                </button>
                <button type="button" className="btn btn-primary" onClick={sendAnswer} disabled={busy !== null}>
                  {busy === "answer" ? "Đang nộp..." : "Nộp câu trả lời"}
                </button>
              </div>
              <p className="field-hint">Chạy thử không tính là nộp bài. Sau khi nộp câu trả lời, bạn không sửa được nữa.</p>

              <RunPanel run={run} sampleCount={state.sampleTests.length} running={busy === "run"} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function RunPanel({ run, sampleCount, running }: { run: RunView | null; sampleCount: number; running: boolean }) {
  if (running) {
    return <div aria-busy="true" className="skeleton h-24 w-full" />;
  }

  if (!run) {
    return <p className="text-sm text-muted-foreground">Có {sampleCount} Test Case mẫu. Chạy thử để xem kết quả.</p>;
  }

  if (run.status === "FAILED") {
    return <p role="alert" className="text-sm text-destructive">{run.errorMessage ?? "Không chạy được mã."}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="data-table">
        <caption>Kết quả chạy thử</caption>
        <thead>
          <tr>
            <th scope="col">Test</th>
            <th scope="col">Kết quả</th>
            <th scope="col">Đầu vào</th>
            <th scope="col">Mong đợi</th>
            <th scope="col">Thực tế</th>
          </tr>
        </thead>
        <tbody>
          {run.results.map((result) => (
            <tr key={result.sequence}>
              <td className="num">{result.sequence}</td>
              <td>
                <span className={`pill ${RESULT_LABEL[result.status].tone}`}>{RESULT_LABEL[result.status].text}</span>
                {result.timeMs !== null && <span className="num ml-2 text-muted-foreground">{Math.round(result.timeMs)} ms</span>}
              </td>
              <td><pre className="whitespace-pre-wrap font-mono text-xs">{result.input}</pre></td>
              <td><pre className="whitespace-pre-wrap font-mono text-xs">{result.expectedOutput}</pre></td>
              <td><pre className="whitespace-pre-wrap font-mono text-xs">{result.actualOutput}</pre></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
