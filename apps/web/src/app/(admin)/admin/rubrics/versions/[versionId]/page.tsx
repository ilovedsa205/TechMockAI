import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { CriteriaEditor } from "@/features/admin/rubrics/criteria-editor";
import { DeleteDraftForm, NewDraftForm } from "@/features/admin/rubrics/rubric-forms";
import type { RubricRow, RubricVersionDetail } from "@/features/admin/rubrics/types";
import { load } from "@/features/admin/shared/api-call";
import { formatDateTime } from "@/features/admin/shared/format";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Phiên bản rubric" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function RubricVersionPage({ params, searchParams }: { params: Promise<{ versionId: string }>; searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const { versionId } = await params;
  const query = await searchParams;
  const version = await load<RubricVersionDetail>(`/admin/rubrics/versions/${encodeURIComponent(versionId)}`, true);
  const back = <Link href="/admin/rubrics" className="btn btn-quiet">Về danh sách</Link>;

  if (version.error !== null) {
    return (
      <>
        <PageHeader title="Phiên bản rubric" actions={back} />
        <ErrorState message={version.error} />
      </>
    );
  }

  const detail = version.data;
  const siblings = await load<RubricRow>(`/admin/rubrics/${encodeURIComponent(detail.rubricId)}`);
  const draft = siblings.data?.versions.find((item) => item.status === "DRAFT");
  const published = detail.status === "PUBLISHED";

  return (
    <>
      <PageHeader
        title={`${detail.rubric.name}, phiên bản ${detail.versionNumber}`}
        description={
          published
            ? "Phiên bản đã công bố, chỉ đọc. Muốn thay đổi, tạo bản nháp mới từ phiên bản mới nhất."
            : "Bản nháp chưa được áp dụng cho phiên phỏng vấn mới. Công bố khi tổng trọng số đúng 100%."
        }
        actions={back}
      />
      {query.created === "1" && <p role="status" className="mb-4 text-sm text-success">Đã tạo rubric và bản nháp phiên bản 1.</p>}
      {query.drafted === "1" && <p role="status" className="mb-4 text-sm text-success">Đã tạo bản nháp, sao chép tiêu chí từ phiên bản mới nhất.</p>}
      {query.published === "1" && <p role="status" className="mb-4 text-sm text-success">Đã công bố phiên bản. Phiên bản này không sửa được nữa.</p>}
      <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span className={`pill ${published ? "pill-success" : "pill-warning"}`}>{published ? "Đã công bố" : "Nháp"}</span>
        <span className="font-mono text-xs">{detail.rubric.code}</span>
        <span className="num">Tạo {formatDateTime(detail.createdAt)} bởi {detail.admin.fullName}</span>
        {!detail.rubric.isActive && <span className="pill pill-neutral">Rubric đã ngừng dùng</span>}
      </p>
      <CriteriaEditor key={detail.id} versionId={detail.id} initial={detail.criteria} readOnly={published} />
      <div className="mt-8 border-t border-border pt-6">
        {published ? (
          draft ? (
            <p className="text-sm">
              Rubric đang có một bản nháp. <Link href={`/admin/rubrics/versions/${draft.id}`} className="link">Mở bản nháp phiên bản {draft.versionNumber}</Link>
            </p>
          ) : detail.rubric.isActive ? (
            <NewDraftForm rubricId={detail.rubricId} label="Tạo bản nháp mới từ phiên bản mới nhất" />
          ) : (
            <p className="text-sm text-muted-foreground">Rubric đã ngừng dùng nên không tạo thêm phiên bản. Bật lại ở danh sách rubric nếu cần.</p>
          )
        ) : (
          <DeleteDraftForm versionId={detail.id} />
        )}
      </div>
    </>
  );
}
