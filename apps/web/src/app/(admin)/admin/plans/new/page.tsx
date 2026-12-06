import { PageHeader } from "@/components/app/page-header";
import { PlanForm } from "@/features/admin/plans/plan-form";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Thêm gói dịch vụ" };
export default async function NewPlanPage() {
  await requireUser("ADMIN");
  return (
    <>
      <PageHeader title="Thêm gói dịch vụ" />
      <PlanForm />
    </>
  );
}
