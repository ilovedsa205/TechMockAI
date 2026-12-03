import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { DeletePlanForm } from "@/features/admin/plans/delete-plan-form";
import { PlanForm } from "@/features/admin/plans/plan-form";
import type { AdminPlan } from "@/features/admin/plans/types";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Chỉnh sửa gói dịch vụ" };
export default async function EditPlanPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("ADMIN");
  const { id } = await params;
  let plan: AdminPlan;
  try { plan = await api<AdminPlan>(`/admin/plans/${encodeURIComponent(id)}`, { auth: true }); }
  catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();
    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không thể kết nối tới máy chủ."} />;
  }
  return (
    <>
      <PageHeader title={`Chỉnh sửa ${plan.name}`} actions={<Link href="/admin/plans" className="btn btn-secondary">Về danh sách gói</Link>} />
      <div className="space-y-8">
        <PlanForm key={JSON.stringify(plan)} plan={plan} />
        <DeletePlanForm plan={plan} />
      </div>
    </>
  );
}
