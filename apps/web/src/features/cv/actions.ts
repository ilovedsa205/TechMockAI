"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/features/auth/actions";
import { api, ApiError } from "@/lib/api";
import type { ResumeSummary } from "@/types/interview";

export type CvState = FormState & { message?: string };

function fail(error: unknown): CvState {
  if (error instanceof ApiError) {
    if (error.status === 401) redirect("/login");

    return { errors: error.messages };
  }

  return { errors: ["Không thể kết nối tới máy chủ. Vui lòng thử lại."] };
}

/** UC08 - upload a PDF/DOCX with explicit consent; the API extracts text and asks the AI to structure it. */
export async function uploadResumeAction(_: CvState, form: FormData): Promise<CvState> {
  const file = form.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { errors: ["Vui lòng chọn tệp CV (PDF hoặc DOCX)."] };
  }

  if (form.get("consent") !== "on") {
    return { errors: ["Bạn cần đồng ý cho hệ thống xử lý CV để tiếp tục."] };
  }

  const body = new FormData();

  body.set("file", file, file.name);
  body.set("consent", "true");

  let id: string;

  try {
    id = (await api<ResumeSummary>("/resumes", { method: "POST", auth: true, body })).id;
  } catch (error) {
    return fail(error);
  }

  revalidatePath("/cv");
  redirect(`/cv/${id}`);
}

export async function analyzeResumeAction(_: CvState, form: FormData): Promise<CvState> {
  const id = String(form.get("id") ?? "");

  try {
    await api(`/resumes/${encodeURIComponent(id)}/analyze`, { method: "POST", auth: true });
  } catch (error) {
    return fail(error);
  }

  revalidatePath(`/cv/${id}`);

  return { message: "Đã gửi phân tích lại." };
}

/** The user's reviewed (and possibly corrected) data becomes the confirmed snapshot sessions may use. */
export async function confirmResumeAction(_: CvState, form: FormData): Promise<CvState> {
  const id = String(form.get("id") ?? "");
  const lines = (name: string) =>
    String(form.get(name) ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  const data = {
    summary: String(form.get("summary") ?? "").trim(),
    skills: lines("skills"),
    experience: lines("experience").map((line) => {
      const [role, ...rest] = line.split("|");

      return { role: (role ?? "").trim(), detail: rest.join("|").trim() };
    }),
    education: lines("education"),
    interviewFocus: lines("interviewFocus"),
  };

  try {
    await api(`/resumes/${encodeURIComponent(id)}/confirmations`, { method: "POST", auth: true, body: { data } });
  } catch (error) {
    return fail(error);
  }

  revalidatePath(`/cv/${id}`);
  revalidatePath("/cv");

  return { message: "Đã xác nhận. Bạn có thể chọn CV này khi tạo phiên phỏng vấn." };
}

export async function deleteResumeAction(_: CvState, form: FormData): Promise<CvState> {
  const id = String(form.get("id") ?? "");

  if (form.get("confirmed") !== "yes") {
    return { errors: ["Hãy tích ô xác nhận trước khi xóa."] };
  }

  try {
    await api(`/resumes/${encodeURIComponent(id)}`, { method: "DELETE", auth: true });
  } catch (error) {
    return fail(error);
  }

  revalidatePath("/cv");
  redirect("/cv");
}
