"use client";

import { useActionState } from "react";

import { changePasswordAction, type FormState } from "@/features/auth/actions";
import { FormErrors } from "@/features/auth/form-errors";
import { PasswordInput } from "@/features/auth/password-input";

const initialState: FormState = {};

/** Shared by the user profile and the admin account page. The result slot has a fixed height so the page does not jump. */
export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initialState);

  return (
    <form action={action} className="panel p-5" aria-labelledby="change-password-heading">
      <h2 id="change-password-heading" className="font-semibold">Đổi mật khẩu</h2>
      <p className="mt-1 text-sm text-muted-foreground">Nhập mật khẩu hiện tại để xác nhận. Sau khi đổi, các thiết bị khác sẽ bị đăng xuất.</p>

      <fieldset disabled={pending} className="mt-4 space-y-4 disabled:opacity-70">
        <div>
          <label htmlFor="currentPassword" className="field-label">Mật khẩu hiện tại</label>
          <PasswordInput name="currentPassword" autoComplete="current-password" />
        </div>
        <div>
          <label htmlFor="password" className="field-label">Mật khẩu mới</label>
          <PasswordInput name="password" autoComplete="new-password" minLength={8} />
          <p className="field-hint">Ít nhất 8 ký tự, gồm cả chữ cái và chữ số.</p>
        </div>
        <div>
          <label htmlFor="confirmPassword" className="field-label">Nhập lại mật khẩu mới</label>
          <PasswordInput name="confirmPassword" autoComplete="new-password" minLength={8} />
        </div>
      </fieldset>

      <div className="mt-4 min-h-12" aria-live="polite">
        <FormErrors errors={state.errors} />
        {state.notice && !state.errors && (
          <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">{state.notice}</p>
        )}
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending ? "Đang lưu..." : "Đổi mật khẩu"}
      </button>
    </form>
  );
}
