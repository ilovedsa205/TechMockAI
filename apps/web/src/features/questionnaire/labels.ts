import type { QuestionnaireLevel, QuestionnaireSummary } from "@/types/interview";

export const LEVEL_LABELS: Record<QuestionnaireLevel, string> = {
  STUDENT: "Sinh viên",
  JUNIOR: "Mới đi làm (Junior)",
  MID: "Có kinh nghiệm (Middle)",
  SENIOR: "Giàu kinh nghiệm (Senior)",
};

export const STATUS_PILLS: Record<QuestionnaireSummary["status"], { text: string; tone: string }> = {
  SUBMITTED: { text: "Chưa phân tích", tone: "pill-neutral" },
  ANALYZED: { text: "Chờ bạn xác nhận", tone: "pill-warning" },
  CONFIRMED: { text: "Đã xác nhận", tone: "pill-success" },
  FAILED: { text: "Phân tích lỗi", tone: "pill-danger" },
};

export const FAILURE_TEXT: Record<string, string> = {
  AI_NOT_CONFIGURED: "Dịch vụ AI chưa được cấu hình.",
  AI_TIMEOUT: "Dịch vụ AI phản hồi quá chậm.",
  AI_BAD_OUTPUT: "AI trả về kết quả không đúng định dạng.",
  AI_ERROR: "Dịch vụ AI đang gặp lỗi.",
  AI_NO_PROMPT: "Chưa có mẫu prompt phân tích phiếu khảo sát còn hiệu lực.",
  ANALYZE_ERROR: "Đã xảy ra lỗi khi phân tích.",
};
