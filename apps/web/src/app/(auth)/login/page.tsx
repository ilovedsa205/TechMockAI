import Link from "next/link";
import { Suspense } from "react";

import { GoogleNotice, GoogleSignIn } from "@/features/auth/google-sign-in";
import { LoginForm } from "@/features/auth/login-form";

export const metadata = { title: "Đăng nhập" };

type Query = Promise<{ google?: string | string[] }>;

async function LoginNotice({ query }: { query: Query }) {
  return <GoogleNotice result={(await query).google} />;
}

export default function LoginPage({ searchParams }: { searchParams: Query }) {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">Đăng nhập</h1>
      <p className="mt-2 text-sm text-muted-foreground">Tiếp tục các phiên luyện tập và xem báo cáo của bạn.</p>

      <div className="mt-8">
        <Suspense>
          <LoginNotice query={searchParams} />
          <GoogleSignIn />
          <LoginForm />
        </Suspense>
      </div>

      <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
        Chưa có tài khoản? <Link href="/register" className="link">Đăng ký</Link>
      </p>
    </div>
  );
}
