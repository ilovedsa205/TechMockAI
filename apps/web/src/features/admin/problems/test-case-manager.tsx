"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { FormErrors } from "@/features/auth/form-errors";
import { mutateProblem } from "./actions";
import { splitErrors } from "./field-errors";
import type { AdminProblem, AdminTestCase } from "./types";

type Draft = { sequence: string; visibility: "SAMPLE" | "HIDDEN"; inputData: string; expectedOutput: string; timeLimitMs: string; memoryLimitKb: string; label: string };
const fields = ["sequence", "visibility", "inputData", "expectedOutput", "timeLimitMs", "memoryLimitKb", "label"] as const;

function toDraft(test: AdminTestCase): Draft {
  return {
    sequence: String(test.sequence), visibility: test.visibility, inputData: test.inputData, expectedOutput: test.expectedOutput,
    timeLimitMs: String(test.timeLimitMs), memoryLimitKb: String(test.memoryLimitKb), label: test.label ?? "",
  };
}

function Cell({ text }: { text: string }) {
  return <pre className="max-h-28 max-w-72 overflow-auto whitespace-pre-wrap break-all font-mono text-xs leading-5">{text}</pre>;
}

/** UC25: test-case table plus one inline form for add/edit. Every mutation returns the refreshed problem. */
export function TestCaseManager({ problem, onChange, onDirtyChange }: {
  problem: AdminProblem;
  onChange: (problem: AdminProblem) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [original, setOriginal] = useState<AdminTestCase | null>(null);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<AdminTestCase | null>(null);
  const [retiring, setRetiring] = useState<AdminTestCase | null>(null);
  const [retireErrors, setRetireErrors] = useState<string[]>();
  const [deleteErrors, setDeleteErrors] = useState<string[]>();
  const [exposing, setExposing] = useState(false);
  const [discard, setDiscard] = useState<(() => void) | null>(null);

  const active = problem.testCases.filter((test) => test.isActive);
  const samples = active.filter((test) => test.visibility === "SAMPLE");
  const lastSample = (test: AdminTestCase) => problem.status === "PUBLISHED" && test.isActive && test.visibility === "SAMPLE" && samples.length === 1;
  const { byField, rest } = splitErrors(errors, fields);
  const fieldMessage = (name: (typeof fields)[number]) => byField[name]?.map((text) => <p key={text} role="alert" className="mt-1.5 text-sm text-destructive">{text}</p>);

  function setDirtyState(value: boolean) {
    setDirty(value);
    onDirtyChange(value);
  }
  // Leaving a form with unsaved edits asks first.
  function guard(action: () => void) {
    if (dirty) setDiscard(() => action);
    else action();
  }
  function reset() {
    setDraft(null);
    setOriginal(null);
    setDirtyState(false);
    setErrors(undefined);
  }
  function open(test?: AdminTestCase) {
    guard(() => {
      setOriginal(test ?? null);
      setDraft(test ? toDraft(test) : {
        sequence: String(Math.max(0, ...problem.testCases.map((item) => item.sequence)) + 1),
        visibility: samples.length === 0 ? "SAMPLE" : "HIDDEN", inputData: "", expectedOutput: "", timeLimitMs: "1000", memoryLimitKb: "65536", label: "",
      });
      setDirtyState(false);
      setErrors(undefined);
      setMessage("");
    });
  }
  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
    setDirtyState(true);
  }

  function save(confirmExposure: boolean) {
    if (!draft) return;
    startTransition(async () => {
      const body = {
        sequence: Number(draft.sequence), visibility: draft.visibility, inputData: draft.inputData, expectedOutput: draft.expectedOutput,
        timeLimitMs: Number(draft.timeLimitMs), memoryLimitKb: Number(draft.memoryLimitKb), label: draft.label.trim(), expectedUpdatedAt: problem.updatedAt, confirmExposure,
      };
      const result = await mutateProblem(original ? "updateTest" : "createTest", problem.id, body, original?.id);
      setExposing(false);
      setErrors(result.errors);
      if (result.problem) {
        onChange(result.problem);
        reset();
        setMessage("Đã lưu Test Case.");
      }
    });
  }

  function move(index: number, by: -1 | 1) {
    const ids = active.map((test) => test.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    startTransition(async () => {
      const result = await mutateProblem("reorderTests", problem.id, { expectedUpdatedAt: problem.updatedAt, testIds: ids });
      setErrors(result.errors);
      if (result.problem) {
        onChange(result.problem);
        setMessage("Đã đổi thứ tự Test Case.");
      }
    });
  }

  function remove() {
    if (!deleting) return;
    startTransition(async () => {
      const result = await mutateProblem("deleteTest", problem.id, { expectedUpdatedAt: problem.updatedAt, confirmed: true }, deleting.id);
      setDeleteErrors(result.errors);
      if (result.problem) {
        onChange(result.problem);
        if (original?.id === deleting.id) reset();
        setDeleting(null);
        setMessage("Đã xóa Test Case.");
      }
    });
  }
  function setActive(test: AdminTestCase, activeNext: boolean) {
    startTransition(async () => {
      const result = await mutateProblem("setTestActive", problem.id, { expectedUpdatedAt: problem.updatedAt, confirmed: true, active: activeNext }, test.id);
      setErrors(result.errors);
      setRetireErrors(result.errors);
      if (result.problem) {
        onChange(result.problem);
        setRetiring(null);
        setMessage(activeNext ? "Đã cho Test Case hoạt động trở lại." : "Đã ngừng dùng Test Case. Hàng và kết quả cũ được giữ nguyên.");
      }
    });
  }

  const needsExposureConfirm = original?.visibility === "HIDDEN" && draft?.visibility === "SAMPLE";

  return (
    <section className="panel" aria-labelledby="test-cases-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 id="test-cases-title" className="text-lg font-semibold">Bộ Test Case</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Test Case mẫu hiển thị cho người dùng. Test Case ẩn chỉ dùng để chấm và người dùng chỉ thấy đạt hay không đạt. Kết quả chạy đã ghi giữ nguyên bản chụp của lần chạy đó.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => open()}>Thêm Test Case</button>
      </div>

      <div className="space-y-3 px-5 pt-4 empty:hidden">
        {(problem.inActiveSessions ?? 0) > 0 && (
          <p role="note" className="rounded-md border border-warning/40 bg-warning-soft px-4 py-3 text-sm">
            Bài đang được dùng trong {problem.inActiveSessions} phiên đang diễn ra. Thay đổi Test Case chỉ áp dụng cho các lần chạy tiếp theo; kết quả đã ghi giữ nguyên.
          </p>
        )}
        {message && <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">{message}</p>}
        {!draft && <FormErrors errors={errors} />}
      </div>

      {problem.testCases.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">
          Bài toán chưa có Test Case. Cần ít nhất một Test Case mẫu mới công khai được.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table mt-4">
            <caption>Test Case của bài toán, theo thứ tự</caption>
            <thead>
              <tr>
                <th scope="col" className="w-16">Thứ tự</th>
                <th scope="col">Loại</th>
                <th scope="col">Trạng thái</th>
                <th scope="col">Nhãn</th>
                <th scope="col">Dữ liệu vào</th>
                <th scope="col">Kết quả mong đợi</th>
                <th scope="col">Giới hạn</th>
                <th scope="col"><span className="sr-only">Thao tác</span></th>
              </tr>
            </thead>
            <tbody>
              {problem.testCases.map((test) => {
                const index = active.findIndex((row) => row.id === test.id);

                return (
                  <tr key={test.id} className={test.isActive ? undefined : "text-muted-foreground"}>
                    <td className="num">{test.sequence}</td>
                    <td><span className={`pill ${test.visibility === "SAMPLE" ? "pill-success" : "pill-neutral"}`}>{test.visibility === "SAMPLE" ? "Mẫu" : "Ẩn"}</span></td>
                    <td><span className={`pill ${test.isActive ? "pill-success" : "pill-warning"}`}>{test.isActive ? "Hoạt động" : "Ngừng dùng"}</span></td>
                    <td className="max-w-48 break-words text-sm">{test.label ?? <span className="text-muted-foreground">—</span>}</td>
                    <td><Cell text={test.inputData} /></td>
                    <td><Cell text={test.expectedOutput} /></td>
                    <td className="num whitespace-nowrap">{test.timeLimitMs} ms<br />{test.memoryLimitKb} KB</td>
                    <td>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        {test.isActive ? (
                          <>
                            <button type="button" className="btn btn-quiet btn-sm px-2" aria-label={`Chuyển Test Case ${test.sequence} lên trên`} disabled={pending || dirty || index === 0} onClick={() => move(index, -1)}><ChevronUp className="size-4" aria-hidden /></button>
                            <button type="button" className="btn btn-quiet btn-sm px-2" aria-label={`Chuyển Test Case ${test.sequence} xuống dưới`} disabled={pending || dirty || index === active.length - 1} onClick={() => move(index, 1)}><ChevronDown className="size-4" aria-hidden /></button>
                            <button type="button" className="btn btn-secondary btn-sm" disabled={pending} onClick={() => open(test)}>Sửa</button>
                            <button type="button" className="btn btn-secondary btn-sm" disabled={pending || lastSample(test)} title={lastSample(test) ? "Đây là Test Case mẫu hoạt động cuối cùng của bài Công khai" : undefined} onClick={() => { setRetireErrors(undefined); setRetiring(test); }}>Ngừng dùng</button>
                            <button type="button" className="btn btn-secondary btn-sm text-destructive" disabled={pending || lastSample(test)} title={lastSample(test) ? "Đây là Test Case mẫu hoạt động cuối cùng của bài Công khai" : undefined} onClick={() => { setDeleteErrors(undefined); setDeleting(test); }}>Xóa</button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="btn btn-secondary btn-sm" disabled={pending} onClick={() => setActive(test, true)}>Dùng lại</button>
                            <button type="button" className="btn btn-secondary btn-sm text-destructive" disabled={pending} onClick={() => { setDeleteErrors(undefined); setDeleting(test); }}>Xóa</button>
                          </>
                        )}
                      </div>
                      {lastSample(test) && <p className="mt-1 text-right text-xs text-muted-foreground">Mẫu hoạt động cuối của bài Công khai, không thể xóa, ngừng dùng hay đổi thành Ẩn.</p>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {draft && (
        <form
          className="space-y-4 border-t border-border px-5 py-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (needsExposureConfirm) setExposing(true);
            else save(false);
          }}
        >
          <h3 className="font-semibold">{original ? `Sửa Test Case thứ tự ${original.sequence}` : "Thêm Test Case"}</h3>
          <FormErrors errors={rest} />
          <fieldset disabled={pending} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="tc-sequence">Thứ tự</label>
                <input id="tc-sequence" className="field num" type="number" min={1} max={2147483647} step={1} required value={draft.sequence} onChange={(event) => change("sequence", event.target.value)} aria-invalid={Boolean(byField.sequence)} />
                {fieldMessage("sequence")}
                <p className="field-hint">Số nguyên dương chưa dùng trong bài này. Muốn đảo vị trí, dùng nút lên xuống trong bảng.</p>
              </div>
              <div>
                <label className="field-label" htmlFor="tc-visibility">Loại</label>
                <select id="tc-visibility" className="field" value={draft.visibility} onChange={(event) => change("visibility", event.target.value === "SAMPLE" ? "SAMPLE" : "HIDDEN")} aria-invalid={Boolean(byField.visibility)}>
                  <option value="SAMPLE">Mẫu, hiển thị cho người dùng</option>
                  <option value="HIDDEN">Ẩn, chỉ dùng để chấm</option>
                </select>
                {fieldMessage("visibility")}
                {original && lastSample(original) && <p className="field-hint">Bài đang Công khai nên phải giữ ít nhất một Test Case mẫu.</p>}
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="tc-label">Nhãn (mô tả điều kiểm tra, không chứa dữ liệu test)</label>
              <input id="tc-label" className="field" type="text" maxLength={200} value={draft.label} onChange={(event) => change("label", event.target.value)} aria-invalid={Boolean(byField.label)} />
              {fieldMessage("label")}
              <p className="field-hint">Ví dụ: mảng rỗng, số âm. Nhãn được hiển thị cho người dùng trong báo cáo khi Test Case Ẩn không đạt, nên không ghi dữ liệu test vào đây.</p>
            </div>
            <div>
              <label className="field-label" htmlFor="tc-input">Dữ liệu vào</label>
              <textarea id="tc-input" className="field font-mono" rows={4} required maxLength={100000} value={draft.inputData} onChange={(event) => change("inputData", event.target.value)} aria-invalid={Boolean(byField.inputData)} />
              {fieldMessage("inputData")}
            </div>
            <div>
              <label className="field-label" htmlFor="tc-output">Kết quả mong đợi</label>
              <textarea id="tc-output" className="field font-mono" rows={4} required maxLength={100000} value={draft.expectedOutput} onChange={(event) => change("expectedOutput", event.target.value)} aria-invalid={Boolean(byField.expectedOutput)} />
              {fieldMessage("expectedOutput")}
              <p className="field-hint">Nhập đúng định dạng đã mô tả trong đề. Khoảng trắng và xuống dòng được giữ nguyên.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="tc-time">Giới hạn thời gian (ms)</label>
                <input id="tc-time" className="field num" type="number" min={1} max={300000} step={1} required value={draft.timeLimitMs} onChange={(event) => change("timeLimitMs", event.target.value)} aria-invalid={Boolean(byField.timeLimitMs)} />
                {fieldMessage("timeLimitMs")}
                <p className="field-hint">Tối đa 300000 ms.</p>
              </div>
              <div>
                <label className="field-label" htmlFor="tc-memory">Giới hạn bộ nhớ (KB)</label>
                <input id="tc-memory" className="field num" type="number" min={1} max={2097152} step={1} required value={draft.memoryLimitKb} onChange={(event) => change("memoryLimitKb", event.target.value)} aria-invalid={Boolean(byField.memoryLimitKb)} />
                {fieldMessage("memoryLimitKb")}
                <p className="field-hint">Tối đa 2097152 KB.</p>
              </div>
            </div>
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Đang lưu..." : "Lưu Test Case"}</button>
            <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => guard(reset)}>Hủy</button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={retiring !== null}
        title={`Ngừng dùng Test Case thứ tự ${retiring?.sequence ?? ""}?`}
        confirmLabel="Ngừng dùng"
        pendingLabel="Đang lưu..."
        pending={pending}
        onConfirm={() => retiring && setActive(retiring, false)}
        onCancel={() => setRetiring(null)}
      >
        <p>Test Case sẽ không còn được chọn cho các lần chạy mới và không hiển thị cho người dùng. Hàng dữ liệu và mọi kết quả đã ghi được giữ nguyên.</p>
        <p>Bạn có thể bấm Dùng lại bất cứ lúc nào.</p>
        <FormErrors errors={retireErrors} />
      </ConfirmDialog>

      <ConfirmDialog
        open={deleting !== null}
        title={`Xóa Test Case thứ tự ${deleting?.sequence ?? ""}?`}
        confirmLabel="Xóa Test Case"
        pendingLabel="Đang xóa..."
        tone="danger"
        pending={pending}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      >
        <p>Test Case bị xóa vĩnh viễn và không thể khôi phục.</p>
        <p>Test Case đã có kết quả chạy không xóa được, vì sẽ làm mất lịch sử; hãy chọn Ngừng dùng để nó không còn được chọn cho lần chạy mới.</p>
        <FormErrors errors={deleteErrors} />
      </ConfirmDialog>

      <ConfirmDialog
        open={exposing}
        title="Công khai dữ liệu của Test Case này?"
        confirmLabel="Đổi thành Mẫu"
        pendingLabel="Đang lưu..."
        pending={pending}
        onConfirm={() => save(true)}
        onCancel={() => setExposing(false)}
      >
        <p>Đổi từ Ẩn sang Mẫu nghĩa là dữ liệu vào và kết quả mong đợi của Test Case này sẽ hiển thị cho mọi người dùng xem bài toán, nếu bài đang Công khai.</p>
        <p>Chỉ tiếp tục khi bạn chắc chắn dữ liệu này có thể lộ ra ngoài.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={discard !== null}
        title="Bỏ thay đổi chưa lưu?"
        confirmLabel="Bỏ thay đổi"
        tone="danger"
        cancelLabel="Tiếp tục chỉnh sửa"
        onConfirm={() => { const next = discard; setDiscard(null); setDirtyState(false); next?.(); }}
        onCancel={() => setDiscard(null)}
      >
        <p>Những chỉnh sửa trong biểu mẫu Test Case chưa được lưu và sẽ mất.</p>
      </ConfirmDialog>
    </section>
  );
}
