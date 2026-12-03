export type DraftStatus = "PENDING" | "READY" | "FAILED" | "APPROVED" | "REJECTED";
export type DraftKind = "PROBLEM" | "TESTCASES";

export const statusLabel: Record<DraftStatus, string> = {
  PENDING: "Đang xử lý",
  READY: "Chờ duyệt",
  FAILED: "Thất bại",
  APPROVED: "Đã duyệt",
  REJECTED: "Bị từ chối",
};

export const statusPill: Record<DraftStatus, string> = {
  PENDING: "pill-warning",
  READY: "pill-warning",
  FAILED: "pill-danger",
  APPROVED: "pill-success",
  REJECTED: "pill-neutral",
};

export const kindLabel: Record<DraftKind, string> = {
  PROBLEM: "Đề bài mới",
  TESTCASES: "Test Case cho bài có sẵn",
};

export const errorLabel: Record<string, string> = {
  AI_NOT_CONFIGURED: "Mẫu prompt sinh nội dung chưa chạy trên một mô hình ngôn ngữ: bộ AI tích hợp không tự viết được đề bài, hoặc máy chủ chưa có AI_API_KEY / AI_BASE_URL. Hãy gắn mẫu này vào một mô hình ở mục Prompt, Cấu hình AI.",
  AI_TIMEOUT: "Dịch vụ AI phản hồi quá lâu hoặc yêu cầu bị gián đoạn.",
  AI_BAD_OUTPUT: "AI trả về nội dung không đúng định dạng đề bài hoặc Test Case, nên không có gì được lưu.",
  AI_ERROR: "Không kết nối được dịch vụ AI hoặc dịch vụ trả về lỗi.",
  AI_NO_PROMPT: "Chưa có mẫu prompt sinh nội dung còn hiệu lực.",
};

export type DraftSummary = {
  id: string;
  status: DraftStatus;
  kind: DraftKind;
  topic: string;
  position: string;
  difficulty: string;
  request: string;
  errorCode: string | null;
  problemId: string | null;
  createdAt: string;
  reviewedAt: string | null;
  adminName: string;
};

export type ProposedCase = { visibility: "SAMPLE" | "HIDDEN"; input: string; expectedOutput: string };

export type DraftProposal = {
  kind: DraftKind;
  title?: string;
  description?: string;
  constraints?: string;
  testCases: ProposedCase[];
};

export type DraftDetail = DraftSummary & {
  meta: {
    kind: DraftKind;
    topicId: string | null;
    topic: string;
    jobPositionId: string | null;
    position: string;
    difficulty: string;
    constraints: string;
    request: string;
    problemId: string | null;
  } | null;
  proposal: DraftProposal | null;
  promptVersion: { versionNumber: number; code: string; name: string };
  resultProblem: { id: string; title: string; status: string } | null;
  target: { id: string; title: string; status: string; testCaseCount: number } | null;
  defaults: { timeLimitMs: number; memoryLimitKb: number };
};

export type Option = { id: string; name: string };
export type ProblemOption = { id: string; title: string };
