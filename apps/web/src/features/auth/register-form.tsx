"use client";

import { useActionState } from "react";

import { registerAction, type FormState } from "@/features/auth/actions";
import { FormErrors } from "@/features/auth/form-errors";
import { PasswordInput } from "@/features/auth/password-input";

const initialState: FormState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <FormErrors errors={state.errors} />

      <div>
        <label htmlFor="fullName" className="field-label">Họ và tên</label>
        <input id="fullName" name="fullName" autoComplete="name" defaultValue={state.values?.fullName} required maxLength={150} className="field" />
      </div>

      <div>
        <label htmlFor="email" className="field-label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required className="field" />
      </div>

      <div>
        <label htmlFor="password" className="field-label">Mật khẩu</label>
        <PasswordInput name="password" autoComplete="new-password" minLength={8} />
        <p className="field-hint">Ít nhất 8 ký tự, gồm cả chữ cái và chữ số.</p>
      </div>

      <div>
        <label htmlFor="confirmPassword" className="field-label">Nhập lại mật khẩu</label>
        <PasswordInput name="confirmPassword" autoComplete="new-password" minLength={8} />
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
      </button>
    </form>
  );
}
