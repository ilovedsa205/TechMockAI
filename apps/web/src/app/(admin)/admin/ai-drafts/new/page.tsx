import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { ErrorState } from "@/components/app/states";
import { NewDraftForm, type DraftFormValues } from "@/features/admin/ai-drafts/new-draft-form";
import type { DraftDetail, Option, ProblemOption } from "@/features/admin/ai-drafts/types";
import { load } from "@/features/admin/shared/api-call";
import { requireUser } from "@/lib/auth";
import type { Page } from "@/types/api";

export const metadata: Metadata = { title: "Sinh bằng AI" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
type Row = { id: string; name: string; isActive: boolean };

export default async function NewAiDraftPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const from = first(params.from);
  const presetProblem = first(params.problemId);
  const [topics, positions, problems, previous] = await Promise.all([
    load<Row[]>("/admin/catalog/topics?isActive=true"),
    load<Row[]>("/admin/catalog/positions?isActive=true"),
    load<Page<ProblemOption>>("/admin/problems?pageSize=100"),
    from ? load<DraftDetail>(`/admin/ai-drafts/${encodeURIComponent(from)}`) : Promise.resolve(null),
  ]);
  const back = <Link href="/admin/ai-drafts" className="btn btn-quiet">Về danh sách</Link>;

  if (topics.error !== null || positions.error !== null || problems.error !== null) {
    return (
      <>
        <PageHeader title="Sinh bằng AI" actions={back} />
        <ErrorState message={topics.error ?? positions.error ?? problems.error ?? ""} />
      </>
    );
  }

  const meta = previous?.data?.meta ?? null;
  const initial: DraftFormValues = {
    kind: meta?.kind ?? (first(params.kind) === "TESTCASES" || presetProblem ? "TESTCASES" : "PROBLEM"),
    topicId: meta?.topicId ?? "",
    jobPositionId: meta?.jobPositionId ?? "",
    difficulty: meta?.difficulty || "MEDIUM",
    problemId: meta?.problemId ?? presetProblem,
    constraints: meta?.constraints ?? "",
    request: meta?.request ?? "",
  };
  const options: ProblemOption[] = [...problems.data.items];

  if (initial.problemId && !options.some((problem) => problem.id === initial.problemId)) {
    const target = await load<ProblemOption>(`/admin/problems/${encodeURIComponent(initial.problemId)}`);

    if (target.data) {
      options.unshift({ id: target.data.id, title: target.data.title });
    }
  }

  const toOption = (row: Row): Option => ({ id: row.id, name: row.name });

  return (
    <>
      <PageHeader
        title="Sinh bằng AI"
        description={
          meta
            ? "Tham số lấy từ yêu cầu trước. Sinh lại sẽ tạo một yêu cầu mới; bản nháp cũ được giữ nguyên."
            : "Nhập tham số, AI sẽ đề xuất một bản nháp để bạn xem lại. Chưa có gì vào ngân hàng bài toán cho đến khi bạn duyệt."
        }
        actions={back}
      />
      <NewDraftForm
        key={`${from}-${presetProblem}`}
        topics={topics.data.map(toOption)}
        positions={positions.data.map(toOption)}
        problems={options}
        initial={initial}
      />
    </>
  );
}
