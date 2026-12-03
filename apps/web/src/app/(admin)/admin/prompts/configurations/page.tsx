import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { ConfigurationForm } from "@/features/admin/prompts/configuration-form";
import { ConfigurationStatusForm } from "@/features/admin/prompts/status-forms";
import type { AiConfiguration } from "@/features/admin/prompts/types";
import { load } from "@/features/admin/shared/api-call";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Cấu hình AI" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ConfigurationsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const configs = await load<AiConfiguration[]>("/admin/prompts/configurations");

  return (
    <>
      <PageHeader
        title="Cấu hình AI"
        description="Dịch vụ, mô hình và tham số gắn với từng phiên bản prompt. Cấu hình không sửa được sau khi tạo; cần thay đổi thì tạo cấu hình mới."
        actions={<Link href="/admin/prompts" className="btn btn-quiet">Về mẫu prompt</Link>}
      />
      {params.created === "1" && <p role="status" className="mb-4 text-sm text-success">Đã tạo cấu hình AI.</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          {configs.error !== null ? (
            <ErrorState message={configs.error} />
          ) : configs.data.length === 0 ? (
            <EmptyState title="Chưa có cấu hình AI" description="Tạo cấu hình đầu tiên ở bên cạnh để có thể phát hành phiên bản prompt." />
          ) : (
            <div className="panel overflow-x-auto">
              <table className="data-table min-w-[36rem]">
                <caption>Danh sách cấu hình AI</caption>
                <thead>
                  <tr>
                    <th scope="col">Dịch vụ và mô hình</th>
                    <th scope="col">Tham số</th>
                    <th scope="col">Đã dùng</th>
                    <th scope="col">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {configs.data.map((config) => (
                    <tr key={config.id}>
                      <td>
                        <p className="font-medium">{config.providerName}</p>
                        <p className="mt-0.5 text-muted-foreground">{config.modelName}</p>
                      </td>
                      <td>
                        <code className="block max-w-56 break-words font-mono text-xs text-muted-foreground">{JSON.stringify(config.parameters)}</code>
                      </td>
                      <td className="num">{config.usedByVersions} phiên bản</td>
                      <td>
                        <p className="mb-2"><span className={`pill ${config.isActive ? "pill-success" : "pill-neutral"}`}>{config.isActive ? "Còn hiệu lực" : "Đã ngừng"}</span></p>
                        <ConfigurationStatusForm id={config.id} isActive={config.isActive} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <ConfigurationForm />
      </div>
    </>
  );
}
