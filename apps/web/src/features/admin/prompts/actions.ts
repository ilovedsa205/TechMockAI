"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { attempt } from "@/features/admin/shared/api-call";
import type { FormState } from "@/features/admin/shared/format";
import { requireUser } from "@/lib/auth";

import type { PreviewState, PromptTemplateDetail } from "./types";

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function createTemplateAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  const result = await attempt<PromptTemplateDetail>(
    "/admin/prompts",
    {
      method: "POST",
      body: {
        code: text(form, "code"),
        name: text(form, "name"),
        purpose: text(form, "purpose"),
        content: text(form, "content"),
        aiConfigurationId: text(form, "aiConfigurationId"),
      },
    },
    "Không thể tạo mẫu prompt. Vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/prompts");
  redirect(`/admin/prompts/${result.data.id}?created=1`);
}

export async function publishVersionAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  const id = text(form, "id");
  const result = await attempt<PromptTemplateDetail>(
    `/admin/prompts/${encodeURIComponent(id)}/versions`,
    { method: "POST", body: { content: text(form, "content"), aiConfigurationId: text(form, "aiConfigurationId") } },
    "Không thể phát hành phiên bản. Nội dung đang soạn được giữ nguyên, vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/prompts");
  redirect(`/admin/prompts/${encodeURIComponent(id)}?published=${result.data.versions[0]?.versionNumber ?? 1}`);
}

export async function setTemplateStatusAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  const id = text(form, "id");
  const isActive = text(form, "isActive") === "true";

  if (!isActive && form.get("confirmed") !== "yes") {
    return { errors: ["Vui lòng xác nhận trước khi ngừng dùng mẫu."] };
  }

  const result = await attempt<PromptTemplateDetail>(
    `/admin/prompts/${encodeURIComponent(id)}/status`,
    { method: "PATCH", body: { isActive } },
    "Không thể đổi trạng thái mẫu. Vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/prompts");
  revalidatePath(`/admin/prompts/${id}`);

  return { message: isActive ? "Đã bật lại mẫu." : "Đã ngừng dùng mẫu. Lịch sử phiên bản được giữ nguyên." };
}

/** Render with sample data. Calls the API preview endpoint, never the AI. */
export async function previewPromptAction(purpose: string, content: string): Promise<PreviewState> {
  await requireUser("ADMIN");
  const result = await attempt<NonNullable<PreviewState["result"]>>(
    "/admin/prompts/preview",
    { method: "POST", body: { purpose, content } },
    "Không thể dựng bản xem trước.",
  );

  return result.ok ? { result: result.data } : { errors: result.errors };
}

export async function createConfigurationAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  let parameters: unknown;

  try {
    parameters = JSON.parse(text(form, "parameters") || "{}");
  } catch {
    return { errors: ['Tham số không phải JSON hợp lệ. Ví dụ: {"temperature": 0.4, "max_tokens": 2000}.'] };
  }

  if (typeof parameters !== "object" || parameters === null || Array.isArray(parameters)) {
    return { errors: ["Tham số phải là một đối tượng JSON, không phải mảng hay giá trị đơn."] };
  }

  const result = await attempt(
    "/admin/prompts/configurations",
    { method: "POST", body: { providerName: text(form, "providerName"), modelName: text(form, "modelName"), parameters } },
    "Không thể tạo cấu hình AI. Vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/prompts", "layout");
  redirect("/admin/prompts/configurations?created=1");
}

export async function setConfigurationStatusAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  const isActive = text(form, "isActive") === "true";

  if (!isActive && form.get("confirmed") !== "yes") {
    return { errors: ["Vui lòng xác nhận trước khi ngừng dùng cấu hình."] };
  }

  const result = await attempt(
    `/admin/prompts/configurations/${encodeURIComponent(text(form, "id"))}/status`,
    { method: "PATCH", body: { isActive } },
    "Không thể đổi trạng thái cấu hình. Vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/prompts", "layout");

  return { message: isActive ? "Đã bật lại cấu hình." : "Đã ngừng dùng cấu hình." };
}
