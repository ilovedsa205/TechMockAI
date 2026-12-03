import type { Difficulty } from "@/types/api";

export type SessionStatus = "READY" | "ACTIVE" | "COMPLETED";
export type ReportStatus = "PENDING" | "PROCESSING" | "READY" | "FAILED";
export type Language = "javascript" | "typescript" | "python" | "java" | "cpp" | "c" | "go" | "rust" | "php" | "ruby";

export type SessionSummary = {
  id: string;
  status: SessionStatus;
  topic: string;
  position: string;
  difficulty: Difficulty;
  durationMinutes: number;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  completionReason: "SUBMIT" | "TIMEOUT" | null;
  reportStatus: ReportStatus | null;
  totalScore: number | null;
};

export type RunResult = {
  sequence: number;
  input: string;
  expectedOutput: string;
  actualOutput: string | null;
  status: "QUEUED" | "PASS" | "FAIL" | "ERROR" | "TIMEOUT" | "MEMOUT";
  timeMs: number | null;
};

export type RunView = {
  id: string;
  status: "RUNNING" | "READY" | "FAILED" | "QUEUED";
  errorMessage: string | null;
  createdAt: string;
  results: RunResult[];
};

export type Entry = {
  id: string;
  sequence: number;
  type: "QUESTION" | "ANSWER" | "HINT" | "FEEDBACK";
  createdAt: string;
  question: { id: string; type: "TEXT" | "CODE"; content: string; problem: { id: string; title: string } | null } | null;
  answer: { questionId: string; content: string | null; sourceCode: string | null; language: Language | null } | null;
  hint: { questionId: string; content: string } | null;
  feedback: { content: string } | null;
};

/** One run saved with a completed session (UC17). Hidden tests carry only status, time and the admin label. */
export type SessionRun = {
  id: string;
  questionId: string;
  purpose: "SAMPLE" | "FINAL";
  status: string;
  language: string;
  createdAt: string;
  results: { sequence: number; kind: "SAMPLE" | "HIDDEN"; status: string; timeMs: number | null; label: string | null }[];
};

export type InterviewState = {
  serverNow: string;
  session: {
    id: string;
    status: SessionStatus;
    topic: string;
    position: string;
    difficulty: Difficulty;
    durationMinutes: number;
    createdAt: string;
    startedAt: string | null;
    expiresAt: string | null;
    completedAt: string | null;
    completionReason: "SUBMIT" | "TIMEOUT" | null;
    hintLimit: number | null;
    hintsUsed: number;
    totalQuestions: number;
    questionCount: number;
    reportStatus: ReportStatus | null;
  };
  needsAdvance: boolean;
  pendingQuestionId: string | null;
  sampleTests: { sequence: number; inputData: string; expectedOutput: string }[];
  lastRun: RunView | null;
  languages: Language[];
  entries: Entry[];
  /** Run history of a completed session; absent or empty otherwise. */
  runs?: SessionRun[];
  aiError?: string | null;
};

export type Criterion = {
  code: string;
  name: string;
  description: string;
  weight: number;
  maxScore: number;
  score: number | null;
  percent: number | null;
  comment: string | null;
};

export type Optimization = {
  id: string;
  answerId: string;
  status: "PENDING" | "PROCESSING" | "READY" | "FAILED";
  explanation: string | null;
  suggestedSourceCode: string | null;
  errorCode: string | null;
  createdAt: string;
};

export type ReportView = {
  canRetry: boolean;
  session: {
    id: string;
    topic: string;
    position: string;
    difficulty: Difficulty;
    durationMinutes: number;
    startedAt: string | null;
    completedAt: string | null;
    completionReason: "SUBMIT" | "TIMEOUT" | null;
    hintsUsed: number;
  };
  report: {
    status: ReportStatus;
    totalScore: number | null;
    summary: string | null;
    strengths: string | null;
    improvements: string | null;
    recommendations: string | null;
    errorCode: string | null;
  } | null;
  criteria: Criterion[];
  codeResults: {
    answerId: string;
    title: string;
    language: Language | null;
    sourceCode: string | null;
    counts: { passed: number; total: number; hiddenPassed: number; hiddenTotal: number; unavailable: boolean } | null;
    tests: { sequence: number; type: string; label: string | null; status: string; timeMs: number | null; memoryKb: number | null }[];
  }[];
  optimizations: Optimization[];
};

export type StatsView = {
  count: number;
  averageScore: number | null;
  bestScore: number | null;
  sessions: {
    sessionId: string;
    completedAt: string;
    topicId: string;
    topic: string;
    position: string;
    rubricVersionId: string;
    totalScore: number;
    criteria: { code: string; name: string; percent: number }[];
  }[];
  criterionAverages: { code: string; name: string; percent: number }[];
  rubricVersions: { id: string; label: string; sessions: number }[];
};

export type CvAnalysis = {
  summary: string;
  skills: string[];
  experience: { role: string; detail: string }[];
  education: string[];
  interviewFocus: string[];
};

export type ResumeSummary = {
  id: string;
  originalName: string;
  format: "PDF" | "DOCX";
  sizeBytes: number;
  status: "UPLOADED" | "EXTRACTED" | "ANALYZED" | "FAILED";
  analysis: CvAnalysis | null;
  errorCode: string | null;
  createdAt: string;
  fileDeleted: boolean;
  latestConfirmationId?: string | null;
};

export type QuestionnaireLevel = "STUDENT" | "JUNIOR" | "MID" | "SENIOR";

export type QuestionnaireAnswers = {
  level: QuestionnaireLevel;
  yearsExperience: number;
  languages: string[];
  strengths: string;
  goals: string;
  weeklyHours: number;
};

export type QuestionnaireAnalysis = {
  summary: string;
  skills: string[];
  interviewFocus: string[];
};

export type QuestionnaireSummary = {
  id: string;
  questionnaireVersion: string;
  answers: QuestionnaireAnswers;
  status: "SUBMITTED" | "ANALYZED" | "CONFIRMED" | "FAILED";
  analysis: QuestionnaireAnalysis | null;
  errorCode: string | null;
  createdAt: string;
  analyzedAt: string | null;
  confirmationId: string | null;
};

/** UC07: the usable plan period shown on the configuration screen (`remaining` is null for unlimited turns). */
export type EntitlementSummary = {
  planName: string;
  startsAt: string;
  endsAt: string | null;
  sessionLimit: number | null;
  hintLimit: number | null;
  used: number;
  remaining: number | null;
};
