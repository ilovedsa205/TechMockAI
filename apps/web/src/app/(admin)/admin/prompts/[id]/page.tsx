import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { PromptEditor } from "@/features/admin/prompts/prompt-editor";
import { TemplateStatusForm } from "@/features/admin/prompts/status-forms";
import type { AiConfiguration, PromptTemplateDetail, PurposeInfo } from "@/features/admin/prompts/types";
import { load } from "@/features/admin/shared/api-call";
import { formatDateTime } from "@/features/admin/shared/format";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Chi tiết mẫu prompt" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function PromptDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const { id } = await params;
  const query = await searchParams;
  const [template, configs, purposes] = await Promise.all([
    load<PromptTemplateDetail>(`/admin/prompts/${encodeURIComponent(id)}`, true),
    load<AiConfiguration[]>("/admin/prompts/configurations"),
    load<PurposeInfo[]>("/admin/prompts/purposes"),
  ]);

  if (template.error !== null || configs.error !== null || purposes.error !== null) {
    return (
      <>
        <PageHeader title="Mẫu prompt" actions={<Link href="/admin/prompts" className="btn btn-quiet">Về danh sách</Link>} />
        <ErrorState message={template.error ?? configs.error ?? purposes.error ?? ""} />
      </>
    );
  }

  const detail = template.data;
  const purpose = purposes.data.find((item) => item.purpose === detail.purpose) ?? {
    purpose: detail.purpose,
    label: detail.purpose,
    variables: detail.variables,
    required: false,
  };
  const latest = detail.versions[0];
  const restoreNumber = Number(first(query.restore));
  const restored = Number.isInteger(restoreNumber) ? detail.versions.find((version) => version.versionNumber === restoreNumber) : undefined;
  const base = restored ?? latest;
  const published = first(query.published);

  return (
    <>
      <PageHeader
        title={detail.name}
        description={`${purpose.label}. Mã mẫu: ${detail.code}`}
        actions={<Link href="/admin/prompts" className="btn btn-quiet">Về danh sách</Link>}
      />
      {first(query.created) === "1" && <p role="status" className="mb-4 text-sm text-success">Đã tạo mẫu và phát hành phiên bản 1.</p>}
      {published && <p role="status" className="mb-4 text-sm text-success">Đã phát hành phiên bản {published}.</p>}

      <section aria-labelledby="status-heading" className="panel mb-8 flex flex-wrap items-start justify-between gap-4 p-4">
        <div>
          <h2 id="status-heading" className="font-medium">Trạng thái</h2>
          <p className="mt-1">
            <span className={`pill ${detail.isActive ? "pill-success" : "pill-neutral"}`}>{detail.isActive ? "Còn hiệu lực" : "Đã ngừng"}</span>
          </p>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {purpose.required
              ? "Mục đích này cần cho chức năng đang chạy: không thể ngừng dùng mẫu còn hiệu lực duy nhất."
              : "Ngừng dùng chỉ ngăn các tác vụ AI mới dùng mẫu; lịch sử phiên bản và các phiên đã chạy được giữ nguyên."}
          </p>
        </div>
        <div className="max-w-sm">
          <TemplateStatusForm id={detail.id} isActive={detail.isActive} />
        </div>
      </section>

      <section id="editor" aria-labelledby="editor-heading" className="mb-10 scroll-mt-20">
        <h2 id="editor-heading" className="mb-3 text-lg font-semibold">Phát hành phiên bản {(latest?.versionNumber ?? 0) + 1}</h2>
        {detail.isActive ? (
          <PromptEditor
            key={`${detail.id}-${restored?.versionNumber ?? "latest"}-${latest?.versionNumber ?? 0}`}
            mode="version"
            templateId={detail.id}
            purpose={purpose}
            configs={configs.data.filter((config) => config.isActive)}
            initialContent={base?.content ?? ""}
            initialConfigId={base?.aiConfiguration.id ?? ""}
            nextVersion={(latest?.versionNumber ?? 0) + 1}
            restoredFrom={restored?.versionNumber}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Mẫu đã ngừng dùng. Bật lại mẫu để phát hành phiên bản mới.</p>
        )}
      </section>

      <section aria-labelledby="history-heading">
        <h2 id="history-heading" className="mb-3 text-lg font-semibold">Lịch sử phiên bản</h2>
        {detail.versions.length === 0 ? (
          <EmptyState title="Chưa có phiên bản nào" description="Phát hành phiên bản đầu tiên ở bộ soạn phía trên." />
        ) : (
          <div className="panel overflow-x-auto">
            <table className="data-table min-w-[48rem]">
              <caption>Các phiên bản đã phát hành của mẫu {detail.name}, bất biến</caption>
              <thead>
                <tr>
                  <th scope="col">Phiên bản</th>
                  <th scope="col">Phát hành</th>
                  <th scope="col">Cấu hình AI</th>
                  <th scope="col">Nội dung</th>
                  <th scope="col"><span className="sr-only">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                {detail.versions.map((version) => (
                  <tr key={version.id}>
                    <td className="num whitespace-nowrap font-medium">{version.versionNumber}{version.id === latest?.id && <span className="pill pill-neutral ml-2">Mới nhất</span>}</td>
                    <td className="num text-muted-foreground">
                      <p>{formatDateTime(version.createdAt)}</p>
                      <p>{version.admin.fullName}</p>
                    </td>
                    <td>
                      {version.aiConfiguration.providerName}, {version.aiConfiguration.modelName}
                      {!version.aiConfiguration.isActive && <p className="mt-0.5 text-warning">Đã ngừng dùng</p>}
                    </td>
                    <td className="max-w-md">
                      <details>
                        <summary className="cursor-pointer text-link">Xem nội dung</summary>
                        <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-muted p-3 font-mono text-[13px] leading-5">{version.content}</pre>
                      </details>
                    </td>
                    <td className="whitespace-nowrap text-right">
                      {detail.isActive && (
                        <Link href={`/admin/prompts/${detail.id}?restore=${version.versionNumber}#editor`} className="link" aria-label={`Khôi phục nội dung phiên bản ${version.versionNumber} vào bộ soạn`}>
                          Khôi phục vào bộ soạn
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
