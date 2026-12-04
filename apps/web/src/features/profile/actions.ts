"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import type { Profile } from "@/types/api";

export type ProfileValues = {
  fullName: string;
  phone: string;
  skills: string;
  desiredPositionId: string;
};

export type ProfileState = {
  errors?: string[];
  values?: ProfileValues;
  profile?: Profile;
  saved?: boolean;
  revision: number;
};

export async function saveProfileAction(previous: ProfileState, data: FormData): Promise<ProfileState> {
  const text = (key: string) => {
    const value = data.get(key);
    return typeof value === "string" ? value : "";
  };
  const values: ProfileValues = {
    fullName: text("fullName"),
    phone: text("phone"),
    skills: text("skills"),
    desiredPositionId: text("desiredPositionId"),
  };
  const revision = previous.revision + 1;
  let profile: Profile;

  await requireUser("USER");
  try {
    profile = await api<Profile>("/profile", {
      method: "PATCH",
      auth: true,
      body: {
        fullName: values.fullName,
        phone: values.phone.trim() || null,
        skills: values.skills.trim() || null,
        desiredPositionId: values.desiredPositionId || null,
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    return {
      revision,
      values,
      profile: previous.profile,
      errors: error instanceof ApiError ? error.messages : ["Không thể lưu hồ sơ. Vui lòng thử lại sau."],
    };
  }

  revalidatePath("/profile");
  revalidatePath("/", "layout");
  return { revision, profile, saved: true };
}
