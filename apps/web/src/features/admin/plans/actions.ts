"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export type PlanState = { errors?: string[] };

export async function savePlanAction(_: PlanState, form: FormData): Promise<PlanState> {
  await requireUser("ADMIN");
  const text = (name: string) => String(form.get(name) ?? "");
  const limit = (name: string) => text(name).trim() === "" ? null : Number(text(name));
  const id = text("id");
  const sessionLimit = limit("sessionLimit");
  const hintLimit = limit("hintLimit");
  const durationDays = limit("durationDays");
  if ([sessionLimit, hintLimit, durationDays].some((value) => value !== null && !Number.isSafeInteger(value))) {
    return { errors: ["Hạn mức và thời hạn phải là số nguyên hoặc để trống."] };
  }
  try {
    await api(id ? `/admin/plans/${encodeURIComponent(id)}` : "/admin/plans", {
      auth: true, method: id ? "PUT" : "POST",
      body: {
        code: text("code"), name: text("name"), benefits: text("benefits"),
        publishedPrice: text("publishedPrice"), currencyCode: text("currencyCode"),
        sessionLimit, hintLimit, durationDays,
        isPublic: form.get("isPublic") === "on", isDefault: form.get("isDefault") === "on",
        isActive: form.get("isActive") === "on",
        confirmReplaceDefault: form.get("confirmReplaceDefault") === "on",
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    return { errors: error instanceof ApiError ? error.messages : ["Không thể lưu gói dịch vụ. Vui lòng thử lại."] };
  }
  revalidatePath("/admin/plans");
  revalidatePath("/");
  redirect("/admin/plans?saved=1");
}

export async function deletePlanAction(_: PlanState, form: FormData): Promise<PlanState> {
  await requireUser("ADMIN");
  if (form.get("confirmed") !== "yes") return { errors: ["Vui lòng xác nhận xóa gói dịch vụ."] };
  const id = String(form.get("id") ?? "");
  try {
    await api(`/admin/plans/${encodeURIComponent(id)}`, { auth: true, method: "DELETE" });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    return { errors: error instanceof ApiError ? error.messages : ["Không thể xóa gói dịch vụ. Vui lòng thử lại."] };
  }
  revalidatePath("/admin/plans");
  revalidatePath("/");
  redirect("/admin/plans?deleted=1");
}
