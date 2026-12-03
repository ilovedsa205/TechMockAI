import Link from "next/link";
import { Suspense } from "react";

import { VerifyEmailForm } from "@/features/auth/verify-email-form";

export const metadata = { title: "Xác minh email" };

type Query = Promise<{ email?: string | string[] }>;

async function VerifyForm({ query }: { query: Query }) {
  const { email } = await query;

  return <VerifyEmailForm defaultEmail={typeof email === "string" ? email.slice(0, 254) : ""} />;
}

export default function VerifyEmailPage({ searchParams }: { searchParams: Query }) {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">Xác minh email</h1>
      <p className="mt-2 text-sm text-muted-foreground">Nhập mã 6 số đã gửi tới email để kích hoạt tài khoản. Chưa xác minh thì chưa đăng nhập được.</p>

      <div className="mt-8">
        <Suspense>
          <VerifyForm query={searchParams} />
        </Suspense>
      </div>

      <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
        Sai email? <Link href="/register" className="link">Đăng ký lại</Link>
      </p>
    </div>
  );
}
