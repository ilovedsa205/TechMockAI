import Link from "next/link";
import { Suspense } from "react";

import { GoogleSignIn } from "@/features/auth/google-sign-in";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata = { title: "Đăng ký" };

export default function RegisterPage() {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">Tạo tài khoản</h1>
      <p className="mt-2 text-sm text-muted-foreground">Dùng để luyện phỏng vấn, lưu lịch sử và xem tiến bộ của bạn.</p>

      <div className="mt-8">
        <Suspense><GoogleSignIn mode="register" /></Suspense>
        <RegisterForm />
      </div>

      <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
        Đã có tài khoản? <Link href="/login" className="link">Đăng nhập</Link>
      </p>
    </div>
  );
}
