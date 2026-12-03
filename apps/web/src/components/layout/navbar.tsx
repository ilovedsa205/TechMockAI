import Link from "next/link";
import { Suspense } from "react";

import { MobileMenu } from "@/components/layout/mobile-menu";
import { getOptionalUser, homeFor } from "@/lib/auth";

const navItems = [
  { label: "Cách hoạt động", href: "/#how-it-works" },
  { label: "Chấm điểm", href: "/#rubric" },
  { label: "Chủ đề mẫu", href: "/topics" },
  { label: "Bảng giá", href: "/#pricing" },
];

const visitorLinks = [
  { label: "Đăng nhập", href: "/login" },
  { label: "Đăng ký", href: "/register" },
];

function VisitorActions() {
  return (
    <>
      <Link href="/login" className="btn btn-quiet btn-sm">Đăng nhập</Link>
      <Link href="/register" className="btn btn-primary btn-sm">Đăng ký</Link>
      <MobileMenu items={[...navItems, ...visitorLinks]} />
    </>
  );
}

/** A signed-in visitor gets a way back into the app instead of login buttons. */
async function Actions() {
  const user = await getOptionalUser();

  if (!user) {
    return <VisitorActions />;
  }

  const home = homeFor(user.role);
  const label = user.role === "ADMIN" ? "Vào trang quản trị" : "Vào ứng dụng";

  return (
    <>
      <span className="hidden max-w-40 truncate text-sm text-muted-foreground sm:inline">{user.fullName || user.email}</span>
      <Link href={home} className="btn btn-primary btn-sm">{label}</Link>
      <MobileMenu items={[...navItems, { label, href: home }]} />
    </>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link href="/" className="brand">
          <span className="brand-mark">T</span>
          TechMock AI
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Suspense fallback={<span aria-hidden="true" className="skeleton h-8 w-28" />}>
            <Actions />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
