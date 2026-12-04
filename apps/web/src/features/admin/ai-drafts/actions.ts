"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { attempt } from "@/features/admin/shared/api-call";
import type { FormState } from "@/features/admin/shared/format";
import { requireUser } from "@/lib/auth";

import type { DraftDetail } from "./types";

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

/** Creating a draft waits for the AI (up to a minute) and then opens the draft, whatever its outcome. */
export async function createDraftAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  const kind = text(form, "kind");
  const body =
    kind === "TESTCASES"
      ? { requestKey: text(form, "requestKey"), kind, problemId: text(form, "problemId"), constraints: text(form, "constraints"), request: text(form, "request") }
      : {
          requestKey: text(form, "requestKey"),
          kind,
          topicId: text(form, "topicId"),
          jobPositionId: text(form, "jobPositionId"),
          difficulty: text(form, "difficulty"),
          constraints: text(form, "constraints"),
          request: text(form, "request"),
        };
  const result = await attempt<DraftDetail>("/admin/ai-drafts", { method: "POST", body }, "Không thể tạo yêu cầu sinh nội dung. Vui lòng thử lại.");

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/ai-drafts");
  redirect(`/admin/ai-drafts/${result.data.id}`);
}

export async function approveDraftAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  const id = text(form, "id");
  let payload: unknown;

  try {
    payload = JSON.parse(text(form, "payload"));
  } catch {
    return { errors: ["Dữ liệu duyệt không hợp lệ. Vui lòng tải lại trang."] };
  }

  const fields = typeof payload === "object" && payload !== null ? payload : {};
  const result = await attempt<DraftDetail>(
    `/admin/ai-drafts/${encodeURIComponent(id)}/approve`,
    { method: "POST", body: { ...fields, reviewed: form.get("reviewed") === "yes" } },
    "Không thể lưu. Bản nháp AI được giữ nguyên để duyệt lại, vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/ai-drafts");
  revalidatePath("/admin/problems");
  redirect(`/admin/ai-drafts/${encodeURIComponent(id)}?approved=1`);
}

export async function rejectDraftAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");

  if (form.get("confirmed") !== "yes") {
    return { errors: ["Vui lòng xác nhận từ chối bản nháp."] };
  }

  const id = text(form, "id");
  const result = await attempt<DraftDetail>(
    `/admin/ai-drafts/${encodeURIComponent(id)}/reject`,
    { method: "POST", body: { confirmed: true } },
    "Không thể từ chối bản nháp. Vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/ai-drafts");
  redirect(`/admin/ai-drafts/${encodeURIComponent(id)}?rejected=1`);
}
