import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { HandleForm } from "@/features/admin/feedback/handle-form";
import {
  formatDateTime,
  statusLabels,
  statusPills,
  typeLabels,
  type AdminFeedbackDetail,
} from "@/features/feedback/types";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Xử lý phản hồi" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** The list filters travel in `?list=`; rebuild them from known keys only. */
function backHref(raw: string | string[] | undefined): string {
  const source = new URLSearchParams(Array.isArray(raw) ? raw[0] : (raw ?? ""));
  const next = new URLSearchParams();

  for (const key of ["q", "type", "status", "from", "to", "page"]) {
    const value = source.get(key);
    if (value) next.set(key, value.slice(0, 200));
  }

  const text = next.toString();
  return text ? `/admin/feedback?${text}` : "/admin/feedback";
}

export default async function FeedbackDetailPage({ params, searchParams }: Props) {
  await requireUser("ADMIN");
  const { id } = await params;
  const back = backHref((await searchParams).list);
  let item: AdminFeedbackDetail;

  try {
    item = await api<AdminFeedbackDetail>(`/admin/feedback/${encodeURIComponent(id)}`, { auth: true });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();

    return (
      <>
        <PageHeader title="Xử lý phản hồi" actions={<Link href={back} className="btn btn-secondary">Về danh sách</Link>} />
        <div className="space-y-3">
          <ErrorState message={error instanceof ApiError ? error.messages.join(" ") : "Không thể tải phản hồi."} />
          <Link href={`/admin/feedback/${encodeURIComponent(id)}`} className="btn btn-secondary">Thử lại</Link>
        </div>
      </>
    );
  }

  const version = `${item.revision}|${item.status}|${item.resolvedAt ?? ""}|${item.resolutionResult ?? ""}`;

  return (
    <>
      <PageHeader
        title={`Phản hồi ${item.referenceCode}`}
        description={`${typeLabels[item.type]} do ${item.sender.fullName} gửi lúc ${formatDateTime(item.createdAt)}.`}
        actions={<Link href={back} className="btn btn-secondary">Về danh sách</Link>}
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="content-title" className="panel p-5">
            <h2 id="content-title" className="mb-3 text-lg font-semibold">Nội dung người dùng gửi</h2>
            <p className="whitespace-pre-wrap break-words text-sm leading-6">{item.content}</p>
          </section>

          {(item.problem || item.question) && (
            <section aria-labelledby="context-title" className="panel space-y-3 p-5">
              <h2 id="context-title" className="text-lg font-semibold">Ngữ cảnh</h2>
              {item.problem && (
                <p className="text-sm">
                  <span className="text-muted-foreground">Bài toán: </span>
                  <span className="font-medium">{item.problem.title}</span>
                  {item.problem.status !== "PUBLISHED" && (
                    <span className="text-muted-foreground"> (hiện không công khai)</span>
                  )}
                  {". "}
                  <Link href={`/admin/problems/${item.problem.id}`} className="link">Mở bài toán để sửa</Link>
                </p>
              )}
              {item.question && (
                <div className="text-sm">
                  <p className="text-muted-foreground">Câu hỏi trong phiên phỏng vấn</p>
                  <p className="mt-1 whitespace-pre-wrap break-words border-l-2 border-border pl-3">{item.question.content}</p>
                </div>
              )}
            </section>
          )}

          <section aria-labelledby="info-title" className="panel p-5">
            <h2 id="info-title" className="mb-3 text-lg font-semibold">Thông tin</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Người gửi</dt>
              <dd>{item.sender.fullName}, <span className="break-all">{item.sender.email}</span></dd>
              <dt className="text-muted-foreground">Loại</dt>
              <dd>{typeLabels[item.type]}</dd>
              <dt className="text-muted-foreground">Trạng thái</dt>
              <dd><span className={`pill ${statusPills[item.status]}`}>{statusLabels[item.status]}</span></dd>
              <dt className="text-muted-foreground">Gửi lúc</dt>
              <dd className="num">{formatDateTime(item.createdAt)}</dd>
              <dt className="text-muted-foreground">Quản trị viên xử lý</dt>
              <dd>{item.assignedAdmin?.fullName ?? "Chưa có"}</dd>
              <dt className="text-muted-foreground">Xử lý lúc</dt>
              <dd className="num">{item.resolvedAt ? formatDateTime(item.resolvedAt) : "Chưa có"}</dd>
            </dl>
            {item.resolutionResult && (
              <div className="mt-4 border-t border-border pt-4 text-sm">
                <p className="text-muted-foreground">Kết quả xử lý hiện tại</p>
                <p className="mt-1 whitespace-pre-wrap break-words">{item.resolutionResult}</p>
              </div>
            )}
          </section>
        </div>

        <section aria-labelledby="handle-title" className="panel p-5 lg:sticky lg:top-20">
          <h2 id="handle-title" className="mb-4 text-lg font-semibold">Ghi nhận xử lý</h2>
          <HandleForm id={item.id} revision={item.revision} status={item.status} resolutionResult={item.resolutionResult} version={version} />
        </section>
      </div>
    </>
  );
}
