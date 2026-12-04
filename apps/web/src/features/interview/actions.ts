"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import type { FormState } from "@/features/auth/actions";
import type { InterviewState, Language, Optimization, RunView } from "@/types/interview";

/** Result shape for room actions: the client replaces its state with `value` or shows `error`. */
export type RoomResult<T> = { ok: true; value: T } | { ok: false; error: string; code?: string; status?: number };

async function guarded<T>(work: () => Promise<T>): Promise<RoomResult<T>> {
  try {
    return { ok: true, value: await work() };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/login");

      return { ok: false, error: error.messages.join(" "), code: error.code, status: error.status };
    }

    return { ok: false, error: "Không thể kết nối tới máy chủ. Vui lòng thử lại." };
  }
}

function sessionPath(id: string): string {
  return `/interview/sessions/${encodeURIComponent(id)}`;
}

/** UC07 - create a READY session, then open its start screen. */
export async function createSessionAction(_: FormState, form: FormData): Promise<FormState> {
  const values = {
    topicId: String(form.get("topicId") ?? ""),
    positionId: String(form.get("positionId") ?? ""),
    difficulty: String(form.get("difficulty") ?? ""),
    durationMinutes: String(form.get("durationMinutes") ?? ""),
    personalization: String(form.get("personalization") ?? ""),
  };
  // One select, one source: "cv:<id>" or "survey:<id>" (or empty); the API also rejects both at once.
  const [kind, ...rest] = values.personalization.split(":");
  const personalization = { kind, id: rest.join(":") };
  let id: string;

  try {
    const created = await api<{ id: string }>("/interview/sessions", {
      method: "POST",
      auth: true,
      body: {
        topicId: values.topicId,
        positionId: values.positionId,
        difficulty: values.difficulty,
        durationMinutes: Number(values.durationMinutes),
        ...(personalization.kind === "cv" ? { resumeConfirmationId: personalization.id } : {}),
        ...(personalization.kind === "survey" ? { questionnaireConfirmationId: personalization.id } : {}),
      },
    });

    id = created.id;
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/login");

      return { errors: error.messages, values };
    }

    return { errors: ["Không thể kết nối tới máy chủ. Vui lòng thử lại."], values };
  }

  revalidatePath("/interview");
  redirect(`/interview/${id}`);
}

export async function startSessionAction(id: string) {
  return guarded(() => api<InterviewState>(`${sessionPath(id)}/start`, { method: "POST", auth: true }));
}

export async function loadStateAction(id: string) {
  return guarded(() => api<InterviewState>(sessionPath(id), { auth: true }));
}

export async function advanceAction(id: string) {
  return guarded(() => api<InterviewState>(`${sessionPath(id)}/advance`, { method: "POST", auth: true }));
}

export async function answerAction(
  id: string,
  body: { questionId: string; requestKey: string; content?: string; sourceCode?: string; language?: Language },
) {
  return guarded(() => api<InterviewState>(`${sessionPath(id)}/answers`, { method: "POST", auth: true, body }));
}

export async function hintAction(id: string, body: { questionId: string; requestKey: string; draft?: string }) {
  return guarded(() => api<InterviewState>(`${sessionPath(id)}/hints`, { method: "POST", auth: true, body }));
}

export async function runAction(id: string, body: { questionId: string; requestKey: string; language: Language; sourceCode: string }) {
  return guarded(() => api<RunView>(`${sessionPath(id)}/runs`, { method: "POST", auth: true, body }));
}

export async function submitSessionAction(id: string, draft?: { sourceCode: string; language: Language }) {
  return guarded(async () => {
    const state = await api<InterviewState>(`${sessionPath(id)}/submit`, { method: "POST", auth: true, body: draft ?? {} });

    revalidatePath("/interview");

    return state;
  });
}

export async function retryReportAction(id: string) {
  return guarded(async () => {
    const result = await api<{ status: string }>(`${sessionPath(id)}/report/retry`, { method: "POST", auth: true });

    revalidatePath(`/interview/${id}/report`);

    return result;
  });
}

export async function optimizationAction(id: string, body: { answerId: string; requestKey: string }) {
  return guarded(async () => {
    const row = await api<Optimization>(`${sessionPath(id)}/optimizations`, { method: "POST", auth: true, body });

    revalidatePath(`/interview/${id}/report`);

    return row;
  });
}
