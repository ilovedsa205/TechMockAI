import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DifficultyBadge } from "@/features/coding/difficulty-badge";
import { FavoriteButton } from "@/features/coding/favorite-button";
import { PracticePanel } from "@/features/coding/practice-panel";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { ProblemDetail } from "@/types/api";

export const metadata: Metadata = { title: "Chi tiết bài toán" };

export default async function ProblemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser("USER");
  const { id } = await params;
  let problem: ProblemDetail;

  try {
    problem = await api<ProblemDetail>(`/problems/${encodeURIComponent(id)}`, {
      auth: true,
    });
  } catch (error) {
    // Hidden, removed or malformed ids all read as "not found" to the user.
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      notFound();
    }

    throw error;
  }

  return (
    <article className="max-w-3xl space-y-6">
      <Link href="/problems" className="link text-sm">
        Quay lại danh sách
      </Link>

      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{problem.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Chủ đề {problem.topic.name}. Vị trí {problem.jobPosition.name}.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <DifficultyBadge difficulty={problem.difficulty} />
          <FavoriteButton problemId={problem.id} isFavorite={problem.isFavorite} />
        </div>
      </header>

      <section aria-labelledby="statement-title" className="panel p-5">
        <h2 id="statement-title" className="text-lg font-semibold">Đề bài</h2>
        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7">{problem.description}</p>

        {problem.constraints && (
          <>
            <h3 className="mt-6 text-sm font-medium">Ràng buộc</h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7">{problem.constraints}</p>
          </>
        )}
      </section>

      {problem.testCases.length > 0 && (
        <section aria-labelledby="examples-title" className="space-y-3">
          <h2 id="examples-title" className="text-lg font-semibold">Ví dụ</h2>

          {problem.testCases.map((testCase) => (
            <div key={testCase.id} className="panel grid gap-4 p-4 sm:grid-cols-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-muted-foreground">Đầu vào</p>
                <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-3 font-mono text-sm">{testCase.inputData}</pre>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-muted-foreground">Đầu ra</p>
                <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-3 font-mono text-sm">{testCase.expectedOutput}</pre>
              </div>
            </div>
          ))}
        </section>
      )}

      {problem.testCases.length > 0 && <PracticePanel problemId={problem.id} sampleCount={problem.testCases.length} testCount={problem.testCount} />}

      <p className="text-sm text-muted-foreground">
        Thấy đề sai hoặc thiếu? <Link href={`/feedback?type=PROBLEM&problemId=${problem.id}`} className="link">Báo lỗi bài toán này</Link>
      </p>
    </article>
  );
}
