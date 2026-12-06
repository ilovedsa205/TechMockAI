"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";

import type { FormState } from "@/features/auth/actions";
import { FormErrors } from "@/features/auth/form-errors";
import { createSessionAction } from "@/features/interview/actions";
import { difficultyLabels } from "@/features/coding/difficulty-badge";
import type { Difficulty, Option } from "@/types/api";
import type { EntitlementSummary } from "@/types/interview";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

const DURATIONS = [10, 15, 30, 45, 60, 90, 120];
const initialState: FormState = {};

export function NewSessionForm({
  entitlement,
  topics,
  positions,
  resumes,
  surveys,
  defaultPositionId,
}: {
  entitlement: EntitlementSummary | null;
  topics: Option[];
  positions: Option[];
  resumes: { confirmationId: string; label: string }[];
  surveys: { confirmationId: string; label: string }[];
  defaultPositionId: string;
}) {
  const [state, action, pending] = useActionState(createSessionAction, initialState);
  const values = state.values;
  const formRef = useRef<HTMLFormElement>(null);
  const exhausted = entitlement === null || (entitlement.remaining !== null && entitlement.remaining === 0);

  // Fills EASY, 30 minutes, the profile position and the first topic; the user can still change every field.
  function useDefaults() {
    const form = formRef.current;

    if (!form) return;

    const set = (name: string, value: string) => {
      const field = form.elements.namedItem(name);

      if (field instanceof HTMLSelectElement) field.value = value;
    };

    set("positionId", defaultPositionId || positions[0]?.id || "");
    set("topicId", topics[0]?.id ?? "");
    set("difficulty", "EASY");
    set("durationMinutes", "30");
    set("personalization", "");
  }

  return (
    <form ref={formRef} action={action} className="panel max-w-2xl space-y-5 p-6">
      <FormErrors errors={state.errors} />

      <div className="rounded-md border border-border bg-muted/40 px-4 py-3 text-sm" aria-live="polite">
        {entitlement === null ? (
          <p>Tài khoản chưa có gói phỏng vấn còn hiệu lực nên chưa tạo được phiên. Hãy liên hệ quản trị viên để được cấp gói.</p>
        ) : (
          <p>
            Gói <strong>{entitlement.planName}</strong>
            {entitlement.endsAt ? <>, hết hạn {dateFormat.format(new Date(entitlement.endsAt))}</> : <>, không giới hạn thời gian</>}
            {". "}
            {entitlement.remaining === null ? "Số lượt phỏng vấn không giới hạn." : entitlement.remaining === 0 ? "Bạn đã dùng hết lượt phỏng vấn của gói này." : `Còn ${entitlement.remaining} lượt phỏng vấn.`}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="positionId" className="field-label">Vị trí ứng tuyển</label>
        <select id="positionId" name="positionId" required className="field" defaultValue={values?.positionId ?? defaultPositionId}>
          <option value="" disabled>Chọn vị trí</option>
          {positions.map((position) => (
            <option key={position.id} value={position.id}>{position.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="topicId" className="field-label">Chủ đề</label>
        <select id="topicId" name="topicId" required className="field" defaultValue={values?.topicId ?? ""}>
          <option value="" disabled>Chọn chủ đề</option>
          {topics.map((topic) => (
            <option key={topic.id} value={topic.id}>{topic.name}</option>
          ))}
        </select>
        <p className="field-hint">Chỉ hiện chủ đề đang có bài toán.</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="difficulty" className="field-label">Độ khó</label>
          <select id="difficulty" name="difficulty" required className="field" defaultValue={values?.difficulty ?? "EASY"}>
            {(Object.keys(difficultyLabels) as Difficulty[]).map((level) => (
              <option key={level} value={level}>{difficultyLabels[level]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="durationMinutes" className="field-label">Thời lượng</label>
          <select id="durationMinutes" name="durationMinutes" required className="field" defaultValue={values?.durationMinutes ?? "30"}>
            {DURATIONS.map((minutes) => (
              <option key={minutes} value={minutes}>{minutes} phút</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="personalization" className="field-label">Cá nhân hóa (không bắt buộc)</label>
        <select id="personalization" name="personalization" className="field" defaultValue={values?.personalization ?? ""}>
          <option value="">Không cá nhân hóa</option>
          {resumes.length > 0 && (
            <optgroup label="Theo CV">
              {resumes.map((resume) => (
                <option key={resume.confirmationId} value={`cv:${resume.confirmationId}`}>{resume.label}</option>
              ))}
            </optgroup>
          )}
          {surveys.length > 0 && (
            <optgroup label="Theo phiếu khảo sát">
              {surveys.map((survey) => (
                <option key={survey.confirmationId} value={`survey:${survey.confirmationId}`}>{survey.label}</option>
              ))}
            </optgroup>
          )}
        </select>
        <p className="field-hint">
          {resumes.length === 0 && surveys.length === 0 ? (
            <>
              Bạn chưa có CV hoặc phiếu khảo sát đã xác nhận. <Link href="/cv" className="link">Tải và xác nhận CV</Link> hoặc <Link href="/survey" className="link">điền phiếu khảo sát</Link>.
            </>
          ) : (
            "Mỗi phiên dùng một nguồn. Chỉ dữ liệu bạn đã xem lại và xác nhận được dùng để cá nhân hóa câu hỏi."
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-secondary" onClick={useDefaults} disabled={pending}>
          Dùng cấu hình mặc định
        </button>
        <button type="submit" className="btn btn-primary" disabled={pending || exhausted}>
          {pending ? "Đang tạo phiên..." : "Tạo phiên phỏng vấn"}
        </button>
        <Link href="/interview" className="btn btn-quiet">Hủy</Link>
      </div>
      <p className="field-hint">Tạo phiên chưa tính giờ và chưa trừ lượt. Bạn xem lại cấu hình rồi mới bắt đầu.</p>
    </form>
  );
}
