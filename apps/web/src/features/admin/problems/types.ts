export type CategoryOption = { id: string; name: string; isActive: boolean };
export type ProblemStatus = 'DRAFT' | 'PUBLISHED' | 'HIDDEN';
export type AdminTestCase = { id: string; sequence: number; visibility: 'SAMPLE' | 'HIDDEN'; inputData: string; expectedOutput: string; timeLimitMs: number; memoryLimitKb: number; isActive: boolean; label: string | null };
export type ProblemFields = { title: string; description: string; constraints: string; difficulty: string; topicId: string; jobPositionId: string };
export type ProblemReferences = Record<'favorites' | 'questions' | 'aiDrafts' | 'feedbacks' | 'executionResults', number>;
export type AdminProblem = Omit<ProblemFields, 'constraints'> & {
  id: string; constraints: string | null; status: ProblemStatus; updatedAt: string;
  lastEditorId: string; lastEditor?: { fullName: string }; topic: CategoryOption; jobPosition: CategoryOption;
  testCases: AdminTestCase[]; references?: ProblemReferences; inActiveSessions?: number;
};
export type ProblemListItem = {
  id: string; title: string; difficulty: string; status: ProblemStatus; updatedAt: string;
  topic: CategoryOption; jobPosition: CategoryOption; testCaseCount: number; sampleCount: number;
};
export type ProblemResult = { problem?: AdminProblem; errors?: string[]; deleted?: boolean };
export const difficultyLabels: Record<string, string> = { EASY: 'Dễ', MEDIUM: 'Trung bình', HARD: 'Khó' };
export const statusLabels: Record<ProblemStatus, string> = { DRAFT: 'Nháp', PUBLISHED: 'Công khai', HIDDEN: 'Ẩn' };
export const statusPill: Record<ProblemStatus, string> = { DRAFT: 'pill-neutral', PUBLISHED: 'pill-success', HIDDEN: 'pill-warning' };
export const referenceLabels: Record<keyof ProblemReferences, string> = {
  questions: 'câu hỏi trong phiên phỏng vấn', executionResults: 'kết quả chạy code', favorites: 'lượt yêu thích', feedbacks: 'phản hồi', aiDrafts: 'bản nháp AI',
};
