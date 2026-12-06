import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { ChangePasswordForm } from "@/features/auth/change-password-form";
import { FormErrors } from "@/features/auth/form-errors";
import { GoogleNotice } from "@/features/auth/google-sign-in";
import { AccountPlan } from "@/features/profile/account-plan";
import { CloseAccountForm } from "@/features/profile/close-account-form";
import { ProfileForm } from "@/features/profile/profile-form";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { isGoogleAuthConfigured } from "@/lib/google-auth";
import type { Option, Profile } from "@/types/api";

export const metadata: Metadata = { title: "Hồ sơ cá nhân" };

const TABS = [
  { key: "thong-tin", label: "Thông tin ứng tuyển" },
  { key: "goi", label: "Gói phỏng vấn" },
  { key: "bao-mat", label: "Bảo mật và tài khoản" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "Asia/Ho_Chi_Minh" });
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ google?: string | string[]; tab?: string | string[] }> }) {
  await requireUser("USER");
  const params = await searchParams;
  // Coming back from Google linking lands on the security section where the result is shown.
  const requested = first(params.tab);
  const active: TabKey = TABS.find((tab) => tab.key === requested)?.key ?? (params.google ? "bao-mat" : "thong-tin");
  let profile: Profile;
  let positions: Option[];
  try {
    [profile, positions] = await Promise.all([
      api<Profile>("/profile", { auth: true }),
      api<Option[]>("/public/positions"),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    return <FormErrors errors={error instanceof ApiError ? error.messages : ["Không thể tải hồ sơ. Vui lòng tải lại trang."]} />;
  }

  const name = profile.fullName.trim();

  return (
    <>
      <PageHeader title="Hồ sơ cá nhân" />

      <section aria-label="Thông tin tài khoản" className="panel mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <span aria-hidden="true" className="avatar size-10 text-base">{(name || profile.account.email).charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="wrap-break-word font-semibold tracking-tight">{name || "Chưa có tên hiển thị"}</p>
          <p className="wrap-break-word text-sm text-muted-foreground">{profile.account.email}</p>
        </div>
        <p className="text-sm text-muted-foreground">
          Tham gia <time dateTime={profile.account.createdAt}>{date.format(new Date(profile.account.createdAt))}</time>
        </p>
      </section>

      <nav aria-label="Các mục hồ sơ" className="mb-4 overflow-x-auto border-b border-border">
        <ul className="flex min-w-max gap-1">
          {TABS.map((tab) => (
            <li key={tab.key}>
              <Link
                href={`/profile?tab=${tab.key}`}
                aria-current={tab.key === active ? "page" : undefined}
                className={`-mb-px inline-flex h-10 items-center border-b-2 px-4 text-sm font-medium ${
                  tab.key === active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className={active === "bao-mat" ? "grid items-start gap-4 lg:grid-cols-2" : active === "goi" ? "space-y-4" : "max-w-2xl space-y-4"}>
        {active === "thong-tin" && <ProfileForm profile={profile} positions={positions} />}

        {active === "goi" && (
          <Suspense fallback={<div className="skeleton h-40 rounded-xl" aria-label="Đang tải gói phỏng vấn" aria-busy="true" />}>
            <AccountPlan />
          </Suspense>
        )}

        {active === "bao-mat" && (
          <>
            <div className="empty:hidden lg:col-span-2"><GoogleNotice result={params.google} linking /></div>
            <ChangePasswordForm />
            <div className="space-y-4">
            {(profile.account.googleLinked || isGoogleAuthConfigured()) && (
              <section className="panel p-5" aria-labelledby="google-account-heading">
                <h2 id="google-account-heading" className="font-semibold">Đăng nhập bằng Google</h2>
                {profile.account.googleLinked ? (
                  <p className="mt-2 text-sm text-muted-foreground">Đã liên kết với tài khoản Google của {profile.account.email}.</p>
                ) : (
                  <>
                    <p className="my-3 text-sm text-muted-foreground">Chọn tài khoản Google có địa chỉ {profile.account.email} để lần sau đăng nhập không cần mật khẩu TechMock AI.</p>
                    <a href="/auth/google/start?mode=link" className="btn btn-secondary">Liên kết tài khoản Google</a>
                  </>
                )}
              </section>
            )}
              <CloseAccountForm email={profile.account.email} hasPassword={profile.account.hasPassword} />
            </div>
          </>
        )}
      </div>
    </>
  );
}
