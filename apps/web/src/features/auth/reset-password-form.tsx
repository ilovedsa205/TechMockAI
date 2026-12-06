"use client";

import Link from "next/link";
import { useActionState, useSyncExternalStore } from "react";

import { resetPasswordAction, resetPasswordWithCodeAction, type FormState } from "@/features/auth/actions";
import { FormErrors } from "@/features/auth/form-errors";
import { PasswordInput } from "@/features/auth/password-input";

const initialState: FormState = {};

function subscribeToFragment(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

const readToken = () => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
const serverToken = () => "";

function NewPasswordFields() {
  return (
    <>
      <div>
        <label htmlFor="password" className="field-label">Mật khẩu mới</label>
        <PasswordInput name="password" autoComplete="new-password" minLength={8} />
        <p className="field-hint">Ít nhất 8 ký tự, gồm cả chữ cái và chữ số.</p>
      </div>

      <div>
        <label htmlFor="confirmPassword" className="field-label">Nhập lại mật khẩu mới</label>
        <PasswordInput name="confirmPassword" autoComplete="new-password" minLength={8} />
      </div>
    </>
  );
}

/** A one-time token in the URL fragment (Google confirmation) wins; otherwise the form asks for the e-mailed code. */
export function ResetPasswordForm({ defaultEmail }: { defaultEmail: string }) {
  const token = useSyncExternalStore(subscribeToFragment, readToken, serverToken);
  const [tokenState, tokenAction, tokenPending] = useActionState(resetPasswordAction, initialState);
  const [codeState, codeAction, codePending] = useActionState(resetPasswordWithCodeAction, initialState);

  if (token) {
    return (
      <form action={tokenAction} className="space-y-4">
        <FormErrors errors={tokenState.errors} />
        <input type="hidden" name="token" value={token} />
        <NewPasswordFields />

        <button type="submit" disabled={tokenPending} className="btn btn-primary w-full">
          {tokenPending ? "Đang lưu..." : "Đặt lại mật khẩu"}
        </button>
      </form>
    );
  }

  return (
    <form action={codeAction} className="space-y-4">
      {defaultEmail && !codeState.errors && (
        <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-sm text-success">
          Mã xác nhận 6 số đã được gửi tới email của bạn. Mã có hiệu lực 10 phút; hãy kiểm tra cả thư mục spam.
        </p>
      )}
      <FormErrors errors={codeState.errors} />

      <div>
        <label htmlFor="email" className="field-label">Email đã đăng ký</label>
        <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={codeState.values?.email ?? defaultEmail} className="field" />
      </div>

      <div>
        <label htmlFor="code" className="field-label">Mã xác nhận (6 số)</label>
        <input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          placeholder="123456"
          defaultValue={codeState.values?.code}
          className="field num tracking-widest"
        />
      </div>

      <NewPasswordFields />

      <button type="submit" disabled={codePending} className="btn btn-primary w-full">
        {codePending ? "Đang lưu..." : "Đặt lại mật khẩu"}
      </button>
      <p className="text-sm text-muted-foreground">
        Chưa nhận được mã? <Link href="/forgot-password" className="link">Gửi lại mã</Link>
      </p>
    </form>
  );
}
