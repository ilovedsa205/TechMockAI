"use client";

import { Fragment, useState } from "react";

import { practiceAction, solutionsAction } from "@/features/coding/actions";
import { CODE_TOO_LONG, LANGUAGE_KEYS, LANGUAGE_LABEL, MAX_CODE_LENGTH, RESULT_LABEL, STARTER, toLanguage } from "@/features/interview/code-constants";
import { CodeEditor } from "@/features/interview/code-editor";
import { useLocalDraft } from "@/features/interview/use-local-draft";
import type { PracticeRun, ProblemSolutions } from "@/types/api";
import type { Language } from "@/types/interview";

type Scope = "SAMPLE" | "ALL";

/** Write and run code against a problem from the bank. Runs are for practice only: nothing is saved or counted. */
export function PracticePanel({ problemId, sampleCount, testCount }: { problemId: string; sampleCount: number; testCount: number }) {
  const [language, setLanguage] = useState<Language>("javascript");
  const [code, setCode, resetCode, storageNotice] = useLocalDraft(`tm-practice-${problemId}-${language}`, STARTER[language]);
  const [busy, setBusy] = useState<Scope | null>(null);
  const [run, setRun] = useState<PracticeRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hintsShown, setHintsShown] = useState(0);

  async function execute(scope: Scope) {
    setBusy(scope);
    setError(null);

    const outcome = await practiceAction(problemId, { language, sourceCode: code, scope });

    setBusy(null);

    if (!outcome.ok) {
      setError(outcome.error);
    } else if (outcome.run.status === "FAILED") {
      setError(outcome.run.errorMessage ?? "Không chạy được mã.");
    } else {
      setRun(outcome.run);
      setHintsShown(0);
    }
  }

  const untouched = code === STARTER[language] || code.trim() === "";
  const tooLong = code.length > MAX_CODE_LENGTH;

  return (
    <section aria-labelledby="practice-title" className="panel space-y-4 p-5">
      <div>
        <h2 id="practice-title" className="text-lg font-semibold">Làm bài</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Viết chương trình đọc dữ liệu từ stdin và in kết quả ra stdout. Kết quả chỉ để luyện tập, không được lưu vào lịch sử hay thống kê.
        </p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <label htmlFor="practice-language" className="field-label">Ngôn ngữ</label>
          <select
            id="practice-language"
            className="field w-60"
            value={language}
            disabled={busy !== null}
            onChange={(event) => {
              setLanguage(toLanguage(event.target.value));
              setRun(null);
              setError(null);
            }}
          >
            {LANGUAGE_KEYS.map((key) => (
              <option key={key} value={key}>{LANGUAGE_LABEL[key]}</option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn-secondary" onClick={resetCode} disabled={busy !== null || untouched}>
          Khôi phục khung mã
        </button>
      </div>

      <div>
        <span id="practice-code-label" className="field-label">Mã nguồn</span>
        <CodeEditor id="practice-code" value={code} onChange={setCode} language={language} disabled={busy !== null} labelledBy="practice-code-label" describedBy="practice-code-hint" />
        <p id="practice-code-hint" className="field-hint">
          Phím Tab thụt dòng; nhấn Esc rồi Tab để rời trình soạn thảo. Bản nháp được giữ trong trình duyệt này. Với Java, đặt tên lớp công khai là Main.
        </p>
        {storageNotice && <p role="status" className="field-hint text-warning">{storageNotice}</p>}
        {tooLong && <p role="alert" className="text-sm text-destructive">{CODE_TOO_LONG}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secondary" onClick={() => execute("SAMPLE")} disabled={busy !== null || code.trim() === "" || tooLong}>
          {busy === "SAMPLE" ? "Đang chạy..." : `Chạy với ví dụ (${sampleCount})`}
        </button>
        <button type="button" className="btn btn-primary" onClick={() => execute("ALL")} disabled={busy !== null || code.trim() === "" || tooLong}>
          {busy === "ALL" ? "Đang chấm..." : `Chạy tất cả Test Case (${testCount})`}
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {busy ? (
        <div aria-busy="true" className="skeleton h-24 w-full" />
      ) : (
        run && (
          <>
            <PracticeResults run={run} />
            {run.hints.length > 0 && <Hints hints={run.hints} pitfalls={run.pitfalls} shown={hintsShown} onMore={() => setHintsShown((count) => count + 1)} />}
          </>
        )
      )}

      <SolutionViewer problemId={problemId} />
    </section>
  );
}

function Hints({ hints, pitfalls, shown, onMore }: { hints: string[]; pitfalls: string[]; shown: number; onMore: () => void }) {
  return (
    <div className="space-y-2 rounded-md border border-border bg-muted p-4">
      <h3 className="text-sm font-medium">Gợi ý</h3>
      <p className="text-sm text-muted-foreground">Chưa đạt hết các Test Case. Xem từng gợi ý một, gợi ý sau cụ thể hơn gợi ý trước.</p>
      {shown > 0 && (
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6">
          {hints.slice(0, shown).map((hint) => (
            <li key={hint}>{hint}</li>
          ))}
        </ol>
      )}
      {shown < hints.length && (
        <button type="button" className="btn btn-secondary" onClick={onMore}>
          {shown === 0 ? "Xem gợi ý 1" : `Xem gợi ý ${shown + 1} (còn ${hints.length - shown})`}
        </button>
      )}
      {shown > 0 && pitfalls.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">Lỗi và trường hợp biên thường gặp ở bài này</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 leading-6">
            {pitfalls.map((pitfall) => (
              <li key={pitfall}>{pitfall}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function PracticeResults({ run }: { run: PracticeRun }) {
  const allPassed = run.total > 0 && run.passed === run.total;

  return (
    <div className="space-y-3">
      <p role="status" className={`text-sm font-medium ${allPassed ? "text-success" : ""}`}>
        {run.scope === "ALL" ? "Kết quả toàn bộ Test Case" : "Kết quả chạy với ví dụ"}: đạt {run.passed}/{run.total}.
        {allPassed && run.scope === "ALL" ? " Bài làm đúng với mọi Test Case." : ""}
      </p>

      <div className="overflow-x-auto rounded-md border border-border">
        <table className="data-table">
          <caption>Kết quả từng Test Case</caption>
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
              <Fragment key={result.sequence}>
                <tr>
                  <td className="num">{result.visibility === "SAMPLE" ? `Ví dụ ${result.sequence}` : `Ẩn ${result.sequence}`}</td>
                  <td>
                    <span className={`pill ${RESULT_LABEL[result.status].tone}`}>{RESULT_LABEL[result.status].text}</span>
                    <span className="num ml-2 text-muted-foreground">{result.timeMs} ms</span>
                  </td>
                  {result.visibility === "SAMPLE" ? (
                    <>
                      <td><pre className="whitespace-pre-wrap font-mono text-xs">{result.input}</pre></td>
                      <td><pre className="whitespace-pre-wrap font-mono text-xs">{result.expectedOutput}</pre></td>
                      <td><pre className="whitespace-pre-wrap font-mono text-xs">{result.actualOutput}</pre></td>
                    </>
                  ) : (
                    <td colSpan={3} className="text-muted-foreground">
                      {result.label ?? "Test ẩn"}. Dữ liệu Test Case ẩn không hiển thị.
                    </td>
                  )}
                </tr>
                {result.diagnosis && (
                  <tr>
                    <td colSpan={5} className="text-sm">
                      <span className="font-medium">{result.visibility === "SAMPLE" ? `Ví dụ ${result.sequence}: ` : `Test ẩn ${result.sequence}: `}</span>
                      {result.diagnosis}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Sample solutions stay behind a button so the learner tries first. */
function SolutionViewer({ problemId }: { problemId: string }) {
  const [state, setState] = useState<{ open: boolean; data: ProblemSolutions | null; error: string | null; loading: boolean }>({ open: false, data: null, error: null, loading: false });
  const [shown, setShown] = useState<Language>("python");

  async function open() {
    setState({ open: true, data: null, error: null, loading: true });

    const outcome = await solutionsAction(problemId);

    if (outcome.ok) {
      setShown(outcome.value.solutions.find((item) => item.language === "python")?.language ?? outcome.value.solutions[0]?.language ?? "python");
      setState({ open: true, data: outcome.value, error: null, loading: false });
    } else {
      setState({ open: true, data: null, error: outcome.error, loading: false });
    }
  }

  if (!state.open) {
    return (
      <div className="border-t border-border pt-4">
        <button type="button" className="btn btn-secondary" onClick={open}>Xem lời giải mẫu</button>
        <p className="field-hint">Nên thử tự làm và dùng gợi ý trước khi xem lời giải.</p>
      </div>
    );
  }

  const current = state.data?.solutions.find((item) => item.language === shown) ?? null;

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <h3 className="text-sm font-medium">Lời giải mẫu</h3>
      {state.loading && <div aria-busy="true" className="skeleton h-24 w-full" />}
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state.data && (
        <>
          {state.data.approach && <p className="whitespace-pre-wrap text-sm leading-6">{state.data.approach}</p>}
          {state.data.solutions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Bài này chưa có lời giải mẫu.</p>
          ) : (
            <>
              <div>
                <label htmlFor="solution-language" className="field-label">Ngôn ngữ của lời giải</label>
                <select id="solution-language" className="field w-60" value={shown} onChange={(event) => setShown(toLanguage(event.target.value))}>
                  {state.data.solutions.map((item) => (
                    <option key={item.language} value={item.language}>{LANGUAGE_LABEL[item.language]}</option>
                  ))}
                </select>
              </div>
              {current && <pre className="max-h-[32rem] overflow-auto rounded-md border border-border bg-muted p-3 font-mono text-xs leading-5">{current.sourceCode}</pre>}
            </>
          )}
        </>
      )}
    </div>
  );
}
