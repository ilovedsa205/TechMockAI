import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { load } from "@/features/admin/shared/api-call";
import { formatDateTime } from "@/features/admin/shared/format";
import type { PromptTemplateRow, PurposeInfo } from "@/features/admin/prompts/types";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Mẫu prompt" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function PromptsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const [templates, purposes] = await Promise.all([
    load<PromptTemplateRow[]>("/admin/prompts"),
    load<PurposeInfo[]>("/admin/prompts/purposes"),
  ]);
  const actions = (
    <>
      <Link href="/admin/prompts/configurations" className="btn btn-secondary">Cấu hình AI</Link>
      <Link href="/admin/prompts/new" className="btn btn-primary">Thêm mẫu</Link>
    </>
  );

  if (templates.error !== null || purposes.error !== null) {
    return (
      <>
        <PageHeader title="Mẫu prompt" actions={actions} />
        <ErrorState message={templates.error ?? purposes.error ?? ""} />
      </>
    );
  }

  const label = new Map(purposes.data.map((purpose) => [purpose.purpose, purpose.label]));
  // A required purpose is served only by an active template that has at least one version.
  const missing = purposes.data.filter(
    (purpose) => purpose.required && !templates.data.some((template) => template.purpose === purpose.purpose && template.isActive && template.latestVersion),
  );

  return (
    <>
      <PageHeader
        title="Mẫu prompt"
        description="Mỗi mục đích AI dùng phiên bản mới nhất của mẫu còn hiệu lực. Phiên bản đã phát hành không sửa được; muốn đổi thì phát hành phiên bản mới."
        actions={actions}
      />
      {params.created === "1" && <p role="status" className="mb-4 text-sm text-success">Đã tạo mẫu prompt.</p>}
      {missing.length > 0 && (
        <p role="alert" className="mb-4 rounded-md border border-border bg-warning-soft px-4 py-3 text-sm text-warning">
          Chưa có mẫu còn hiệu lực cho: {missing.map((purpose) => purpose.label).join(", ")}. Các chức năng này sẽ không chạy được cho đến khi có mẫu.
        </p>
      )}
      {templates.data.length === 0 ? (
        <EmptyState
          title="Chưa có mẫu prompt nào"
          description="Tạo mẫu đầu tiên cho một mục đích, rồi phát hành phiên bản để AI bắt đầu dùng."
          action={<Link href="/admin/prompts/new" className="btn btn-primary">Thêm mẫu</Link>}
        />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table min-w-[56rem]">
            <caption>Danh sách mẫu prompt theo mục đích</caption>
            <thead>
              <tr>
                <th scope="col">Mẫu</th>
                <th scope="col">Mục đích</th>
                <th scope="col">Phiên bản mới nhất</th>
                <th scope="col">Cấu hình AI</th>
                <th scope="col">Trạng thái</th>
                <th scope="col"><span className="sr-only">Thao tác</span></th>
              </tr>
            </thead>
            <tbody>
              {templates.data.map((template) => (
                <tr key={template.id}>
                  <td>
                    <p className="font-medium">{template.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">{template.code}</p>
                  </td>
                  <td>{label.get(template.purpose) ?? template.purpose}</td>
                  <td>
                    {template.latestVersion ? (
                      <>
                        <p className="num">Phiên bản {template.latestVersion.versionNumber}</p>
                        <p className="num mt-0.5 text-muted-foreground">{formatDateTime(template.latestVersion.createdAt)}, {template.latestVersion.admin.fullName}</p>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Chưa phát hành</span>
                    )}
                  </td>
                  <td>
                    {template.latestVersion ? (
                      <>
                        <p>{template.latestVersion.aiConfiguration.providerName}, {template.latestVersion.aiConfiguration.modelName}</p>
                        {!template.latestVersion.aiConfiguration.isActive && <p className="mt-0.5 text-warning">Cấu hình đã ngừng dùng</p>}
                      </>
                    ) : (
                      <span className="text-muted-foreground">Chưa có</span>
                    )}
                  </td>
                  <td>
                    <span className={`pill ${template.isActive ? "pill-success" : "pill-neutral"}`}>{template.isActive ? "Còn hiệu lực" : "Đã ngừng"}</span>
                  </td>
                  <td className="text-right">
                    <Link href={`/admin/prompts/${template.id}`} className="link" aria-label={`Mở mẫu ${template.name}`}>Mở</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
