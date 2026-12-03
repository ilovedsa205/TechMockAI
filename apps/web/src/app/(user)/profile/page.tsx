import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AccountSummary } from "@/components/app/account-summary";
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

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ google?: string | string[] }> }) {
  await requireUser("USER");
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

  return (
    <>
      <PageHeader title="Hồ sơ cá nhân" description="Xem thông tin tài khoản, gói phỏng vấn và cập nhật hồ sơ ứng tuyển." />
      <div className="grid max-w-5xl items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="min-w-0 space-y-5">
          <AccountSummary fullName={profile.fullName} email={profile.account.email} role="USER" createdAt={profile.account.createdAt} />
          <ProfileForm profile={profile} positions={positions} />
          <ChangePasswordForm />
          <CloseAccountForm email={profile.account.email} hasPassword={profile.account.hasPassword} />
        </div>
        <div className="min-w-0 space-y-5">
          <Suspense fallback={<div className="skeleton h-40 rounded-xl" aria-label="Đang tải gói phỏng vấn" aria-busy="true" />}>
            <AccountPlan />
          </Suspense>
          <GoogleNotice result={(await searchParams).google} linking />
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
        </div>
      </div>
    </>
  );
}
