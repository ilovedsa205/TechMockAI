"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { splitFieldErrors, type FeedbackStatus } from "@/features/feedback/types";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export type HandleFeedbackState = {
  revision: number;
  errors?: string[];
  resolutionError?: string;
  saved?: boolean;
  /** True when another admin changed the item first; the page is refreshed with their result. */
  conflict?: boolean;
};

const STATUSES: FeedbackStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED", "REJECTED"];

/** UC30 - save the handling of one feedback item; the API rejects the write if `expectedRevision` is stale. */
export async function handleFeedbackAction(
  previous: HandleFeedbackState,
  data: FormData,
): Promise<HandleFeedbackState> {
  await requireUser("ADMIN");
  const text = (key: string) => {
    const value = data.get(key);
    return typeof value === "string" ? value : "";
  };
  const revision = previous.revision + 1;
  const id = text("id");
  const status = STATUSES.find((candidate) => candidate === text("status"));
  const expectedRevision = Number(text("expectedRevision"));

  if (!id || !status || !Number.isSafeInteger(expectedRevision) || expectedRevision < 1) {
    return { revision, errors: ["Yêu cầu xử lý không hợp lệ. Vui lòng tải lại trang."] };
  }

  try {
    await api(`/admin/feedback/${encodeURIComponent(id)}`, {
      method: "PATCH",
      auth: true,
      body: { status, expectedRevision, resolutionResult: text("resolutionResult") },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");

    if (error instanceof ApiError && error.status === 409) {
      revalidatePath(`/admin/feedback/${id}`);
      revalidatePath("/admin/feedback");
      return { revision, conflict: true, errors: error.messages };
    }

    const messages =
      error instanceof ApiError
        ? error.messages
        : ["Chưa lưu được xử lý. Nội dung bạn nhập vẫn được giữ lại, hãy thử lại."];
    const { fields, general } = splitFieldErrors(messages);

    return {
      revision,
      errors: [...general, ...(fields.status ? [fields.status] : [])],
      resolutionError: fields.resolutionResult,
    };
  }

  revalidatePath(`/admin/feedback/${id}`);
  revalidatePath("/admin/feedback");
  revalidatePath("/admin/dashboard");
  return { revision, saved: true };
}
