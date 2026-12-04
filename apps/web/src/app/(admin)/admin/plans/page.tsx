import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import type { AdminPlan } from "@/features/admin/plans/types";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Gói dịch vụ" };

export default async function PlansPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  let plans: AdminPlan[] | undefined;
  let error: string | undefined;
  try {
    plans = await api<AdminPlan[]>("/admin/plans", { auth: true });
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 401) redirect("/login");
    error = caught instanceof ApiError ? caught.messages.join(" ") : "Không thể kết nối tới máy chủ.";
  }
  const add = <Link href="/admin/plans/new" className="btn btn-primary">Thêm gói dịch vụ</Link>;
  return (
    <>
      <PageHeader
        title="Gói dịch vụ"
        description="Quản lý giá bán và hạn mức cấp mới. Thay đổi không ảnh hưởng quyền đã cấp; đơn chờ thanh toán sẽ bị hủy nếu giá đổi hoặc gói ngừng bán. Xem thanh toán ở mục Đơn mua gói."
        actions={add}
      />
      {params.saved === "1" && <p role="status" className="mb-4 rounded-md bg-success-soft px-4 py-3 text-sm text-success">Đã lưu gói dịch vụ.</p>}
      {params.deleted === "1" && <p role="status" className="mb-4 rounded-md bg-success-soft px-4 py-3 text-sm text-success">Đã xóa gói dịch vụ.</p>}
      {error ? (
        <ErrorState message={error} />
      ) : plans && plans.length === 0 ? (
        <EmptyState title="Chưa có gói dịch vụ" description="Thêm gói đầu tiên và đặt một gói làm mặc định cho tài khoản mới." action={add} />
      ) : plans ? (
        <div className="panel overflow-x-auto">
          <table className="data-table min-w-[60rem]">
            <caption>Danh sách gói dịch vụ và hạn mức</caption>
            <thead>
              <tr>
                <th scope="col">Gói</th>
                <th scope="col">Giá</th>
                <th scope="col">Hạn mức</th>
                <th scope="col">Công khai</th>
                <th scope="col">Hiệu lực</th>
                <th scope="col">Đã cấp</th>
                <th scope="col"><span className="sr-only">Thao tác</span></th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => (
                <tr key={plan.id}>
                  <td>
                    <p className="font-medium">{plan.name}</p>
                    <p className="mt-0.5 text-muted-foreground">{plan.code}</p>
                    {plan.isDefault && <span className="pill pill-neutral mt-1">Mặc định</span>}
                  </td>
                  <td className="num whitespace-nowrap">{new Intl.NumberFormat("vi-VN", { style: "currency", currency: plan.currencyCode }).format(Number(plan.publishedPrice))}</td>
                  <td className="num text-muted-foreground">
                    <p>Phỏng vấn: {plan.sessionLimit ?? "Không giới hạn"}</p>
                    <p>Gợi ý: {plan.hintLimit ?? "Không giới hạn"}</p>
                    <p>{plan.durationDays === null ? "Không giới hạn thời hạn" : `${plan.durationDays} ngày`}</p>
                  </td>
                  <td>{plan.isPublic ? "Có" : "Không"}</td>
                  <td><span className={`pill ${plan.isActive ? "pill-success" : "pill-neutral"}`}>{plan.isActive ? "Đang áp dụng" : "Đã ngừng"}</span></td>
                  <td className="num">{plan._count.entitlements}</td>
                  <td><Link href={`/admin/plans/${plan.id}`} className="btn btn-secondary btn-sm" aria-label={`Chỉnh sửa gói ${plan.code}`}>Sửa</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
