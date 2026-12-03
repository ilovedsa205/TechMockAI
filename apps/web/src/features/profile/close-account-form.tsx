"use client";

import { useActionState } from "react";

import { closeAccountAction, type FormState } from "@/features/auth/actions";
import { FormErrors } from "@/features/auth/form-errors";

const initialState: FormState = {};

/** Collapsed by default so it is never hit by accident. Accounts without a password confirm by retyping the e-mail. */
export function CloseAccountForm({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const [state, action, pending] = useActionState(closeAccountAction, initialState);

  return (
    <details className="panel border-destructive/30 p-5" open={Boolean(state.errors)}>
      <summary className="cursor-pointer font-semibold text-destructive">Đóng tài khoản</summary>

      <form action={action} className="mt-4 space-y-4" aria-label="Đóng tài khoản">
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>Khi đóng tài khoản:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Bạn bị đăng xuất khỏi mọi thiết bị và không thể đăng nhập lại.</li>
            <li>Họ tên, số điện thoại, kỹ năng, vị trí mong muốn, email và các tệp CV được xóa hoặc ẩn danh.</li>
            <li>Lịch sử phỏng vấn và báo cáo được giữ nhưng không còn gắn với bạn. Bản tóm tắt CV hoặc phiếu khảo sát bạn đã xác nhận cho các phiên cũ vẫn được giữ.</li>
            <li>Không thể hoàn tác. Bạn có thể đăng ký lại bằng email này như một tài khoản mới.</li>
          </ul>
        </div>

        <FormErrors errors={state.errors} />

        <fieldset disabled={pending} className="space-y-4 disabled:opacity-70">
          {hasPassword ? (
            <div>
              <label htmlFor="closePassword" className="field-label">Nhập mật khẩu để xác nhận</label>
              <input id="closePassword" name="password" type="password" autoComplete="current-password" required className="field" />
            </div>
          ) : (
            <div>
              <label htmlFor="closeEmail" className="field-label">Nhập lại email <span className="font-medium">{email}</span> để xác nhận</label>
              <input id="closeEmail" name="confirmEmail" type="email" autoComplete="off" required className="field" />
            </div>
          )}

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="understood" value="yes" required className="mt-0.5" />
            <span>Tôi hiểu việc đóng tài khoản không thể hoàn tác.</span>
          </label>
        </fieldset>

        <button type="submit" disabled={pending} className="btn btn-danger">
          {pending ? "Đang đóng..." : "Đóng tài khoản vĩnh viễn"}
        </button>
      </form>
    </details>
  );
}
