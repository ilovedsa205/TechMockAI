import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";

const groups = [
  { items: [
    { label: "Tổng quan", href: "/admin/dashboard" },
    { label: "Tài khoản của tôi", href: "/admin/account" },
  ] },
  {
    heading: "Người dùng",
    items: [
      { label: "Tài khoản người dùng", href: "/admin/users" },
      { label: "Phản hồi", href: "/admin/feedback" },
    ],
  },
  {
    heading: "Nội dung",
    items: [
      { label: "Danh mục", href: "/admin/catalog" },
      { label: "Bài toán", href: "/admin/problems" },
      { label: "Sinh nội dung bằng AI", href: "/admin/ai-drafts" },
    ],
  },
  {
    heading: "Cấu hình",
    items: [
      { label: "Prompt", href: "/admin/prompts" },
      { label: "Rubric", href: "/admin/rubrics" },
      { label: "Gói dịch vụ", href: "/admin/plans" },
      { label: "Đơn mua gói", href: "/admin/orders" },
    ],
  },
];

async function AdminShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser("ADMIN");

  return (
    <AppShell user={user} groups={groups} variant="side">
      {children}
    </AppShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-workspace">
      <Suspense
        fallback={
          <div aria-busy="true" className="min-h-screen bg-background p-8">
            <div className="skeleton h-8 w-64" />
          </div>
        }
      >
        <AdminShell>{children}</AdminShell>
      </Suspense>
    </div>
  );
}
