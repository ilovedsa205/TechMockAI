"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export type AdminProfileState = { errors?: string[]; fullName?: string; saved?: boolean };

/** The admin edits only their own display name; the API takes the account from the session, never from the form. */
export async function saveAdminProfileAction(_: AdminProfileState, data: FormData): Promise<AdminProfileState> {
  await requireUser("ADMIN");
  const value = data.get("fullName");
  const fullName = typeof value === "string" ? value : "";

  try {
    const profile = await api<{ fullName: string }>("/admin/profile", { method: "PATCH", auth: true, body: { fullName } });

    revalidatePath("/", "layout");

    return { fullName: profile.fullName, saved: true };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");

    return {
      fullName,
      errors: error instanceof ApiError ? error.messages : ["Không thể lưu thông tin. Vui lòng thử lại sau."],
    };
  }
}
