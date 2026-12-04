"use client";

import Link from "next/link";
import { useActionState } from "react";

import { verifyEmailAction, type FormState } from "@/features/auth/actions";
import { FormErrors } from "@/features/auth/form-errors";

const initialState: FormState = {};

/** The e-mail comes from the registration or login redirect, but stays editable so a typo can be fixed. */
export function VerifyEmailForm({ defaultEmail }: { defaultEmail: string }) {
  const [state, action, pending] = useActionState(verifyEmailAction, initialState);
  const notice = state.notice ?? (!state.errors && defaultEmail
    ? "Mã xác minh 6 số đã được gửi tới email của bạn. Mã có hiệu lực 30 phút; hãy kiểm tra cả thư mục spam."
    : undefined);

  return (
    <form action={action} className="space-y-4">
      {notice && !state.errors && (
        <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">{notice}</p>
      )}
      <FormErrors errors={state.errors} />

      <div>
        <label htmlFor="email" className="field-label">Email đã đăng ký</label>
        <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={state.values?.email ?? defaultEmail} className="field" />
      </div>

      <div>
        <label htmlFor="code" className="field-label">Mã xác minh (6 số)</label>
        <input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          placeholder="123456"
          defaultValue={state.values?.code}
          className="field num tracking-widest"
        />
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Đang xử lý..." : "Xác minh email"}
      </button>
      <p className="text-sm text-muted-foreground">
        Chưa nhận được mã?{" "}
        <button type="submit" name="intent" value="resend" formNoValidate disabled={pending} className="link disabled:opacity-60">
          Gửi lại mã
        </button>
      </p>
      <p className="text-sm text-muted-foreground">
        Đã xác minh rồi? <Link href="/login" className="link">Đăng nhập</Link>
      </p>
    </form>
  );
}
