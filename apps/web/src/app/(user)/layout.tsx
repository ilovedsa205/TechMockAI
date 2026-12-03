import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";

const groups = [
  {
    items: [
      { label: "Ngân hàng bài toán", href: "/problems" },
      { label: "Phỏng vấn", href: "/interview" },
      { label: "CV", href: "/cv" },
      { label: "Trợ lý", href: "/assistant" },
      { label: "Thống kê", href: "/stats" },
      { label: "Phản hồi", href: "/feedback" },
      { label: "Gói dịch vụ", href: "/subscription" },
      { label: "Hồ sơ", href: "/profile" },
    ],
  },
];

async function UserShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser("USER");

  return (
    <AppShell user={user} groups={groups} variant="top">
      {children}
    </AppShell>
  );
}

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" className="min-h-screen bg-background p-8">
          <div className="skeleton h-8 w-64" />
        </div>
      }
    >
      <UserShell>{children}</UserShell>
    </Suspense>
  );
}
