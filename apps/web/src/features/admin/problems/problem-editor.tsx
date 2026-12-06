"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { PageHeader } from "@/components/app/page-header";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { FormErrors } from "@/features/auth/form-errors";
import { loadProblem, mutateProblem } from "./actions";
import { splitErrors } from "./field-errors";
import { formatDateTime } from "./format";
import { ProblemLifecycle } from "./problem-lifecycle";
import { ProblemPreview } from "./problem-preview";
import { TestCaseManager } from "./test-case-manager";
import { difficultyLabels, statusLabels, statusPill, type AdminProblem, type CategoryOption, type ProblemFields } from "./types";

const fieldNames = ["title", "description", "constraints", "difficulty", "topicId", "jobPositionId", "status"] as const;

function toValues(problem: AdminProblem | null, topics: CategoryOption[], positions: CategoryOption[]): ProblemFields {
  return {
    title: problem?.title ?? "",
    description: problem?.description ?? "",
    constraints: problem?.constraints ?? "",
    difficulty: problem?.difficulty ?? "",
    // A category that was hidden since the last save is not selectable: the admin has to pick another one.
    topicId: topics.some((item) => item.id === problem?.topicId) ? problem!.topicId : "",
    jobPositionId: positions.some((item) => item.id === problem?.jobPositionId) ? problem!.jobPositionId : "",
  };
}

