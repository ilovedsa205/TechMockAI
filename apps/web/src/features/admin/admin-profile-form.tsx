"use client";

import { useActionState } from "react";

import { saveAdminProfileAction, type AdminProfileState } from "@/features/admin/profile-actions";
import { FormErrors } from "@/features/auth/form-errors";

const initialState: AdminProfileState = {};

/** The result slot has a fixed height so saving never moves the page. */
export function AdminProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const [state, action, pending] = useActionState(saveAdminProfileAction, initialState);

  return (
    <form action={action} className="panel p-5" aria-labelledby="admin-profile-heading">
      <h2 id="admin-profile-heading" className="font-semibold">Thông tin cá nhân</h2>
      <p className="mt-1 text-sm text-muted-foreground">Tên này hiển thị trên thanh đầu trang và trong nhật ký xử lý của bạn.</p>

      <fieldset disabled={pending} className="mt-4 space-y-4 disabled:opacity-70">
        <div>
          <label htmlFor="adminFullName" className="field-label">Họ và tên</label>
          <input id="adminFullName" name="fullName" autoComplete="name" required maxLength={150} defaultValue={state.fullName ?? fullName} className="field" />
        </div>
        <div>
          <label htmlFor="adminEmail" className="field-label">Email đăng nhập</label>
          <input id="adminEmail" value={email} readOnly aria-describedby="adminEmailHint" className="field bg-muted/40" />
          <p id="adminEmailHint" className="field-hint">Email đăng nhập do hệ thống cấp và không đổi được ở đây.</p>
        </div>
      </fieldset>

      <div className="mt-4 min-h-12" aria-live="polite">
        <FormErrors errors={state.errors} />
        {state.saved && !state.errors && (
          <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">Đã lưu thông tin.</p>
        )}
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending ? "Đang lưu..." : "Lưu thông tin"}
      </button>
    </form>
  );
}
