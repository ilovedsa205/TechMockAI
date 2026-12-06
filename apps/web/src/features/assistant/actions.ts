"use server";

import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";

export type AssistantAnswer = {
  answer: string;
  /** AI: written by an external model. LOCAL: found by the built-in knowledge search in the question bank and the system document. */
  source: "AI" | "LOCAL";
  aiError: string | null;
  /** Other curated questions close to the one asked, offered apart from the answer. */
  related?: string[];
};

export type AskOutcome = { ok: true; value: AssistantAnswer } | { ok: false; error: string };

export async function askAssistantAction(question: string): Promise<AskOutcome> {
  try {
    return { ok: true, value: await api<AssistantAnswer>("/assistant/ask", { method: "POST", auth: true, body: { question } }) };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/login");

      return { ok: false, error: error.messages.join(" ") };
    }

    return { ok: false, error: "Không thể kết nối tới máy chủ. Vui lòng thử lại." };
  }
}
