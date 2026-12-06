import { BriefcaseBusiness, Layers, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ErrorState } from "@/components/app/states";
import { CatalogEditor } from "@/features/admin/catalog/catalog-editor";
import type { CatalogRow } from "@/features/admin/catalog/types";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Quản lý danh mục" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const kind = first(params.kind) === "positions" ? "positions" : "topics";
  const q = first(params.q).trim();
  const isActive = first(params.isActive);
  const status = isActive === "true" || isActive === "false" ? isActive : "";
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (status) query.set("isActive", status);

  let rows: CatalogRow[] | undefined;
  let positions: CatalogRow[] = [];
  let error: string | undefined;
  try {
    [rows, positions] = await Promise.all([
      api<CatalogRow[]>(`/admin/catalog/${kind}?${query}`, { auth: true }),
      kind === "topics" ? api<CatalogRow[]>("/admin/catalog/positions", { auth: true }) : Promise.resolve([]),
    ]);
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 401) redirect("/login");
    error = caught instanceof ApiError ? caught.messages.join(" ") : "Không thể kết nối tới máy chủ.";
  }

  const tab = (value: "topics" | "positions", label: string) => (
    <Link
      href={`/admin/catalog?kind=${value}`}
      scroll={false}
      aria-current={kind === value ? "page" : undefined}
      className={`btn ${kind === value ? "bg-brand-soft font-semibold text-brand" : "btn-quiet text-muted-foreground"}`}
    >
      {value === "topics" ? <Layers aria-hidden="true" className="size-4" /> : <BriefcaseBusiness aria-hidden="true" className="size-4" />}
      {label}
    </Link>
  );

  return (
    <>
      <header className="mb-6 rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        <div className="flex items-center gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Layers aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Quản lý danh mục</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">Tổ chức chủ đề và vị trí dùng trong bài toán và phiên phỏng vấn.</p>
          </div>
        </div>
      </header>
      <nav aria-label="Loại danh mục" className="mb-3 inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
        {tab("topics", "Chủ đề")}
        {tab("positions", "Vị trí")}
      </nav>
      <form action="/admin/catalog" className="panel mb-6 flex flex-wrap items-end gap-3 p-4" aria-label="Lọc danh mục">
        <input type="hidden" name="kind" value={kind} />
        <div className="min-w-0 basis-full sm:basis-56 sm:flex-1">
          <label className="field-label" htmlFor="cat-q">Tìm theo tên</label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden="true" />
            <input key={q} id="cat-q" name="q" type="search" className="field pl-9" maxLength={150} defaultValue={q} placeholder={kind === "topics" ? "Ví dụ: Đồ thị" : "Ví dụ: Backend"} />
          </div>
        </div>
        <div className="w-44">
          <label className="field-label" htmlFor="cat-status">Trạng thái</label>
          <select key={status} id="cat-status" name="isActive" className="field" defaultValue={status}>
            <option value="">Tất cả</option>
            <option value="true">Hiện</option>
            <option value="false">Ẩn</option>
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="btn btn-secondary">Áp dụng</button>
          {(q || status) && <Link href={`/admin/catalog?kind=${kind}`} scroll={false} className="link text-sm">Xóa bộ lọc</Link>}
        </div>
      </form>
      {error ? <ErrorState message={error} /> : rows && <CatalogEditor key={`${kind}:${q}:${status}`} kind={kind} rows={rows} positions={positions} filtered={Boolean(q || status)} />}
    </>
  );
}
