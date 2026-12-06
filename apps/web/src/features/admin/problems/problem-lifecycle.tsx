"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { FormErrors } from "@/features/auth/form-errors";
import { loadProblem, mutateProblem } from "./actions";
import { referenceLabels, type AdminProblem, type ProblemReferences, type ProblemStatus } from "./types";

type Step = "hide" | "restore" | "delete" | null;
type Subject = { id: string; title: string; status: ProblemStatus; updatedAt: string };

/**
 * Hide / restore / delete for one problem (UC24). Each action opens a confirmation that spells out
 * the consequence; deletion first looks up what still references the problem and, if anything does,
 * offers to hide it instead. In "list" mode results are reported through the URL notice, in "editor"
 * mode the parent receives the updated problem.
 */
export function ProblemLifecycle({
  problem,
  mode,
  onChanged,
}: {
  problem: Subject;
  mode: "list" | "editor";
  onChanged?: (problem: AdminProblem, message: string) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [step, setStep] = useState<Step>(null);
  const [references, setReferences] = useState<ProblemReferences | null>(null);
  const [errors, setErrors] = useState<string[]>();
  const [pending, startTransition] = useTransition();
  const [lookup, startLookup] = useTransition();

  const used = references ? Object.entries(references).filter(([, count]) => count > 0) : [];
  const hidden = problem.status === "HIDDEN";

  function close() {
    setStep(null);
    setErrors(undefined);
    setReferences(null);
  }

  function open(next: Exclude<Step, null>) {
    setErrors(undefined);
    setReferences(null);
    setStep(next);
    if (next === "delete") {
      startLookup(async () => {
        const result = await loadProblem(problem.id);
        if (result.problem?.references) setReferences(result.problem.references);
        else setErrors(result.errors ?? ["Không thể kiểm tra tham chiếu của bài toán."]);
      });
    }
  }

  function finish(notice: "hidden" | "restored" | "deleted") {
    if (mode === "list") {
      const next = new URLSearchParams(search);
      next.set("notice", notice);
      router.replace(`${pathname}?${next}`, { scroll: false });
    }
  }

  function changeStatus(action: "hide" | "restore") {
    startTransition(async () => {
      const result = await mutateProblem("status", problem.id, { expectedUpdatedAt: problem.updatedAt, confirmed: true, action });
      if (!result.problem) return setErrors(result.errors);
      close();
      onChanged?.(result.problem, action === "hide" ? "Đã ẩn bài toán." : `Đã hiện lại bài toán, trạng thái: ${result.problem.status === "PUBLISHED" ? "Công khai" : "Nháp"}.`);
      finish(action === "hide" ? "hidden" : "restored");
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await mutateProblem("delete", problem.id, { expectedUpdatedAt: problem.updatedAt, confirmed: true });
      if (!result.deleted) return setErrors(result.errors);
      close();
      if (mode === "editor") router.push("/admin/problems?notice=deleted");
      else finish("deleted");
    });
  }

  const referenced = references !== null && used.length > 0;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {hidden ? (
          <button type="button" className="btn btn-secondary btn-sm w-[4.5rem] px-0" onClick={() => open("restore")}>Hiện lại</button>
        ) : (
          <button type="button" className="btn btn-secondary btn-sm w-[4.5rem] px-0" onClick={() => open("hide")}>Ẩn</button>
        )}
        <button type="button" className="btn btn-secondary btn-sm text-destructive" onClick={() => open("delete")}>Xóa</button>
      </div>

      <ConfirmDialog
        open={step === "hide"}
        title={`Ẩn bài toán “${problem.title}”?`}
        confirmLabel="Ẩn bài toán"
        pendingLabel="Đang ẩn..."
        pending={pending}
        onConfirm={() => changeStatus("hide")}
        onCancel={close}
      >
        <p>Bài toán sẽ không còn xuất hiện trong ngân hàng bài toán của người dùng và không được chọn cho phiên phỏng vấn mới.</p>
        <p>Phiên phỏng vấn đã có, kết quả chạy code, danh sách yêu thích và báo cáo giữ nguyên. Bạn có thể hiện lại bất cứ lúc nào.</p>
        <FormErrors errors={errors} />
      </ConfirmDialog>

      <ConfirmDialog
        open={step === "restore"}
        title={`Hiện lại bài toán “${problem.title}”?`}
        confirmLabel="Hiện lại"
        pendingLabel="Đang xử lý..."
        pending={pending}
        onConfirm={() => changeStatus("restore")}
        onCancel={close}
      >
        <p>Nếu bài còn ít nhất một Test Case mẫu, bài trở lại Công khai và người dùng thấy ngay. Nếu không, bài về Nháp để bạn bổ sung Test Case.</p>
        <FormErrors errors={errors} />
      </ConfirmDialog>

      <ConfirmDialog
        open={step === "delete"}
        title={`Xóa bài toán “${problem.title}”?`}
        confirmLabel={referenced ? (hidden ? undefined : "Ẩn thay vì xóa") : "Xóa vĩnh viễn"}
        pendingLabel={referenced ? "Đang ẩn..." : "Đang xóa..."}
        tone={referenced ? "primary" : "danger"}
        pending={pending}
        confirmDisabled={references === null}
        onConfirm={references === null ? undefined : referenced ? () => changeStatus("hide") : remove}
        onCancel={close}
      >
        {lookup || (references === null && !errors) ? (
          <p className="text-muted-foreground">Đang kiểm tra những nơi đang dùng bài toán...</p>
        ) : references === null ? null : referenced ? (
          <>
            <p>Không thể xóa: bài toán đã được tham chiếu và xóa sẽ làm mất lịch sử.</p>
            <ul className="list-disc pl-5">
              {used.map(([key, count]) => (
                <li key={key}><span className="num">{count}</span> {referenceLabels[key as keyof ProblemReferences]}</li>
              ))}
            </ul>
            <p>{hidden ? "Bài toán đã ở trạng thái Ẩn, nên không còn xuất hiện với người dùng." : "Hãy ẩn bài toán để ngừng dùng nó mà vẫn giữ lịch sử."}</p>
          </>
        ) : (
          <>
            <p>Bài toán cùng toàn bộ Test Case của nó sẽ bị xóa vĩnh viễn khỏi ngân hàng bài toán và không thể khôi phục.</p>
            <p>Hiện chưa có phiên phỏng vấn, kết quả chạy, lượt yêu thích, phản hồi hay bản nháp AI nào dùng bài này. Hệ thống sẽ kiểm tra lại khi bạn xác nhận.</p>
          </>
        )}
        <FormErrors errors={errors} />
      </ConfirmDialog>
    </>
  );
}
