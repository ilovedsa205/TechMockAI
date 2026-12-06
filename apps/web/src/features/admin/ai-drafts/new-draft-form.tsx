"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import { difficultyLabel, type FormState } from "@/features/admin/shared/format";

import { createDraftAction } from "./actions";
import type { DraftKind, Option, ProblemOption } from "./types";

export type DraftFormValues = {
  kind: DraftKind;
  topicId: string;
  jobPositionId: string;
  difficulty: string;
  problemId: string;
  constraints: string;
  request: string;
};

export function NewDraftForm({
  topics,
  positions,
  problems,
  initial,
}: {
  topics: Option[];
  positions: Option[];
  problems: ProblemOption[];
  initial: DraftFormValues;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createDraftAction, {});
  const [values, setValues] = useState(initial);
  // One key per form instance: a repeated submit of the same request never calls the AI twice.
  const [requestKey] = useState(() => crypto.randomUUID());

  function set<K extends keyof DraftFormValues>(key: K, value: DraftFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  const problemMode = values.kind === "PROBLEM";

  return (
    <form action={action} className="panel max-w-3xl space-y-5 p-5" aria-busy={pending}>
      <input type="hidden" name="requestKey" value={requestKey} suppressHydrationWarning />
      <FormErrors errors={state.errors} />

      <fieldset>
        <legend className="field-label">Loại nội dung</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="kind" value="PROBLEM" checked={problemMode} onChange={() => set("kind", "PROBLEM")} className="size-4 accent-primary" />
            Đề bài mới kèm Test Case
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="kind" value="TESTCASES" checked={!problemMode} onChange={() => set("kind", "TESTCASES")} className="size-4 accent-primary" />
            Thêm Test Case cho bài đã có
          </label>
        </div>
      </fieldset>

      {problemMode ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="draft-topic" className="field-label">Chủ đề</label>
            <select id="draft-topic" name="topicId" required value={values.topicId} onChange={(event) => set("topicId", event.target.value)} className="field">
              <option value="">Chọn chủ đề</option>
              {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="draft-position" className="field-label">Vị trí</label>
            <select id="draft-position" name="jobPositionId" required value={values.jobPositionId} onChange={(event) => set("jobPositionId", event.target.value)} className="field">
              <option value="">Chọn vị trí</option>
              {positions.map((position) => <option key={position.id} value={position.id}>{position.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="draft-difficulty" className="field-label">Độ khó</label>
            <select id="draft-difficulty" name="difficulty" value={values.difficulty} onChange={(event) => set("difficulty", event.target.value)} className="field">
              {Object.entries(difficultyLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>
      ) : (
        <div>
          <label htmlFor="draft-problem" className="field-label">Bài toán nhận thêm Test Case</label>
          <select id="draft-problem" name="problemId" required value={values.problemId} onChange={(event) => set("problemId", event.target.value)} className="field">
            <option value="">Chọn bài toán</option>
            {problems.map((problem) => <option key={problem.id} value={problem.id}>{problem.title}</option>)}
          </select>
          <p className="field-hint">Chủ đề, vị trí và độ khó lấy từ bài toán đã chọn. Test Case được thêm vào cuối sau khi bạn duyệt.</p>
        </div>
      )}

      <div>
        <label htmlFor="draft-constraints" className="field-label">Ràng buộc</label>
        <textarea id="draft-constraints" name="constraints" rows={3} maxLength={5000} value={values.constraints} onChange={(event) => set("constraints", event.target.value)} className="field" placeholder="Ví dụ: chỉ dùng mảng, n tối đa 100000" />
      </div>
      <div>
        <label htmlFor="draft-request" className="field-label">Yêu cầu thêm</label>
        <textarea id="draft-request" name="request" rows={3} maxLength={5000} value={values.request} onChange={(event) => set("request", event.target.value)} className="field" placeholder="Mô tả bằng lời điều bạn muốn AI tập trung vào" />
        <p className="field-hint">Chỉ gửi chủ đề, vị trí, độ khó, ràng buộc và yêu cầu này cho AI. Không gửi dữ liệu cá nhân của người dùng.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || !requestKey} className="btn btn-primary">
          {pending ? "AI đang sinh bản nháp..." : "Sinh bản nháp"}
        </button>
        <Link href="/admin/ai-drafts" className="btn btn-quiet">Hủy</Link>
        {pending && <p role="status" className="text-sm text-muted-foreground">Việc này có thể mất tới một phút. Đừng đóng trang.</p>}
      </div>
    </form>
  );
}
