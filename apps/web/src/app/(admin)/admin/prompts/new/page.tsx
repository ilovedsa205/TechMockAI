import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { PromptEditor } from "@/features/admin/prompts/prompt-editor";
import type { AiConfiguration, PurposeInfo } from "@/features/admin/prompts/types";
import { load } from "@/features/admin/shared/api-call";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Thêm mẫu prompt" };

export default async function NewPromptPage() {
  await requireUser("ADMIN");
  const [purposes, configs] = await Promise.all([
    load<PurposeInfo[]>("/admin/prompts/purposes"),
    load<AiConfiguration[]>("/admin/prompts/configurations"),
  ]);

  return (
    <>
      <PageHeader
        title="Thêm mẫu prompt"
        description="Tạo mẫu cho một mục đích và phát hành ngay phiên bản 1. Mã và mục đích không đổi được về sau."
        actions={<Link href="/admin/prompts" className="btn btn-quiet">Về danh sách</Link>}
      />
      {purposes.error !== null || configs.error !== null ? (
        <ErrorState message={purposes.error ?? configs.error ?? ""} />
      ) : (
        <PromptEditor mode="create" purposes={purposes.data} configs={configs.data.filter((config) => config.isActive)} />
      )}
    </>
  );
}
