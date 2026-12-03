"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { attempt } from "@/features/admin/shared/api-call";
import type { FormState } from "@/features/admin/shared/format";
import { requireUser } from "@/lib/auth";

import type { RubricFormState, RubricVersionDetail } from "./types";

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function createRubricAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  const result = await attempt<RubricVersionDetail>(
    "/admin/rubrics",
    { method: "POST", body: { code: text(form, "code"), name: text(form, "name") } },
    "Không thể tạo rubric. Vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/rubrics");
  redirect(`/admin/rubrics/versions/${result.data.id}?created=1`);
}

export async function createDraftAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  const result = await attempt<RubricVersionDetail>(
    `/admin/rubrics/${encodeURIComponent(text(form, "rubricId"))}/versions`,
    { method: "POST" },
    "Không thể tạo bản nháp. Vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/rubrics");
  redirect(`/admin/rubrics/versions/${result.data.id}?drafted=1`);
}

/** Save the draft; with intent=publish, publish it right after (the draft is kept if publishing fails). */
export async function saveCriteriaAction(_: RubricFormState, form: FormData): Promise<RubricFormState> {
  await requireUser("ADMIN");
  const versionId = text(form, "versionId");
  const payload = text(form, "criteria");
  const publishing = text(form, "intent") === "publish";
  let criteria: unknown;

  try {
    criteria = JSON.parse(payload);
  } catch {
    return { errors: ["Dữ liệu tiêu chí không hợp lệ. Vui lòng tải lại trang."] };
  }

  if (publishing && form.get("confirmed") !== "yes") {
    return { errors: ["Vui lòng xác nhận công bố: phiên bản đã công bố không sửa được nữa."] };
  }

  const base = `/admin/rubrics/versions/${encodeURIComponent(versionId)}`;
  const saved = await attempt(`${base}/criteria`, { method: "PUT", body: { criteria } }, "Không thể lưu bản nháp. Vui lòng thử lại.");

  if (!saved.ok) {
    return { errors: saved.errors };
  }

  revalidatePath(base);
  revalidatePath("/admin/rubrics");

  if (!publishing) {
    return { message: "Đã lưu bản nháp. Bản nháp chưa được áp dụng cho phiên phỏng vấn mới.", saved: payload };
  }

  const published = await attempt(`${base}/publish`, { method: "POST" }, "Không thể công bố. Bản nháp đã được lưu, vui lòng thử lại.");

  if (!published.ok) {
    return { errors: published.errors, saved: payload };
  }

  revalidatePath(base);
  revalidatePath("/admin/rubrics");
  redirect(`${base}?published=1`);
}

export async function deleteDraftAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");

  if (form.get("confirmed") !== "yes") {
    return { errors: ["Vui lòng xác nhận hủy bản nháp."] };
  }

  const result = await attempt(
    `/admin/rubrics/versions/${encodeURIComponent(text(form, "versionId"))}`,
    { method: "DELETE", body: { confirmed: true } },
    "Không thể hủy bản nháp. Vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/rubrics");
  redirect("/admin/rubrics?deleted=1");
}

export async function setRubricStatusAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("ADMIN");
  const isActive = text(form, "isActive") === "true";

  if (!isActive && form.get("confirmed") !== "yes") {
    return { errors: ["Vui lòng xác nhận trước khi ngừng dùng rubric."] };
  }

  const result = await attempt(
    `/admin/rubrics/${encodeURIComponent(text(form, "id"))}/status`,
    { method: "PATCH", body: { isActive } },
    "Không thể đổi trạng thái rubric. Vui lòng thử lại.",
  );

  if (!result.ok) {
    return { errors: result.errors };
  }

  revalidatePath("/admin/rubrics");

  return { message: isActive ? "Đã bật lại rubric." : "Đã ngừng dùng rubric. Lịch sử được giữ nguyên." };
}
