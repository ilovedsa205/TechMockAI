"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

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

export function UploadForm() {
  const [state, action, pending] = useActionState(uploadResumeAction, initial);

  return (
    <form action={action} className="panel max-w-xl space-y-4 p-5">
      <FormErrors errors={state.errors} />
      <div>
        <label htmlFor="file" className="field-label">Tệp CV</label>
        <input
          id="file"
          name="file"
          type="file"
          required
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="field h-auto py-2"
          disabled={pending}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];

            // The browser blocks submission with this message; a larger body would be rejected before the action runs.
            event.currentTarget.setCustomValidity(file && file.size > MAX_CV_BYTES ? "Tệp CV vượt quá 5 MB." : "");
          }}
        />
        <p className="field-hint">PDF hoặc DOCX, tối đa 5 MB. Tệp được lưu riêng tư và không công khai.</p>
      </div>
      <label className="flex items-start gap-3 text-sm leading-6">
        <input type="checkbox" name="consent" required className="mt-1 size-4 accent-[var(--link)]" disabled={pending} />
        <span>Tôi đồng ý để TechMock AI đọc CV này và gửi phần văn bản cần thiết tới dịch vụ AI nhằm tạo tóm tắt kỹ năng. Tôi có thể xóa tệp bất cứ lúc nào.</span>
      </label>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Đang tải lên và phân tích..." : "Tải lên và phân tích"}
      </button>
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
