export type FeedbackType = "QUESTION" | "PROBLEM" | "GENERAL";
export type FeedbackStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "REJECTED";

export const feedbackTypes: FeedbackType[] = ["QUESTION", "PROBLEM", "GENERAL"];
export const feedbackStatuses: FeedbackStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED", "REJECTED"];

export const typeLabels: Record<FeedbackType, string> = {
  QUESTION: "Lỗi câu hỏi",
  PROBLEM: "Lỗi bài toán",
  GENERAL: "Phản hồi chung",
};

export const statusLabels: Record<FeedbackStatus, string> = {
  OPEN: "Mới tiếp nhận",
  IN_PROGRESS: "Đang xử lý",
  RESOLVED: "Đã xử lý",
  REJECTED: "Không phù hợp",
};

export const statusPills: Record<FeedbackStatus, string> = {
  OPEN: "pill-neutral",
  IN_PROGRESS: "pill-warning",
  RESOLVED: "pill-success",
  REJECTED: "pill-danger",
};

export const CONTENT_MAX = 4000;

export type FeedbackReceipt = {
  id: string;
  referenceCode: string;
  type: FeedbackType;
  status: FeedbackStatus;
  createdAt: string;
  duplicate: boolean;
};

export type MyFeedback = {
  id: string;
  referenceCode: string;
  type: FeedbackType;
  status: FeedbackStatus;
  content: string;
  resolutionResult: string | null;
  createdAt: string;
  resolvedAt: string | null;
  problem: { id: string; title: string } | null;
  questionPreview: string | null;
};

export type QuestionContext = { id: string; content: string };

export type AdminFeedbackRow = {
  id: string;
  referenceCode: string;
  type: FeedbackType;
  status: FeedbackStatus;
  preview: string;
  createdAt: string;
  resolvedAt: string | null;
  sender: { id: string; fullName: string; email: string };
};

export type AdminFeedbackDetail = {
  id: string;
  referenceCode: string;
  type: FeedbackType;
  status: FeedbackStatus;
  content: string;
  resolutionResult: string | null;
  /** Revision counter: the admin form sends the value it showed so a concurrent update is detected. */
  revision: number;
  createdAt: string;
  resolvedAt: string | null;
  sender: { id: string; fullName: string; email: string };
  assignedAdmin: { id: string; fullName: string } | null;
  problem: { id: string; title: string; status: string } | null;
  question: { id: string; content: string } | null;
};

const dateTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDateTime(value: string): string {
  return dateTime.format(new Date(value));
}

/** Server messages for one field look like "content: Nội dung không được để trống." */
export function splitFieldErrors(messages: string[]): {
  fields: Partial<Record<"type" | "content" | "problemId" | "questionId" | "status" | "resolutionResult", string>>;
  general: string[];
} {
  const fields: Partial<Record<"type" | "content" | "problemId" | "questionId" | "status" | "resolutionResult", string>> = {};
  const general: string[] = [];

  for (const message of messages) {
    const match = /^(type|content|problemId|questionId|status|resolutionResult): ([\s\S]+)$/.exec(message);

    if (match) {
      fields[match[1] as keyof typeof fields] ??= match[2];
    } else {
      general.push(message);
    }
  }

  return { fields, general };
}