/** UC23/UC24/UC25 on one screen: problem fields, preview, lifecycle actions and the test-case set. */
export function ProblemEditor({ initial, topics, positions, created = false }: {
  initial: AdminProblem | null; topics: CategoryOption[]; positions: CategoryOption[]; created?: boolean;
}) {
  const router = useRouter();
  const [problem, setProblem] = useState(initial);
  const [baseline, setBaseline] = useState(() => toValues(initial, topics, positions));
  const [values, setValues] = useState(baseline);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [errors, setErrors] = useState<string[]>();
  const [message, setMessage] = useState(created ? "Đã tạo bài toán ở trạng thái Nháp. Thêm Test Case mẫu bên dưới rồi công khai." : "");
  const [duplicate, setDuplicate] = useState(false);
  const [acknowledge, setAcknowledge] = useState(false);
  const [testDirty, setTestDirty] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [pending, startTransition] = useTransition();

  const dirty = JSON.stringify(values) !== JSON.stringify(baseline);
  const hidden = problem?.status === "HIDDEN";
  const { byField, rest } = splitErrors(errors, fieldNames);
  const stale = (errors ?? []).some((error) => error.includes("đã được thay đổi"));
  const samples = problem?.testCases.filter((test) => test.isActive && test.visibility === "SAMPLE") ?? [];

  useEffect(() => {
    if (!dirty && !testDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, testDirty]);

  function set<K extends keyof ProblemFields>(key: K, value: ProblemFields[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setMessage("");
    if (key === "title") {
      setDuplicate(false);
      setAcknowledge(false);
    }
  }

  function save(status: "DRAFT" | "PUBLISHED") {
    setMessage("");
    startTransition(async () => {
      const body = { ...values, status, acknowledgeDuplicate: acknowledge, ...(problem ? { expectedUpdatedAt: problem.updatedAt } : {}) };
      const result = await mutateProblem(problem ? "update" : "create", problem?.id, body);
      setErrors(result.errors);
      setDuplicate(Boolean(result.errors?.some((error) => error.startsWith("title: Tiêu đề đã tồn tại"))));
      if (!result.problem) return;
      if (!problem) {
        router.replace(`/admin/problems/${result.problem.id}?created=1`);
        return;
      }
      setProblem(result.problem);
      setBaseline(values);
      setAcknowledge(false);
      setMessage(status === "PUBLISHED" ? "Đã lưu. Bài toán đang Công khai." : "Đã lưu. Bài toán ở trạng thái Nháp.");
    });
  }

  function reload() {
    if (!problem) return;
    startTransition(async () => {
      const result = await loadProblem(problem.id);
      if (!result.problem) {
        setErrors(result.errors);
        return;
      }
      const fresh = toValues(result.problem, topics, positions);
      setProblem(result.problem);
      setBaseline(fresh);
      setValues(fresh);
      setErrors(undefined);
      setDuplicate(false);
      setAcknowledge(false);
      setMessage("Đã tải lại phiên bản mới nhất.");
    });
  }

  const topic = topics.find((item) => item.id === values.topicId)?.name;
  const position = positions.find((item) => item.id === values.jobPositionId)?.name;
  const noOptions = topics.length === 0 || positions.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={problem ? problem.title : "Thêm bài toán"}
        description={problem ? undefined : "Bài toán mới được lưu ở trạng thái Nháp. Thêm Test Case mẫu ở bước sau để công khai."}
        actions={problem && <ProblemLifecycle mode="editor" problem={problem} onChanged={(next, text) => { setProblem(next); setMessage(text); }} />}
      />

      {problem && (
        <dl className="-mt-2 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div className="flex items-center gap-2"><dt className="text-muted-foreground">Trạng thái</dt><dd><span className={`pill ${statusPill[problem.status]}`}>{statusLabels[problem.status]}</span></dd></div>
          <div className="flex items-center gap-2"><dt className="text-muted-foreground">Cập nhật lần cuối</dt><dd className="num">{formatDateTime(problem.updatedAt)}{problem.lastEditor ? `, bởi ${problem.lastEditor.fullName}` : ""}</dd></div>
        </dl>
      )}

      {noOptions && (
        <div role="alert" className="rounded-md border border-border bg-warning-soft px-4 py-3 text-sm text-warning">
          Cần ít nhất một chủ đề và một vị trí đang hiện để tạo bài toán. Hãy thêm hoặc hiện lại trong <Link className="link" href="/admin/catalog">Quản lý danh mục</Link>.
        </div>
      )}
      {hidden && (
        <div role="status" className="rounded-md border border-border bg-warning-soft px-4 py-3 text-sm text-warning">
          Bài toán đang ẩn nên không sửa được nội dung. Chọn Hiện lại ở góc trên để chỉnh sửa; Test Case vẫn quản lý được bên dưới.
        </div>
      )}
      {message && <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">{message}</p>}

      <div className="inline-flex rounded-md border border-border bg-card p-0.5" role="group" aria-label="Chế độ hiển thị">
        {([["edit", "Soạn thảo"], ["preview", "Xem trước"]] as const).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={view === key} className={`btn btn-sm ${view === key ? "btn-primary" : "btn-quiet"}`} onClick={() => setView(key)}>{label}</button>
        ))}
      </div>

      {view === "preview" && (
        <ProblemPreview title={values.title} description={values.description} constraints={values.constraints} difficulty={values.difficulty} topic={topic} position={position} samples={samples} />
      )}

      <form hidden={view !== "edit"} className="panel space-y-5 p-5" onSubmit={(event) => {
        event.preventDefault();
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        save(submitter?.value === "PUBLISHED" ? "PUBLISHED" : "DRAFT");
      }}>
        <FormErrors errors={rest} />
        {stale && <button type="button" className="btn btn-secondary btn-sm" disabled={pending} onClick={reload}>Tải lại bản mới nhất</button>}
        <fieldset disabled={pending || hidden} className="space-y-5">
          <div>
            <label className="field-label" htmlFor="pb-title">Tiêu đề</label>
            <input id="pb-title" className="field" maxLength={200} required value={values.title} onChange={(event) => set("title", event.target.value)} aria-invalid={Boolean(byField.title)} />
            {byField.title?.map((text) => <p key={text} role="alert" className="mt-1.5 text-sm text-destructive">{text}</p>)}
            {duplicate && (
              <label className="mt-2 flex items-start gap-2 rounded-md bg-warning-soft px-3 py-2.5 text-sm text-warning">
                <input type="checkbox" className="mt-1" checked={acknowledge} onChange={(event) => setAcknowledge(event.target.checked)} />
                <span>Đã có bài toán cùng tiêu đề. Đổi tiêu đề, hoặc đánh dấu ô này để vẫn lưu tiêu đề trùng rồi bấm lưu lại.</span>
              </label>
            )}
          </div>
          <div>
            <label className="field-label" htmlFor="pb-description">Đề bài</label>
            <textarea id="pb-description" className="field min-h-56" rows={10} required maxLength={100000} value={values.description} onChange={(event) => set("description", event.target.value)} aria-invalid={Boolean(byField.description)} />
            {byField.description?.map((text) => <p key={text} role="alert" className="mt-1.5 text-sm text-destructive">{text}</p>)}
            <p className="field-hint">Mô tả bài toán, định dạng dữ liệu vào và ra, kèm ví dụ nếu cần. Xuống dòng được giữ nguyên.</p>
          </div>
          <div>
            <label className="field-label" htmlFor="pb-constraints">Ràng buộc</label>
            <textarea id="pb-constraints" className="field" rows={4} maxLength={50000} value={values.constraints} onChange={(event) => set("constraints", event.target.value)} aria-invalid={Boolean(byField.constraints)} />
            {byField.constraints?.map((text) => <p key={text} role="alert" className="mt-1.5 text-sm text-destructive">{text}</p>)}
            <p className="field-hint">Tùy chọn. Để trống nếu bài không có ràng buộc riêng.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label className="field-label" htmlFor="pb-difficulty">Độ khó</label>
              <select id="pb-difficulty" className="field" required value={values.difficulty} onChange={(event) => set("difficulty", event.target.value)} aria-invalid={Boolean(byField.difficulty)}>
                <option value="">Chọn độ khó</option>
                {Object.entries(difficultyLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              {byField.difficulty?.map((text) => <p key={text} role="alert" className="mt-1.5 text-sm text-destructive">{text}</p>)}
            </div>
            <div>
              <label className="field-label" htmlFor="pb-topic">Chủ đề</label>
              <select id="pb-topic" className="field" required value={values.topicId} onChange={(event) => set("topicId", event.target.value)} aria-invalid={Boolean(byField.topicId)}>
                <option value="">Chọn chủ đề</option>
                {topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              {byField.topicId?.map((text) => <p key={text} role="alert" className="mt-1.5 text-sm text-destructive">{text}</p>)}
              {problem && !topics.some((item) => item.id === problem.topicId) && <p className="field-hint">Chủ đề “{problem.topic.name}” đã ngừng hiệu lực, hãy chọn chủ đề khác.</p>}
            </div>
            <div>
              <label className="field-label" htmlFor="pb-position">Vị trí</label>
              <select id="pb-position" className="field" required value={values.jobPositionId} onChange={(event) => set("jobPositionId", event.target.value)} aria-invalid={Boolean(byField.jobPositionId)}>
                <option value="">Chọn vị trí</option>
                {positions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              {byField.jobPositionId?.map((text) => <p key={text} role="alert" className="mt-1.5 text-sm text-destructive">{text}</p>)}
              {problem && !positions.some((item) => item.id === problem.jobPositionId) && <p className="field-hint">Vị trí “{problem.jobPosition.name}” đã ngừng hiệu lực, hãy chọn vị trí khác.</p>}
            </div>
          </div>
        </fieldset>
        {byField.status?.map((text) => <p key={text} role="alert" className="text-sm text-destructive">{text}</p>)}
        {!hidden && problem && samples.length === 0 && <p className="field-hint">Chưa có Test Case mẫu: thêm ít nhất một ở phần Bộ Test Case trước khi công khai.</p>}
        {!problem && <p className="field-hint">Chưa thể công khai khi tạo mới vì bài chưa có Test Case mẫu. Lưu nháp, thêm Test Case rồi công khai.</p>}
        <div className="flex flex-wrap gap-2 border-t border-border pt-5">
          {problem?.status === "PUBLISHED" ? (
            <>
              <button type="submit" value="PUBLISHED" className="btn btn-primary" disabled={pending || hidden || noOptions}>{pending ? "Đang lưu..." : "Lưu thay đổi"}</button>
              <button type="submit" value="DRAFT" className="btn btn-secondary" disabled={pending || hidden}>Lưu và chuyển về Nháp</button>
            </>
          ) : (
            <>
              <button type="submit" value="DRAFT" className="btn btn-primary" disabled={pending || hidden || noOptions}>{pending ? "Đang lưu..." : "Lưu nháp"}</button>
              {problem && <button type="submit" value="PUBLISHED" className="btn btn-secondary" disabled={pending || hidden}>Lưu và công khai</button>}
            </>
          )}
          <button type="button" className="btn btn-quiet" disabled={pending} onClick={() => (dirty || testDirty ? setLeaving(true) : router.push("/admin/problems"))}>Hủy</button>
        </div>
      </form>

      {problem && <TestCaseManager problem={problem} onChange={setProblem} onDirtyChange={setTestDirty} />}

      <ConfirmDialog
        open={leaving}
        title="Bỏ thay đổi chưa lưu?"
        confirmLabel="Bỏ thay đổi"
        tone="danger"
        cancelLabel="Tiếp tục chỉnh sửa"
        onConfirm={() => router.push("/admin/problems")}
        onCancel={() => setLeaving(false)}
      >
        <p>Những chỉnh sửa chưa lưu sẽ mất và bài toán giữ nguyên như lần lưu gần nhất.</p>
      </ConfirmDialog>
    </div>
  );
}
