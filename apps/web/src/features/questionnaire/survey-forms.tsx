"use client";

import { useActionState, useRef } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import {
  analyzeQuestionnaireAction,
  confirmQuestionnaireAction,
  submitQuestionnaireAction,
  type SurveyState,
} from "@/features/questionnaire/actions";
import { LEVEL_LABELS } from "@/features/questionnaire/labels";
import type { QuestionnaireAnalysis, QuestionnaireLevel } from "@/types/interview";

const initial: SurveyState = {};

export function SurveyForm() {
  const [state, action, pending] = useActionState(submitQuestionnaireAction, initial);
  const keyRef = useRef<string | null>(null);
  const values = state.values;

  // One key per form instance: resending the same answers after a network error never stores a second survey.
  function send(formData: FormData) {
    keyRef.current ??= crypto.randomUUID();
    formData.set("requestKey", keyRef.current);
    action(formData);
  }

  return (
    <form action={send} className="panel max-w-2xl space-y-5 p-6">
      <FormErrors errors={state.errors} />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="level" className="field-label">Trình độ hiện tại</label>
          <select id="level" name="level" required className="field" defaultValue={values?.level || "STUDENT"} disabled={pending}>
            {(Object.keys(LEVEL_LABELS) as QuestionnaireLevel[]).map((level) => (
              <option key={level} value={level}>{LEVEL_LABELS[level]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="yearsExperience" className="field-label">Số năm kinh nghiệm</label>
          <input id="yearsExperience" name="yearsExperience" type="number" inputMode="decimal" min={0} max={40} step={0.5} required className="field" defaultValue={values?.yearsExperience ?? "0"} disabled={pending} />
          <p className="field-hint">Từ 0 đến 40. Sinh viên chưa đi làm nhập 0.</p>
        </div>
      </div>

      <div>
        <label htmlFor="languages" className="field-label">Ngôn ngữ lập trình bạn dùng</label>
        <input id="languages" name="languages" type="text" required className="field" placeholder="TypeScript, Go, Python" defaultValue={values?.languages ?? ""} disabled={pending} />
        <p className="field-hint">Ngăn cách bằng dấu phẩy, tối đa 10 ngôn ngữ.</p>
      </div>

      <div>
        <label htmlFor="strengths" className="field-label">Điểm mạnh của bạn</label>
        <textarea id="strengths" name="strengths" className="field min-h-24" maxLength={1000} defaultValue={values?.strengths ?? ""} disabled={pending} />
        <p className="field-hint">Ví dụ: đã làm dự án nào, giỏi mảng nào. Tối đa 1000 ký tự.</p>
      </div>

      <div>
        <label htmlFor="goals" className="field-label">Mục tiêu khi luyện phỏng vấn</label>
        <textarea id="goals" name="goals" className="field min-h-24" maxLength={1000} defaultValue={values?.goals ?? ""} disabled={pending} />
        <p className="field-hint">Ví dụ: vị trí hoặc công ty bạn muốn ứng tuyển. Tối đa 1000 ký tự.</p>
      </div>

      <div className="sm:max-w-xs">
        <label htmlFor="weeklyHours" className="field-label">Số giờ luyện tập mỗi tuần</label>
        <input id="weeklyHours" name="weeklyHours" type="number" inputMode="numeric" min={1} max={80} step={1} required className="field" defaultValue={values?.weeklyHours ?? "5"} disabled={pending} />
      </div>

      <label className="flex items-start gap-3 text-sm leading-6">
        <input type="checkbox" name="consent" required className="mt-1 size-4 accent-[var(--link)]" defaultChecked={values?.consent === "on"} disabled={pending} />
        <span>Tôi đồng ý để TechMock AI gửi các câu trả lời trong phiếu này tới dịch vụ AI nhằm tạo tóm tắt hồ sơ và gợi ý câu hỏi phỏng vấn.</span>
      </label>

      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Đang gửi và phân tích..." : "Gửi phiếu và phân tích"}
      </button>
    </form>
  );
}

export function ConfirmSurveyForm({ id, analysis }: { id: string; analysis: QuestionnaireAnalysis }) {
  const [state, action, pending] = useActionState(confirmQuestionnaireAction, initial);
  const values = state.values;

  return (
    <form action={action} className="panel space-y-5 p-5">
      <input type="hidden" name="id" value={id} />
      <FormErrors errors={state.errors} />
      {state.message && <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">{state.message}</p>}
      <p className="text-sm text-muted-foreground">AI có thể hiểu sai. Hãy sửa lại cho đúng rồi xác nhận; chỉ dữ liệu bạn xác nhận mới được dùng để cá nhân hóa câu hỏi.</p>
      <div>
        <label htmlFor="summary" className="field-label">Tóm tắt</label>
        <textarea id="summary" name="summary" className="field min-h-24" defaultValue={values?.summary ?? analysis.summary} maxLength={2000} disabled={pending} />
      </div>
      <div>
        <label htmlFor="skills" className="field-label">Kỹ năng (mỗi dòng một kỹ năng)</label>
        <textarea id="skills" name="skills" className="field min-h-24" defaultValue={values?.skills ?? analysis.skills.join("\n")} disabled={pending} />
      </div>
      <div>
        <label htmlFor="interviewFocus" className="field-label">Nên tập trung hỏi về (mỗi dòng một mục)</label>
        <textarea id="interviewFocus" name="interviewFocus" className="field" defaultValue={values?.interviewFocus ?? analysis.interviewFocus.join("\n")} disabled={pending} />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Đang lưu..." : "Xác nhận phiếu khảo sát"}
      </button>
    </form>
  );
}

export function RetrySurveyForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(analyzeQuestionnaireAction, initial);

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
