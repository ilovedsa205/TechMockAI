"use client";

import { useActionState } from "react";

import { FormErrors } from "@/features/auth/form-errors";
import type { FormState } from "@/features/admin/shared/format";

import { setConfigurationStatusAction, setTemplateStatusAction } from "./actions";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

function ActiveToggle({
  action,
  id,
  isActive,
  confirmText,
  offLabel,
  onLabel,
}: {
  action: Action;
  id: string;
  isActive: boolean;
  confirmText: string;
  offLabel: string;
  onLabel: string;
}) {
  const [state, run, pending] = useActionState(action, {});

  return (
    <form action={run} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="isActive" value={isActive ? "false" : "true"} />
      <FormErrors errors={state.errors} />
      {state.message && <p role="status" className="text-sm text-success">{state.message}</p>}
      {isActive && (
        <label className="flex items-start gap-2 text-sm leading-5 text-muted-foreground">
          <input type="checkbox" name="confirmed" value="yes" required disabled={pending} className="mt-0.5 size-4 shrink-0 accent-primary" />
          <span>{confirmText}</span>
        </label>
      )}
      <button type="submit" disabled={pending} className={`btn btn-sm ${isActive ? "btn-danger" : "btn-secondary"}`}>
        {pending ? "Đang cập nhật..." : isActive ? offLabel : onLabel}
      </button>
    </form>
  );
}

export function TemplateStatusForm({ id, isActive }: { id: string; isActive: boolean }) {
  return (
    <ActiveToggle
      action={setTemplateStatusAction}
      id={id}
      isActive={isActive}
      confirmText="Xác nhận ngừng dùng mẫu. Các tác vụ AI mới sẽ không dùng mẫu này; lịch sử được giữ."
      offLabel="Ngừng dùng mẫu"
      onLabel="Bật lại mẫu"
    />
  );
}

export function ConfigurationStatusForm({ id, isActive }: { id: string; isActive: boolean }) {
  return (
    <ActiveToggle
      action={setConfigurationStatusAction}
      id={id}
      isActive={isActive}
      confirmText="Xác nhận ngừng dùng cấu hình. Không thể chọn nó cho phiên bản mới."
      offLabel="Ngừng dùng"
      onLabel="Bật lại"
    />
  );
}
