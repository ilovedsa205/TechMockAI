"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";

import { loginAction, type FormState } from "@/features/auth/actions";
import { FormErrors } from "@/features/auth/form-errors";
import { PasswordInput } from "@/features/auth/password-input";

const initialState: FormState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const params = useSearchParams();
  const verified = params.get("verified") === "1";
  const closed = params.get("closed") === "1";
  const reset = params.get("reset") === "1";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      {(verified || reset || closed) && !state.errors && (
        <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">
          {closed ? "Tài khoản đã được đóng. Cảm ơn bạn đã sử dụng TechMock AI." : reset ? "Đã đặt lại mật khẩu. Vui lòng đăng nhập bằng mật khẩu mới." : "Đã xác minh email. Vui lòng đăng nhập."}
        </p>
      )}

      <FormErrors errors={state.errors} />

      <div>
        <label htmlFor="email" className="field-label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required className="field" />
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-4">
          <label htmlFor="password" className="text-sm font-medium text-foreground">Mật khẩu</label>
          <Link href="/forgot-password" className="link text-sm">Quên mật khẩu?</Link>
        </div>
        <PasswordInput name="password" autoComplete="current-password" />
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>
    </form>
  );
}
