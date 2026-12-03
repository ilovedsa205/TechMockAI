import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { NewDraftForm, RubricStatusForm } from "@/features/admin/rubrics/rubric-forms";
import type { RubricRow } from "@/features/admin/rubrics/types";
import { load } from "@/features/admin/shared/api-call";
import { formatDateTime } from "@/features/admin/shared/format";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Rubric chấm điểm" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function RubricsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const rubrics = await load<RubricRow[]>("/admin/rubrics");
  const create = <Link href="/admin/rubrics/new" className="btn btn-primary">Thêm rubric</Link>;

  return (
    <>
      <PageHeader
        title="Rubric chấm điểm"
        description="Bộ tiêu chí và trọng số AI dùng để chấm phiên phỏng vấn. Phiên bản đã công bố không sửa được; muốn đổi thì tạo bản nháp mới."
        actions={create}
      />
      {params.deleted === "1" && <p role="status" className="mb-4 text-sm text-success">Đã hủy bản nháp.</p>}
      {rubrics.error !== null ? (
        <ErrorState message={rubrics.error} />
      ) : rubrics.data.length === 0 ? (
        <EmptyState title="Chưa có rubric nào" description="Tạo rubric đầu tiên, thêm tiêu chí cho bản nháp rồi công bố khi tổng trọng số đủ 100%." action={create} />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table min-w-[56rem]">
            <caption>Danh sách rubric và các phiên bản</caption>
            <thead>
              <tr>
                <th scope="col">Rubric</th>
                <th scope="col">Phiên bản</th>
                <th scope="col">Trạng thái</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rubrics.data.map((rubric) => {
                const draft = rubric.versions.find((version) => version.status === "DRAFT");

                return (
                  <tr key={rubric.id}>
                    <td>
                      <p className="font-medium">{rubric.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">{rubric.code}</p>
                    </td>
                    <td>
                      {rubric.versions.length === 0 ? (
                        <span className="text-muted-foreground">Chưa có phiên bản</span>
                      ) : (
                        <ul className="space-y-2">
                          {rubric.versions.map((version) => (
                            <li key={version.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <Link href={`/admin/rubrics/versions/${version.id}`} className="link num">Phiên bản {version.versionNumber}</Link>
                              <span className={`pill ${version.status === "PUBLISHED" ? "pill-success" : "pill-warning"}`}>{version.status === "PUBLISHED" ? "Đã công bố" : "Nháp"}</span>
                              <span className="num text-muted-foreground">
                                {version.criteriaCount} tiêu chí, tổng {version.weightTotalPercent}%
                                {version.weightTotalExact ? "" : ", chưa đủ 100%"}
                              </span>
                              <span className="num text-muted-foreground">{formatDateTime(version.createdAt)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td>
                      <span className={`pill ${rubric.isActive ? "pill-success" : "pill-neutral"}`}>{rubric.isActive ? "Còn hiệu lực" : "Đã ngừng"}</span>
                    </td>
                    <td>
                      <div className="space-y-3">
                        {draft ? (
                          <Link href={`/admin/rubrics/versions/${draft.id}`} className="link text-sm">Mở bản nháp</Link>
                        ) : rubric.isActive ? (
                          <NewDraftForm rubricId={rubric.id} label="Tạo phiên bản mới" />
                        ) : null}
                        <RubricStatusForm id={rubric.id} isActive={rubric.isActive} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
