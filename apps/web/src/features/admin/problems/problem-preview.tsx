import { difficultyLabels, type AdminTestCase } from "./types";

/** How the problem reads for a user (same structure as /problems/[id]); only Sample cases are shown. */
export function ProblemPreview({ title, description, constraints, difficulty, topic, position, samples }: {
  title: string; description: string; constraints: string; difficulty: string; topic?: string; position?: string; samples: AdminTestCase[];
}) {
  return (
    <article className="panel space-y-6 p-6" aria-label="Xem trước bài toán">
      <header className="space-y-2">
        <h2 className="text-xl font-semibold">{title.trim() || "Chưa có tiêu đề"}</h2>
        <p className="text-sm text-muted-foreground">
          {[difficultyLabels[difficulty], topic, position].filter(Boolean).join(", ") || "Chưa chọn độ khó, chủ đề và vị trí"}
        </p>
      </header>
      <section className="space-y-2">
        <h3 className="font-medium">Đề bài</h3>
        <p className="whitespace-pre-wrap text-sm leading-7">{description.trim() || "Chưa có nội dung đề bài."}</p>
      </section>
      {constraints.trim() && (
        <section className="space-y-2">
          <h3 className="font-medium">Ràng buộc</h3>
          <p className="whitespace-pre-wrap text-sm leading-7">{constraints}</p>
        </section>
      )}
      <section className="space-y-3">
        <h3 className="font-medium">Ví dụ</h3>
        {samples.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có Test Case mẫu nên người dùng chưa thấy ví dụ nào.</p>
        ) : (
          samples.map((test) => (
            <div key={test.id} className="grid gap-4 border-t border-border pt-3 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-sm font-medium">Đầu vào</p>
                <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-sm">{test.inputData}</pre>
              </div>
              <div>
                <p className="mb-1.5 text-sm font-medium">Đầu ra</p>
                <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-sm">{test.expectedOutput}</pre>
              </div>
            </div>
          ))
        )}
      </section>
    </article>
  );
}
