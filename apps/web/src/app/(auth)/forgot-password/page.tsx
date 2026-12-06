import Link from "next/link";
import { Suspense } from "react";

import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";
import { GoogleNotice, GoogleResetButton } from "@/features/auth/google-sign-in";

export const metadata = { title: "Quên mật khẩu" };

type Query = Promise<{ google?: string | string[] }>;

async function ResetNotice({ query }: { query: Query }) {
  return <GoogleNotice result={(await query).google} />;
}

export default function ForgotPasswordPage({ searchParams }: { searchParams: Query }) {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">Quên mật khẩu</h1>
      <p className="mt-2 text-sm text-muted-foreground">Xác nhận bạn là chủ tài khoản bằng Google, hoặc nhập email đã đăng ký để nhận mã xác nhận 6 số có hiệu lực 10 phút.</p>

      <div className="mt-8">
        <Suspense>
          <ResetNotice query={searchParams} />
          <GoogleResetButton />
          <ForgotPasswordForm />
        </Suspense>
      </div>

      <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
        Nhớ mật khẩu rồi? <Link href="/login" className="link">Đăng nhập</Link>
      </p>
    </div>
  );
}
