"use client";

import { useActionState, useState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import { difficultyLabel, type FormState } from "@/features/admin/shared/format";

import { approveDraftAction, rejectDraftAction } from "./actions";
import type { DraftDetail } from "./types";

type CaseState = {
  key: number;
  visibility: "SAMPLE" | "HIDDEN";
  inputData: string;
  expectedOutput: string;
  timeLimitMs: string;
  memoryLimitKb: string;
};

export function ReviewForm({ draft }: { draft: DraftDetail }) {
  const proposal = draft.proposal;
  const isProblem = draft.kind === "PROBLEM";
  const [state, action, pending] = useActionState<FormState, FormData>(approveDraftAction, {});
  const [problem, setProblem] = useState({
    title: proposal?.title ?? "",
    description: proposal?.description ?? "",
    constraints: proposal?.constraints ?? "",
    difficulty: draft.difficulty || "MEDIUM",
  });
  const [cases, setCases] = useState<CaseState[]>(() =>
    (proposal?.testCases ?? []).map((testCase, index) => ({
      key: index + 1,
      visibility: testCase.visibility,
      inputData: testCase.input,
      expectedOutput: testCase.expectedOutput,
      timeLimitMs: String(draft.defaults.timeLimitMs),
      memoryLimitKb: String(draft.defaults.memoryLimitKb),
    })),
  );
  const [reviewed, setReviewed] = useState(false);

  const samples = cases.filter((testCase) => testCase.visibility === "SAMPLE").length;
  const blocked = cases.length === 0 && !isProblem;
  const payload = JSON.stringify({
    ...(isProblem ? { problem } : {}),
    testCases: cases.map((testCase) => ({
      visibility: testCase.visibility,
      inputData: testCase.inputData,
      expectedOutput: testCase.expectedOutput,
      timeLimitMs: Number(testCase.timeLimitMs),
      memoryLimitKb: Number(testCase.memoryLimitKb),
    })),
  });

  function patch(key: number, change: Partial<CaseState>) {
    setCases((current) => current.map((testCase) => (testCase.key === key ? { ...testCase, ...change } : testCase)));
  }

  return (
    <form action={action} className="space-y-6" aria-busy={pending}>
      <input type="hidden" name="id" value={draft.id} />
      <input type="hidden" name="payload" value={payload} />
      <FormErrors errors={state.errors} />

      {isProblem && (
        <section aria-labelledby="problem-heading" className="panel space-y-4 p-4">
          <h2 id="problem-heading" className="font-medium">Đề bài</h2>
          <div>
            <label htmlFor="rv-title" className="field-label">Tiêu đề</label>
            <input id="rv-title" required maxLength={200} value={problem.title} onChange={(event) => setProblem({ ...problem, title: event.target.value })} className="field" />
          </div>
          <div>
            <label htmlFor="rv-description" className="field-label">Nội dung đề bài</label>
            <textarea id="rv-description" required rows={10} value={problem.description} onChange={(event) => setProblem({ ...problem, description: event.target.value })} className="field" />
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <div>
              <label htmlFor="rv-constraints" className="field-label">Ràng buộc</label>
              <textarea id="rv-constraints" rows={3} value={problem.constraints} onChange={(event) => setProblem({ ...problem, constraints: event.target.value })} className="field" />
            </div>
            <div>
              <label htmlFor="rv-difficulty" className="field-label">Độ khó</label>
              <select id="rv-difficulty" value={problem.difficulty} onChange={(event) => setProblem({ ...problem, difficulty: event.target.value })} className="field">
                {Object.entries(difficultyLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="cases-heading" className="panel">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-4 py-3">
          <h2 id="cases-heading" className="font-medium">Test Case ({cases.length})</h2>
          <p className="text-sm text-muted-foreground">Xóa những Test Case không phù hợp; chỉ phần còn lại được lưu.</p>
        </div>
        {isProblem && samples === 0 && (
          <p role="status" className="border-b border-border bg-warning-soft px-4 py-2.5 text-sm text-warning">
            Chưa có Test Case mẫu nào. Vẫn lưu được thành bài Nháp, nhưng cần ít nhất một Test Case mẫu mới công khai được.
          </p>
        )}
        {cases.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Đã xóa hết Test Case. {isProblem ? "Bạn vẫn có thể lưu đề bài và thêm Test Case sau ở trang bài toán." : "Cần giữ lại ít nhất một Test Case để thêm vào bài toán."}
          </p>
        ) : (
          <ol className="divide-y divide-border">
            {cases.map((testCase, index) => (
              <li key={testCase.key} className="space-y-3 px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="num font-medium">Test Case {index + 1}</p>
                  <button type="button" onClick={() => setCases((current) => current.filter((item) => item.key !== testCase.key))} className="btn btn-quiet btn-sm text-destructive" aria-label={`Xóa Test Case ${index + 1}`}>
                    Xóa
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor={`tc-vis-${testCase.key}`} className="field-label">Loại</label>
                    <select id={`tc-vis-${testCase.key}`} value={testCase.visibility} onChange={(event) => patch(testCase.key, { visibility: event.target.value === "SAMPLE" ? "SAMPLE" : "HIDDEN" })} className="field">
                      <option value="SAMPLE">Mẫu, người học thấy được</option>
                      <option value="HIDDEN">Ẩn, chỉ dùng để chấm</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`tc-time-${testCase.key}`} className="field-label">Giới hạn thời gian (ms)</label>
                    <input id={`tc-time-${testCase.key}`} inputMode="numeric" value={testCase.timeLimitMs} onChange={(event) => patch(testCase.key, { timeLimitMs: event.target.value })} className="field num" />
                  </div>
                  <div>
                    <label htmlFor={`tc-mem-${testCase.key}`} className="field-label">Giới hạn bộ nhớ (KB)</label>
                    <input id={`tc-mem-${testCase.key}`} inputMode="numeric" value={testCase.memoryLimitKb} onChange={(event) => patch(testCase.key, { memoryLimitKb: event.target.value })} className="field num" />
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label htmlFor={`tc-in-${testCase.key}`} className="field-label">Dữ liệu vào</label>
                    <textarea id={`tc-in-${testCase.key}`} rows={3} value={testCase.inputData} onChange={(event) => patch(testCase.key, { inputData: event.target.value })} className="field font-mono text-[13px]" spellCheck={false} />
                  </div>
                  <div>
                    <label htmlFor={`tc-out-${testCase.key}`} className="field-label">Kết quả mong đợi</label>
                    <textarea id={`tc-out-${testCase.key}`} rows={3} value={testCase.expectedOutput} onChange={(event) => patch(testCase.key, { expectedOutput: event.target.value })} className="field font-mono text-[13px]" spellCheck={false} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="space-y-3">
        <label className="flex max-w-2xl items-start gap-2 text-sm leading-5">
          <input type="checkbox" name="reviewed" value="yes" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} required disabled={pending} className="mt-0.5 size-4 shrink-0 accent-primary" />
          <span>
            Tôi đã đọc và kiểm tra nội dung do AI đề xuất, kể cả đáp án của từng Test Case.
            {isProblem ? " Bài toán được lưu ở trạng thái Nháp; công khai là bước riêng." : " Test Case được thêm vào cuối bài toán đã chọn."}
          </span>
        </label>
        <button type="submit" disabled={pending || !reviewed || blocked} className="btn btn-primary">
          {pending ? "Đang lưu..." : isProblem ? "Lưu đã duyệt thành bài Nháp" : "Lưu đã duyệt và thêm Test Case"}
        </button>
      </div>
    </form>
  );
}

export function RejectForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(rejectDraftAction, {});

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <FormErrors errors={state.errors} />
      <label className="flex max-w-2xl items-start gap-2 text-sm leading-5 text-muted-foreground">
        <input type="checkbox" name="confirmed" value="yes" required disabled={pending} className="mt-0.5 size-4 shrink-0 accent-primary" />
        <span>Xác nhận từ chối. Không có nội dung nào được lưu vào ngân hàng bài toán; bạn có thể sinh lại bằng một yêu cầu mới.</span>
      </label>
      <button type="submit" disabled={pending} className="btn btn-danger btn-sm">{pending ? "Đang xử lý..." : "Từ chối bản nháp"}</button>
    </form>
  );
}
