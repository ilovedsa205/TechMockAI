"use client";

import { useActionState } from "react";

import { forgotPasswordAction, type FormState } from "@/features/auth/actions";
import { FormErrors } from "@/features/auth/form-errors";

const initialState: FormState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <FormErrors errors={state.errors} />

      {state.notice && (
        <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">{state.notice}</p>
      )}

      <div>
        <label htmlFor="email" className="field-label">Email đã đăng ký</label>
        <input id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required className="field" />
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Đang gửi..." : "Gửi mã xác nhận"}
      </button>
    </form>
  );
}
