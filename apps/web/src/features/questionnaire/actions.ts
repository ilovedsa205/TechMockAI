"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/features/auth/actions";
import { api, ApiError } from "@/lib/api";
import type { QuestionnaireSummary } from "@/types/interview";

export type SurveyState = FormState & { message?: string };

const LEVELS = ["STUDENT", "JUNIOR", "MID", "SENIOR"];

function fail(error: unknown, values?: Record<string, string>): SurveyState {
  if (error instanceof ApiError) {
    if (error.status === 401) redirect("/login");

    return { errors: error.messages, values };
  }

  return { errors: ["Không thể kết nối tới máy chủ. Vui lòng thử lại."], values };
}

/** D-01 - send the questionnaire; the API stores it, asks the AI for a summary and returns the stored row. */
export async function submitQuestionnaireAction(_: SurveyState, form: FormData): Promise<SurveyState> {
  const values = {
    level: String(form.get("level") ?? ""),
    yearsExperience: String(form.get("yearsExperience") ?? ""),
    languages: String(form.get("languages") ?? ""),
    strengths: String(form.get("strengths") ?? ""),
    goals: String(form.get("goals") ?? ""),
    weeklyHours: String(form.get("weeklyHours") ?? ""),
    consent: form.get("consent") === "on" ? "on" : "",
  };
  const requestKey = String(form.get("requestKey") ?? "");
  const errors: string[] = [];
  const years = Number(values.yearsExperience);
  const hours = Number(values.weeklyHours);
  const languages = values.languages
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (!LEVELS.includes(values.level)) errors.push("Hãy chọn trình độ hiện tại.");
  if (values.yearsExperience.trim() === "" || !Number.isFinite(years) || years < 0 || years > 40) errors.push("Số năm kinh nghiệm phải từ 0 đến 40.");
  if (languages.length === 0) errors.push("Hãy nhập ít nhất một ngôn ngữ lập trình.");
  if (languages.length > 10) errors.push("Chỉ nhập tối đa 10 ngôn ngữ.");
  if (languages.some((item) => item.length > 40)) errors.push("Mỗi ngôn ngữ tối đa 40 ký tự.");
  if (values.strengths.length > 1000) errors.push("Điểm mạnh tối đa 1000 ký tự.");
  if (values.goals.length > 1000) errors.push("Mục tiêu tối đa 1000 ký tự.");
  if (!Number.isInteger(hours) || hours < 1 || hours > 80) errors.push("Số giờ luyện tập mỗi tuần phải là số nguyên từ 1 đến 80.");
  if (!values.consent) errors.push("Bạn cần đồng ý cho hệ thống xử lý phiếu khảo sát để tiếp tục.");
  if (requestKey === "") errors.push("Không gửi được phiếu, hãy thử lại.");

  if (errors.length > 0) {
    return { errors, values };
  }

  let id: string;

  try {
    id = (
      await api<QuestionnaireSummary>("/questionnaires", {
        method: "POST",
        auth: true,
        body: {
          questionnaireVersion: "v1",
          requestKey,
          consent: true,
          answers: {
            level: values.level,
            yearsExperience: years,
            languages,
            strengths: values.strengths.trim(),
            goals: values.goals.trim(),
            weeklyHours: hours,
          },
        },
      })
    ).id;
  } catch (error) {
    return fail(error, values);
  }

  revalidatePath("/survey");
  redirect(`/survey/${id}`);
}

export async function analyzeQuestionnaireAction(_: SurveyState, form: FormData): Promise<SurveyState> {
  const id = String(form.get("id") ?? "");

  try {
    await api(`/questionnaires/${encodeURIComponent(id)}/analyze`, { method: "POST", auth: true });
  } catch (error) {
    return fail(error);
  }

  revalidatePath(`/survey/${id}`);
  revalidatePath("/survey");

  return { message: "Đã gửi phân tích lại." };
}

/** The user's reviewed (and possibly corrected) summary becomes the confirmed snapshot sessions may use. */
export async function confirmQuestionnaireAction(_: SurveyState, form: FormData): Promise<SurveyState> {
  const id = String(form.get("id") ?? "");
  const lines = (name: string) =>
    String(form.get(name) ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  const data = {
    summary: String(form.get("summary") ?? "").trim(),
    skills: lines("skills"),
    interviewFocus: lines("interviewFocus"),
  };

  try {
    await api(`/questionnaires/${encodeURIComponent(id)}/confirmations`, { method: "POST", auth: true, body: { data } });
  } catch (error) {
    return fail(error, { summary: String(form.get("summary") ?? ""), skills: String(form.get("skills") ?? ""), interviewFocus: String(form.get("interviewFocus") ?? "") });
  }

  revalidatePath(`/survey/${id}`);
  revalidatePath("/survey");
  revalidatePath("/interview/new");

  return { message: "Đã xác nhận. Bạn có thể chọn phiếu khảo sát này khi tạo phiên phỏng vấn." };
}
