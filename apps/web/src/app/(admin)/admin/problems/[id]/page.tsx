import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ErrorState } from "@/components/app/states";
import type { CatalogRow } from "@/features/admin/catalog/types";
import { ProblemEditor } from "@/features/admin/problems/problem-editor";
import type { AdminProblem } from "@/features/admin/problems/types";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sửa bài toán" };

export default async function EditProblemPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("ADMIN");
  const { id } = await params;
  const { created } = await searchParams;
  let problem: AdminProblem;
  let topics: CatalogRow[];
  let positions: CatalogRow[];
  try {
    [problem, topics, positions] = await Promise.all([
      api<AdminProblem>(`/admin/problems/${encodeURIComponent(id)}`, { auth: true }),
      api<CatalogRow[]>("/admin/catalog/topics?isActive=true", { auth: true }),
      api<CatalogRow[]>("/admin/catalog/positions?isActive=true", { auth: true }),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    return (
      <div className="space-y-4">
        <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không thể kết nối tới máy chủ."} />
        <Link href="/admin/problems" className="btn btn-secondary">Về danh sách bài toán</Link>
      </div>
    );
  }
  return (
    <ProblemEditor
      initial={problem}
      topics={topics.map(({ id: topicId, name, isActive }) => ({ id: topicId, name, isActive }))}
      positions={positions.map(({ id: positionId, name, isActive }) => ({ id: positionId, name, isActive }))}
      created={created === "1"}
    />
  );
}
