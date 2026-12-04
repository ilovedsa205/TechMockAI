import { ClipboardList, Layers, UsersRound } from "lucide-react";
import Link from "next/link";

import { AccountSummary } from "@/components/app/account-summary";
import { PageHeader } from "@/components/app/page-header";
import { AdminProfileForm } from "@/features/admin/admin-profile-form";
import { ChangePasswordForm } from "@/features/auth/change-password-form";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Tài khoản của tôi" };

const shortcuts = [
  { href: "/admin/users", title: "Tài khoản người dùng", detail: "Kiểm soát quyền truy cập và cấp gói.", icon: UsersRound },
  { href: "/admin/catalog", title: "Quản lý danh mục", detail: "Quản lý chủ đề và vị trí ứng tuyển.", icon: Layers },
  { href: "/admin/feedback", title: "Phản hồi", detail: "Xem và xử lý phản hồi của người dùng.", icon: ClipboardList },
];

export default async function AdminAccountPage() {
  const account = await requireUser("ADMIN");

  return (
    <div className="max-w-5xl">
      <PageHeader title="Tài khoản của tôi" description="Xem và sửa thông tin cá nhân, đổi mật khẩu của chính bạn." />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="min-w-0 space-y-5">
          <AccountSummary fullName={account.fullName} email={account.email} role={account.role} />
          <AdminProfileForm fullName={account.fullName} email={account.email} />
          <ChangePasswordForm />
        </div>
        <section className="panel px-5 py-4" aria-labelledby="account-tools">
          <h2 id="account-tools" className="font-semibold">Công cụ quản trị</h2>
          <ul className="mt-2 divide-y divide-border">
            {shortcuts.map(({ href, title, detail, icon: Icon }) => (
              <li key={href}>
                <Link href={href} className="-mx-2 flex items-start gap-3 rounded-md px-2 py-3 hover:bg-brand-soft/45 focus-visible:outline-2 focus-visible:outline-ring">
                  <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{title}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
