"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import {
  analyzeResumeAction,
  confirmResumeAction,
  deleteResumeAction,
  uploadResumeAction,
  type CvState,
} from "@/features/cv/actions";
import type { CvAnalysis } from "@/types/interview";

const initial: CvState = {};
const MAX_CV_BYTES = 5 * 1024 * 1024;

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Why a file cannot be a CV, or null when it can; the API checks the content again, this only saves a round trip. */
function fileProblem(file: File): string | null {
  const name = file.name.toLowerCase();

  if (!name.endsWith(".pdf") && !name.endsWith(".docx")) {
    return "Chỉ nhận tệp PDF hoặc DOCX. Tệp .doc cũ hãy lưu lại thành DOCX hoặc PDF.";
  }

  if (file.size === 0) {
    return "Tệp rỗng. Hãy chọn lại tệp CV.";
  }

  return file.size > MAX_CV_BYTES ? `Tệp ${formatSize(file.size)} vượt quá giới hạn 5 MB.` : null;
}

export function UploadForm() {
  const [state, action, pending] = useActionState(uploadResumeAction, initial);
  // Controlled, because React clears an uncontrolled form after an action that returned errors and the chosen file would be lost.
  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function choose(next: File | undefined) {
    if (!next) return;

    const found = fileProblem(next);

    setProblem(found);
    setFile(found ? null : next);
  }

  function clear() {
    setFile(null);
    setProblem(null);

    if (input.current) input.current.value = "";
  }

  const ready = file !== null && consent && !pending;
  const extension = file?.name.toLowerCase().endsWith(".pdf") ? "PDF" : "DOCX";

  return (
    <form
      action={(form) => {
        if (!file) return;

        form.set("file", file, file.name);
        action(form);
      }}
      className="panel max-w-xl space-y-4 p-5"
    >
      <FormErrors errors={state.errors} />

      <div>
        <p className="field-label">Tệp CV</p>
        {file ? (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-muted p-3">
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
              {extension}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium" title={file.name}>{file.name}</p>
              <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
            </div>
            <button type="button" className="btn btn-quiet btn-sm" onClick={clear} disabled={pending}>
              Đổi tệp
            </button>
          </div>
        ) : (
          <label
            htmlFor="file"
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              choose(event.dataTransfer.files[0]);
            }}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--link)] ${
              dragging ? "border-[var(--link)] bg-muted" : "border-border hover:bg-muted"
            }`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-8 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 16V4m0 0-4 4m4-4 4 4" />
              <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
            </svg>
            <span className="text-sm font-medium">{dragging ? "Thả tệp vào đây" : "Kéo thả CV vào đây hoặc bấm để chọn tệp"}</span>
            <span className="text-xs text-muted-foreground">PDF hoặc DOCX, tối đa 5 MB</span>
            <input
              ref={input}
              id="file"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              disabled={pending}
              onChange={(event) => choose(event.currentTarget.files?.[0])}
            />
          </label>
        )}
        {problem && <p role="alert" className="mt-2 text-sm text-destructive">{problem}</p>}
        <p className="field-hint">Tệp được lưu riêng tư, không công khai, và bạn xóa được bất cứ lúc nào.</p>
      </div>

      <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm leading-6">
        <input
          type="checkbox"
          name="consent"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1 size-4 shrink-0 accent-[var(--link)]"
          disabled={pending}
        />
        <span>Tôi đồng ý để TechMock AI đọc CV này và gửi phần văn bản cần thiết tới dịch vụ AI nhằm tạo tóm tắt kỹ năng.</span>
      </label>

      <button type="submit" className="btn btn-primary w-full" disabled={!ready}>
        {pending ? "Đang tải lên và phân tích..." : "Tải lên và phân tích"}
      </button>
      {!file && !pending && <p className="text-center text-xs text-muted-foreground">Chọn tệp CV và đồng ý ở trên để tiếp tục.</p>}
      {file && !consent && !pending && <p className="text-center text-xs text-muted-foreground">Tick ô đồng ý để bấm tải lên.</p>}
    </form>
  );
}

export function ConfirmForm({ id, analysis }: { id: string; analysis: CvAnalysis }) {
  const [state, action, pending] = useActionState(confirmResumeAction, initial);
  // Controlled fields: React resets uncontrolled ones after a form action, which would throw the user's corrections away.
  const [summary, setSummary] = useState(analysis.summary);
  const [skills, setSkills] = useState(analysis.skills.join("\n"));
  const [experience, setExperience] = useState(analysis.experience.map((item) => `${item.role} | ${item.detail}`).join("\n"));
  const [education, setEducation] = useState(analysis.education.join("\n"));
  const [interviewFocus, setInterviewFocus] = useState(analysis.interviewFocus.join("\n"));

  return (
    <form action={action} className="panel space-y-5 p-5">
      <input type="hidden" name="id" value={id} />
      <FormErrors errors={state.errors} />
      {state.message && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-success-soft px-4 py-3 text-sm text-success">
          <span>{state.message}</span>
          <Link href="/interview/new" className="btn btn-primary btn-sm">Tạo phiên phỏng vấn với CV này</Link>
        </div>
      )}
      <p className="text-sm text-muted-foreground">AI có thể hiểu sai. Hãy sửa lại cho đúng rồi xác nhận; chỉ dữ liệu bạn xác nhận mới được dùng để cá nhân hóa câu hỏi.</p>
      <div>
        <label htmlFor="summary" className="field-label">Tóm tắt</label>
        <textarea id="summary" name="summary" className="field min-h-24" value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={2000} readOnly={pending} />
      </div>
      <div>
        <label htmlFor="skills" className="field-label">Kỹ năng (mỗi dòng một kỹ năng)</label>
        <textarea id="skills" name="skills" className="field min-h-24" value={skills} onChange={(event) => setSkills(event.target.value)} readOnly={pending} />
      </div>
      <div>
        <label htmlFor="experience" className="field-label">Kinh nghiệm (mỗi dòng: vai trò | mô tả)</label>
        <textarea id="experience" name="experience" className="field min-h-28" value={experience} onChange={(event) => setExperience(event.target.value)} readOnly={pending} />
      </div>
      <div>
        <label htmlFor="education" className="field-label">Học vấn (mỗi dòng một mục)</label>
        <textarea id="education" name="education" className="field" value={education} onChange={(event) => setEducation(event.target.value)} readOnly={pending} />
      </div>
      <div>
        <label htmlFor="interviewFocus" className="field-label">Nên tập trung hỏi về (mỗi dòng một mục)</label>
        <textarea id="interviewFocus" name="interviewFocus" className="field" value={interviewFocus} onChange={(event) => setInterviewFocus(event.target.value)} readOnly={pending} />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Đang lưu..." : "Xác nhận dữ liệu CV"}
      </button>
    </form>
  );
}

export function RetryAnalysisForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(analyzeResumeAction, initial);

  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn btn-secondary" disabled={pending}>
        {pending ? "Đang phân tích..." : "Phân tích lại"}
      </button>
      <FormErrors errors={state.errors} />
    </form>
  );
}

export function DeleteForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(deleteResumeAction, initial);

  return (
    <form action={action} className="space-y-3 rounded-lg border border-border p-5">
      <input type="hidden" name="id" value={id} />
      <FormErrors errors={state.errors} />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="confirmed" value="yes" required className="size-4 accent-[var(--destructive)]" disabled={pending} />
        Xóa tệp CV này khỏi hệ thống. Dữ liệu bạn đã xác nhận cho các phiên cũ được giữ lại.
      </label>
      <button type="submit" className="btn btn-danger" disabled={pending}>
        {pending ? "Đang xóa..." : "Xóa tệp CV"}
      </button>
    </form>
  );
}
