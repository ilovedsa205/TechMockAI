"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import type { Language } from "@/types/interview";
import type { PracticeRun, ProblemSolutions } from "@/types/api";

export type FavoriteState = { ok: boolean; message: string } | null;

/** UC06 - add or remove a favourite; the form posts the desired next state. */
export async function setFavoriteAction(_previous: FavoriteState, formData: FormData): Promise<FavoriteState> {
  const problemId = String(formData.get("problemId") ?? "");
  const favorite = formData.get("favorite") === "true";

  try {
    await api(`/problems/${encodeURIComponent(problemId)}/favorite`, {
      method: favorite ? "PUT" : "DELETE",
      auth: true,
    });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/login");

      if (error.status === 404) {
        revalidatePath("/problems");

        return { ok: false, message: "Bài toán không còn khả dụng." };
      }
    }

    return { ok: false, message: "Không thể lưu yêu thích. Vui lòng thử lại." };
  }

  revalidatePath("/problems");

  return { ok: true, message: favorite ? "Đã lưu vào yêu thích" : "Đã bỏ yêu thích" };
}

export type PracticeOutcome = { ok: true; run: PracticeRun } | { ok: false; error: string };

/** Run code against a problem's tests for practice. Nothing is saved on the server. */
export async function practiceAction(problemId: string, body: { language: Language; sourceCode: string; scope: "SAMPLE" | "ALL" }): Promise<PracticeOutcome> {
  try {
    return { ok: true, run: await api<PracticeRun>(`/problems/${encodeURIComponent(problemId)}/practice`, { method: "POST", auth: true, body }) };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/login");

      return { ok: false, error: error.messages.join(" ") };
    }

    return { ok: false, error: "Không thể kết nối tới máy chủ. Vui lòng thử lại." };
  }
}

export type SolutionsOutcome = { ok: true; value: ProblemSolutions } | { ok: false; error: string };

/** The idea behind the solution and sample solutions; the page asks for them only when the learner wants to see them. */
export async function solutionsAction(problemId: string): Promise<SolutionsOutcome> {
  try {
    return { ok: true, value: await api<ProblemSolutions>(`/problems/${encodeURIComponent(problemId)}/solutions`, { auth: true }) };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/login");

      return { ok: false, error: error.messages.join(" ") };
    }

    return { ok: false, error: "Không thể kết nối tới máy chủ. Vui lòng thử lại." };
  }
}
