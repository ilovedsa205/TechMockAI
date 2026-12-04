"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { CatalogState } from "./types";

export async function catalogAction(_: CatalogState, data: FormData): Promise<CatalogState> {
  await requireUser("ADMIN");
  const kind = data.get("kind");
  const operation = data.get("operation");
  const id = String(data.get("id") ?? "");
  if ((kind !== "topics" && kind !== "positions") || !["save", "status", "delete"].includes(String(operation))) return { errors: ["Yêu cầu không hợp lệ."] };
  if (operation !== "save" && !id) return { errors: ["Thiếu mã danh mục."] };
  if (operation === "delete" && data.get("confirmed") !== "yes") return { errors: ["Vui lòng xác nhận xóa danh mục."] };
  const name = String(data.get("name") ?? "").trim();
  const description = String(data.get("description") ?? "").trim();
  if (operation === "save") {
    const fields: NonNullable<CatalogState["fields"]> = {};
    if (!name || name.length > 150) fields.name = "Tên bắt buộc, tối đa 150 ký tự.";
    if (kind === "topics" && !description) fields.description = "Chủ đề phải có mô tả.";
    if (Object.keys(fields).length) return { fields };
  }
  try {
    const path = `/admin/catalog/${kind}${id ? `/${encodeURIComponent(id)}` : ""}`;
    if (operation === "delete") await api(path, { method: "DELETE", auth: true });
    else if (operation === "status") await api(`${path}/status`, { method: "PATCH", auth: true, body: { isActive: data.get("isActive") === "true" } });
    else await api(path, {
      method: id ? "PUT" : "POST", auth: true,
      body: {
        name, description: description || (kind === "topics" ? "" : null), isActive: data.get("isActive") === "on",
        ...(kind === "topics" ? { sampleContent: String(data.get("sampleContent") ?? "") || null, samplePositionId: String(data.get("samplePositionId") ?? "") || null, isPublicSample: data.get("isPublicSample") === "on" } : {}),
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (operation === "save" && error instanceof ApiError && error.status === 409 && error.messages.some((message) => message.startsWith("Tên"))) return { fields: { name: error.messages.join(" ") } };
    return { errors: error instanceof ApiError ? error.messages : ["Không thể lưu thay đổi. Vui lòng thử lại."] };
  }
  revalidatePath("/admin/catalog");
  revalidatePath("/topics");
  return { message: operation === "delete" ? "Đã xóa danh mục." : "Đã lưu danh mục." };
}
