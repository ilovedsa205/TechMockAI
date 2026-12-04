"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import type { FormState } from "@/features/admin/shared/format";

import { createDraftAction, createRubricAction, deleteDraftAction, setRubricStatusAction } from "./actions";

export function CreateRubricForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createRubricAction, {});
  const [code, setCode] = useState("");
  const [name, setName] = useState("");

  return (
    <form action={action} className="panel max-w-2xl space-y-4 p-4">
      <FormErrors errors={state.errors} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rubric-code" className="field-label">Mã rubric</label>
          <input id="rubric-code" name="code" required maxLength={60} value={code} onChange={(event) => setCode(event.target.value)} className="field" placeholder="technical-interview" />
          <p className="field-hint">Chữ, số, gạch ngang hoặc gạch dưới. Không đổi được sau khi tạo.</p>
        </div>
        <div>
          <label htmlFor="rubric-name" className="field-label">Tên rubric</label>
          <input id="rubric-name" name="name" required maxLength={150} value={name} onChange={(event) => setName(event.target.value)} className="field" />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">Hệ thống tạo sẵn bản nháp phiên bản 1 để bạn thêm tiêu chí.</p>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "Đang tạo..." : "Tạo rubric và bản nháp"}</button>
        <Link href="/admin/rubrics" className="btn btn-quiet">Hủy</Link>
      </div>
    </form>
  );
}

export function NewDraftForm({ rubricId, label }: { rubricId: string; label: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createDraftAction, {});

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="rubricId" value={rubricId} />
      <FormErrors errors={state.errors} />
      <button type="submit" disabled={pending} className="btn btn-secondary btn-sm">{pending ? "Đang tạo..." : label}</button>
    </form>
  );
}

export function DeleteDraftForm({ versionId }: { versionId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteDraftAction, {});

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="versionId" value={versionId} />
      <FormErrors errors={state.errors} />
      <label className="flex max-w-sm items-start gap-2 text-sm leading-5 text-muted-foreground">
        <input type="checkbox" name="confirmed" value="yes" required disabled={pending} className="mt-0.5 size-4 shrink-0 accent-primary" />
        <span>Xác nhận hủy bản nháp này. Các tiêu chí đang soạn sẽ mất; bản đã công bố không bị ảnh hưởng.</span>
      </label>
      <button type="submit" disabled={pending} className="btn btn-danger btn-sm">{pending ? "Đang hủy..." : "Hủy bản nháp"}</button>
    </form>
  );
}

export function RubricStatusForm({ id, isActive }: { id: string; isActive: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setRubricStatusAction, {});

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="isActive" value={isActive ? "false" : "true"} />
      <FormErrors errors={state.errors} />
      {state.message && <p role="status" className="text-sm text-success">{state.message}</p>}
      {isActive && (
        <label className="flex items-start gap-2 text-sm leading-5 text-muted-foreground">
          <input type="checkbox" name="confirmed" value="yes" required disabled={pending} className="mt-0.5 size-4 shrink-0 accent-primary" />
          <span>Xác nhận ngừng dùng: không gắn rubric này cho phiên mới, lịch sử được giữ.</span>
        </label>
      )}
      <button type="submit" disabled={pending} className={`btn btn-sm ${isActive ? "btn-danger" : "btn-secondary"}`}>
        {pending ? "Đang cập nhật..." : isActive ? "Ngừng dùng rubric" : "Bật lại rubric"}
      </button>
    </form>
  );
}
