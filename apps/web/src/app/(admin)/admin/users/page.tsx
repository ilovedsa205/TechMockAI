import { Search, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState, ErrorState } from "@/components/app/states";
import type { AdminPlan } from "@/features/admin/plans/types";
import { UsersTable } from "@/features/admin/users-table";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { AdminUser, Page } from "@/types/api";

export const metadata: Metadata = { title: "Quản lý tài khoản" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const q = first(params.q);
  const rawStatus = first(params.status);
  const status = rawStatus === "ACTIVE" || rawStatus === "LOCKED" || rawStatus === "CLOSED" ? rawStatus : "";
  const requestedPage = Number(first(params.page));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const query = new URLSearchParams({ page: String(page), pageSize: "20" });
  if (q) query.set("q", q);
  if (status) query.set("status", status);
  const pageHref = (target: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(target));
    next.delete("pageSize");
    return `/admin/users?${next}`;
  };
  let result: Page<AdminUser> | undefined;
  let plans: AdminPlan[] = [];
  let error: string | undefined;
  try {
    [result, plans] = await Promise.all([
      api<Page<AdminUser>>(`/admin/users?${query}`, { auth: true }),
      api<AdminPlan[]>("/admin/plans", { auth: true }).catch(() => [] as AdminPlan[]),
    ]);
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 401) redirect("/login");
    error = caught instanceof ApiError ? caught.messages.join(" ") : "Không thể tải danh sách người dùng.";
  }
  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  if (result && result.page > totalPages) redirect(pageHref(totalPages));

  return (
    <>
      <header className="mb-6 flex items-center gap-4 rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <UsersRound aria-hidden="true" className="size-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Quản lý tài khoản</h1>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Tìm người dùng, kiểm soát quyền truy cập và cấp gói dịch vụ. Quản trị viên không xem hay đặt lại mật khẩu của người dùng; người dùng tự đổi hoặc dùng Quên mật khẩu.</p>
        </div>
      </header>
      <form action="/admin/users" className="panel mb-6 flex flex-wrap items-end gap-3 p-4" aria-label="Lọc tài khoản">
        <div className="min-w-0 basis-full sm:basis-56 sm:flex-1">
          <label htmlFor="user-search" className="field-label">Tên hoặc email</label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
            <input key={q} id="user-search" name="q" type="search" defaultValue={q} maxLength={200} placeholder="Tìm theo tên hoặc email" className="field pl-9" />
          </div>
        </div>
        <div className="w-52">
          <label htmlFor="user-status" className="field-label">Trạng thái</label>
          <select key={status} id="user-status" name="status" defaultValue={status} className="field">
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="LOCKED">Đã khóa</option>
            <option value="CLOSED">Đã đóng</option>
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="btn btn-secondary">Áp dụng</button>
          {(q || status) && <Link href="/admin/users" scroll={false} className="link text-sm">Xóa bộ lọc</Link>}
        </div>
      </form>
      {error ? (
        <ErrorState message={error} />
      ) : result && result.items.length === 0 ? (
        <EmptyState
          title="Không tìm thấy người dùng phù hợp"
          description="Thử từ khóa hoặc bộ lọc khác."
          action={(q || status) ? <Link href="/admin/users" className="btn btn-secondary">Xóa bộ lọc</Link> : undefined}
        />
      ) : result ? (
        <>
          <UsersTable users={result.items} total={result.total} plans={plans.filter((plan) => plan.isActive).map(({ id, name }) => ({ id, name }))} />
          <nav aria-label="Phân trang người dùng" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <p className="num">Trang {result.page} trên {totalPages}, tổng {result.total} người dùng</p>
            <div className="flex gap-2">
              {result.page > 1 && <Link href={pageHref(result.page - 1)} className="btn btn-secondary btn-sm">Trang trước</Link>}
              {result.page < totalPages && <Link href={pageHref(result.page + 1)} className="btn btn-secondary btn-sm">Trang sau</Link>}
            </div>
          </nav>
        </>
      ) : null}
    </>
  );
}
