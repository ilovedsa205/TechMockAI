import Link from "next/link";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/features/auth/reset-password-form";

export const metadata = { title: "Đặt lại mật khẩu" };

type Query = Promise<{ email?: string | string[] }>;

async function ResetForm({ query }: { query: Query }) {
  const { email } = await query;

  return <ResetPasswordForm defaultEmail={typeof email === "string" ? email.slice(0, 254) : ""} />;
}

export default function ResetPasswordPage({ searchParams }: { searchParams: Query }) {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">Đặt lại mật khẩu</h1>
      <p className="mt-2 text-sm text-muted-foreground">Nhập mã xác nhận trong email và chọn mật khẩu mới. Sau khi đổi, mọi phiên đăng nhập cũ sẽ bị đăng xuất.</p>

      <div className="mt-8">
        <Suspense>
          <ResetForm query={searchParams} />
        </Suspense>
      </div>

      <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
        <Link href="/login" className="link">Quay lại đăng nhập</Link>
      </p>
    </div>
  );
}
