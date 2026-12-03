"use client";

import { useActionState } from "react";

import { changePasswordAction, type FormState } from "@/features/auth/actions";
import { FormErrors } from "@/features/auth/form-errors";
import { PasswordInput } from "@/features/auth/password-input";

const initialState: FormState = {};

/** Shared by the user profile and the admin account page. The result sits under the button, so nothing above it moves. */
export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initialState);

  return (
    <form action={action} className="panel p-4" aria-labelledby="change-password-heading">
      <h2 id="change-password-heading" className="font-semibold">Đổi mật khẩu</h2>
      <p className="mt-1 text-sm text-muted-foreground">Nhập mật khẩu hiện tại để xác nhận. Sau khi đổi, các thiết bị khác sẽ bị đăng xuất.</p>

      <fieldset disabled={pending} className="mt-3 space-y-3 disabled:opacity-70">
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

      <button type="submit" disabled={pending} className="btn btn-primary mt-4">
        {pending ? "Đang lưu..." : "Đổi mật khẩu"}
      </button>

      <div className="mt-3 empty:hidden" aria-live="polite">
        <FormErrors errors={state.errors} />
        {state.notice && !state.errors && (
          <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">{state.notice}</p>
        )}
      </div>
    </form>
  );
}
