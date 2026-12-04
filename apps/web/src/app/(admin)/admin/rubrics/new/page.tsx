import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { CreateRubricForm } from "@/features/admin/rubrics/rubric-forms";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Thêm rubric" };

export default async function NewRubricPage() {
  await requireUser("ADMIN");

  return (
    <>
      <PageHeader title="Thêm rubric" description="Đặt mã và tên. Tiêu chí được thêm ở bản nháp phiên bản 1." />
      <CreateRubricForm />
    </>
  );
}
