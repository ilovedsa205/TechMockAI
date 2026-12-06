import Link from "next/link";

import { EmptyState } from "@/components/app/states";
import type { Page } from "@/types/api";

import { formatDateTime, statusLabels, statusPills, typeLabels, type MyFeedback } from "./types";

const PREVIEW = 140;

function Content({ item }: { item: MyFeedback }) {
  const long = item.content.length > PREVIEW || item.content.includes("\n");
  const preview = item.content.replace(/\s+/g, " ").slice(0, PREVIEW);

  return long ? (
    <details>
      <summary className="cursor-pointer break-words">
        {preview}
        {item.content.length > PREVIEW ? "…" : ""}
      </summary>
      <p className="mt-2 whitespace-pre-wrap break-words">{item.content}</p>
    </details>
  ) : (
    <p className="break-words">{item.content}</p>
  );
}

export function MyFeedbackList({
  result,
  pageHref,
}: {
  result: Page<MyFeedback>;
  pageHref: (page: number) => string;
}) {
  if (result.total === 0) {
    return (
      <EmptyState
        title="Bạn chưa gửi phản hồi nào"
        description="Phản hồi bạn gửi sẽ hiện ở đây cùng trạng thái xử lý."
      />
    );
  }

  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  return (
    <div className="space-y-3">
      <div className="panel overflow-x-auto">
        <table className="data-table min-w-[36rem]">
          <caption>Phản hồi bạn đã gửi</caption>
          <thead>
            <tr>
              <th scope="col">Mã</th>
              <th scope="col">Nội dung</th>
              <th scope="col">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((item) => (
              <tr key={item.id}>
                <td className="whitespace-nowrap">
                  <span className="num font-medium">{item.referenceCode}</span>
                  <span className="num block text-muted-foreground">{formatDateTime(item.createdAt)}</span>
                </td>
                <td className="max-w-md">
                  <p className="mb-1 text-muted-foreground">
                    {typeLabels[item.type]}
                    {item.problem && (
                      <>
                        {": "}
                        <Link href={`/problems/${item.problem.id}`} className="link">
                          {item.problem.title}
                        </Link>
                      </>
                    )}
                  </p>
                  {item.questionPreview && (
                    <p className="mb-1 border-l-2 border-border pl-2 text-muted-foreground">{item.questionPreview}</p>
                  )}
                  <Content item={item} />
                  {item.resolutionResult && (
                    <div className="mt-2 border-l-2 border-border pl-2">
                      <p className="text-muted-foreground">Phản hồi từ quản trị viên</p>
                      <p className="whitespace-pre-wrap break-words">{item.resolutionResult}</p>
                    </div>
                  )}
                </td>
                <td className="whitespace-nowrap">
                  <span className={`pill ${statusPills[item.status]}`}>{statusLabels[item.status]}</span>
                  {item.resolvedAt && (
                    <span className="num mt-1 block text-muted-foreground">{formatDateTime(item.resolvedAt)}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <nav aria-label="Phân trang phản hồi" className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <span className="num">
          Trang {result.page}/{totalPages}, {result.total} phản hồi
        </span>
        <div className="flex gap-3">
          {result.page > 1 && (
            <Link href={pageHref(result.page - 1)} className="link">
              Trang trước
            </Link>
          )}
          {result.page < totalPages && (
            <Link href={pageHref(result.page + 1)} className="link">
              Trang sau
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
