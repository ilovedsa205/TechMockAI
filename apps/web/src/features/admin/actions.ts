"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { AdminUser } from "@/types/api";

export type StatusState = { errors?: string[]; message?: string };

export async function setUserStatusAction(_: StatusState, data: FormData): Promise<StatusState> {
  await requireUser("ADMIN");
  const id = data.get("id");
  const status = data.get("status");
  if (typeof id !== "string" || (status !== "ACTIVE" && status !== "LOCKED")) {
    return { errors: ["Yêu cầu cập nhật tài khoản không hợp lệ."] };
  }
  if (status === "LOCKED" && data.get("confirmed") !== "yes") {
    return { errors: ["Vui lòng xác nhận trước khi khóa tài khoản."] };
  }
  let result: Pick<AdminUser, "id" | "email" | "status">;
  try {
    result = await api(`/admin/users/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      auth: true,
      body: { status },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    return { errors: error instanceof ApiError ? error.messages : ["Không thể cập nhật trạng thái. Vui lòng thử lại sau."] };
  }
  revalidatePath("/admin/users");
  return { message: result.status === "LOCKED" ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản." };
}

export type GrantState = { errors?: string[]; message?: string };

/** UC29 flow 3c - grant (or renew) an entitlement period from an active plan; the API refuses while one is still usable. */
export async function grantEntitlementAction(_: GrantState, data: FormData): Promise<GrantState> {
  await requireUser("ADMIN");
  const id = data.get("id");
  const planId = data.get("planId");

  if (typeof id !== "string" || typeof planId !== "string" || planId === "") {
    return { errors: ["Vui lòng chọn gói dịch vụ cần cấp."] };
  }

  try {
    const granted = await api<{ planName: string }>(`/admin/users/${encodeURIComponent(id)}/entitlements`, {
      method: "POST",
      auth: true,
      body: { planId },
    });

    revalidatePath("/admin/users");

    return { message: `Đã cấp kỳ quyền gói ${granted.planName}.` };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");

    return { errors: error instanceof ApiError ? error.messages : ["Không thể cấp kỳ quyền. Vui lòng thử lại sau."] };
  }
}
