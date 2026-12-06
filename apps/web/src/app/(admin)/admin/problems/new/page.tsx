import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ErrorState } from "@/components/app/states";
import type { CatalogRow } from "@/features/admin/catalog/types";
import { ProblemEditor } from "@/features/admin/problems/problem-editor";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Thêm bài toán" };

export default async function NewProblemPage() {
  await requireUser("ADMIN");
  let topics: CatalogRow[];
  let positions: CatalogRow[];
  try {
    [topics, positions] = await Promise.all([
      api<CatalogRow[]>("/admin/catalog/topics?isActive=true", { auth: true }),
      api<CatalogRow[]>("/admin/catalog/positions?isActive=true", { auth: true }),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    return <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không thể kết nối tới máy chủ."} />;
  }
  return <ProblemEditor initial={null} topics={topics.map(({ id, name, isActive }) => ({ id, name, isActive }))} positions={positions.map(({ id, name, isActive }) => ({ id, name, isActive }))} />;
}
