import { Check, X } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { redirectIfSignedIn } from "@/lib/auth";

async function SignedInGuard() {
  await redirectIfSignedIn();

  return null;
}

const highlights = [
  "Câu hỏi thảo luận và bài lập trình lấy từ ngân hàng đề có đáp án tham chiếu.",
  "Mã chạy trong container cách ly, chấm bằng Test Case mẫu và Test Case ẩn.",
  "Báo cáo theo rubric trên thang 100, kèm đề xuất tối ưu mã.",
];

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Suspense>
        <SignedInGuard />
      </Suspense>

      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex">
        <div aria-hidden="true" className="absolute inset-0 [background-image:radial-gradient(oklch(1_0_0/0.09)_1px,transparent_1px)] [background-size:22px_22px]" />
        <Link href="/" className="brand relative w-fit">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-foreground text-sm font-bold text-primary">T</span>
          TechMock AI
        </Link>
        <div className="relative max-w-md">
          <p className="text-3xl font-semibold leading-tight tracking-tight">Luyện phỏng vấn kỹ thuật như thật, bằng tiếng Việt.</p>
          <ul className="mt-8 space-y-4">
            {highlights.map((item) => (
              <li key={item} className="flex gap-3 text-sm leading-6 text-primary-foreground/80">
                <Check className="mt-1 size-4 shrink-0 text-primary-foreground" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-primary-foreground/60">Đồ án CDIO SE447 G, Trường Đại học Duy Tân.</p>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex h-16 items-center justify-between px-4 sm:px-8">
          <Link href="/" className="brand lg:invisible">
            <span className="brand-mark">T</span>
            TechMock AI
          </Link>
          <Link href="/" className="btn btn-secondary btn-sm" aria-label="Thoát, về trang chủ">
            <X className="size-4" aria-hidden="true" />
            Thoát
          </Link>
        </header>

        <div className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:pt-12 lg:items-center lg:pt-0">{children}</div>
      </div>
    </main>
  );
}
