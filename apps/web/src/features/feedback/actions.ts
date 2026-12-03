"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";

import { feedbackTypes, splitFieldErrors, type FeedbackReceipt, type FeedbackType } from "./types";

export type SubmitFeedbackState = {
  revision: number;
  values?: { type: FeedbackType; content: string };
  errors?: string[];
  fieldErrors?: ReturnType<typeof splitFieldErrors>["fields"];
  receipt?: FeedbackReceipt;
};

/** UC19 - the form only ever posts for the signed-in user; the API re-checks every context id. */
export async function submitFeedbackAction(
  previous: SubmitFeedbackState,
  data: FormData,
): Promise<SubmitFeedbackState> {
  await requireUser("USER");
  const text = (key: string) => {
    const value = data.get(key);
    return typeof value === "string" ? value : "";
  };
  const revision = previous.revision + 1;
  const rawType = text("type");
  const type = feedbackTypes.find((candidate) => candidate === rawType);
  const content = text("content");
  const values = { type: type ?? "GENERAL", content };

  if (!type) {
    return { revision, values, fieldErrors: { type: "Vui lòng chọn loại phản hồi." } };
  }

  const requestKey = text("requestKey");
  const problemId = text("problemId");
  const questionId = text("questionId");

  try {
    const receipt = await api<FeedbackReceipt>("/feedback", {
      method: "POST",
      auth: true,
      body: {
        requestKey,
        type,
        content,
        ...(problemId ? { problemId } : {}),
        ...(questionId ? { questionId } : {}),
      },
    });

    revalidatePath("/feedback");
    return { revision, receipt };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");

    const messages =
      error instanceof ApiError
        ? error.messages
        : ["Chưa gửi được phản hồi. Nội dung của bạn vẫn được giữ lại, hãy thử gửi lại."];
    const { fields, general } = splitFieldErrors(messages);
    // Context the API refused is shown as a notice above the form, not under a field the user cannot edit.
    const context = [fields.problemId, fields.questionId].filter((message): message is string => Boolean(message));

    return {
      revision,
      values,
      errors: [...general, ...context],
      fieldErrors: { type: fields.type, content: fields.content },
    };
  }
}
