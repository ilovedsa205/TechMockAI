import type { Language } from "@/types/interview";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export type Page<T> = {
  total: number;
  page: number;
  pageSize: number;
  items: T[];
};

export type Option = { id: string; name: string };

export type ServicePlan = {
  id: string;
  code: string;
  name: string;
  publishedPrice: string;
  currencyCode: string;
  benefits: string;
  sessionLimit: number | null;
  hintLimit: number | null;
  durationDays: number | null;
  isDefault: boolean;
};

export type PublicTopic = {
  id: string;
  name: string;
  description: string;
  samplePosition: Option | null;
};

export type PublicTopicDetail = PublicTopic & { sampleContent: string | null };

export type ProblemSummary = {
  id: string;
  title: string;
  difficulty: Difficulty;
  topic: Option;
  jobPosition: Option;
  isFavorite: boolean;
};

export type ProblemDetail = ProblemSummary & {
  description: string;
  constraints: string | null;
  testCount: number;
  testCases: {
    id: string;
    sequence: number;
    inputData: string;
    expectedOutput: string;
  }[];
};

export type PracticeResult = {
  sequence: number;
  visibility: "SAMPLE" | "HIDDEN";
  status: "PASS" | "FAIL" | "ERROR" | "TIMEOUT" | "MEMOUT";
  timeMs: number;
  label: string | null;
  diagnosis: string | null;
  input: string | null;
  expectedOutput: string | null;
  actualOutput: string | null;
};

export type PracticeRun = {
  scope: "SAMPLE" | "ALL";
  status: "READY" | "FAILED";
  errorMessage: string | null;
  passed: number;
  total: number;
  results: PracticeResult[];
  hints: string[];
  pitfalls: string[];
};

export type ProblemSolutions = {
  approach: string | null;
  solutions: { language: Language; sourceCode: string }[];
};

export type Profile = {
  id: string;
  fullName: string;
  phone: string | null;
  skills: string | null;
  desiredPosition: Option | null;
  account: { email: string; createdAt: string; googleLinked: boolean; hasPassword: boolean };
};

export type AdminUser = {
  id: string;
  email: string;
  status: "ACTIVE" | "LOCKED" | "CLOSED";
  createdAt: string;
  userProfile: { fullName: string; phone: string | null } | null;
  /** Latest entitlement period (UC20 list); null when the account never had one. */
  entitlement: { planName: string; endsAt: string | null; sessionLimit: number | null; used: number } | null;
};

export type OrderStatus = "PENDING" | "PAID" | "CANCELLED";
export type PaymentStatus = "INITIATED" | "SUCCEEDED" | "FAILED" | "EXPIRED";

/** One QR payment attempt of an order. */
export type PaymentAttempt = {
  id: string;
  status: PaymentStatus;
  gatewayCode: string | null;
  failureReason: string | null;
  createdAt: string;
  expiresAt: string;
  completedAt: string | null;
};

/** UC33: an order for a plan. `amount` is the price at the time the order was created. */
export type PlanOrder = {
  id: string;
  amount: string;
  currencyCode: string;
  status: OrderStatus;
  invoiceNumber: string | null;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
  cancelledAt: string | null;
  servicePlan: { id: string; name: string; sessionLimit: number | null; hintLimit: number | null; durationDays: number | null };
  entitlement: { startsAt: string; endsAt: string | null } | null;
  /** Newest first. */
  payments: PaymentAttempt[];
  /** The QR that can still be scanned; `qrContent` is the link encoded in it. */
  openPayment: { id: string; expiresAt: string; qrContent: string } | null;
};

/** What the simulated bank app shows for a QR. */
export type QrPayment = {
  id: string;
  status: PaymentStatus;
  amount: string;
  currencyCode: string;
  planName: string;
  gatewayCode: string | null;
  invoiceNumber: string | null;
  failureReason: string | null;
  expiresAt: string;
};

/** UC34: one row of the administrator's order list. */
export type AdminOrder = {
  id: string;
  amount: string;
  currencyCode: string;
  status: OrderStatus;
  invoiceNumber: string | null;
  transactionCode: string | null;
  paymentAttempts: number;
  createdAt: string;
  paidAt: string | null;
  planName: string;
  userName: string;
  userEmail: string;
};

/** One plan period the user has held (profile "Gói phỏng vấn"). */
export type HeldPlan = {
  id: string;
  planName: string;
  source: "PURCHASED" | "GRANTED" | "REGISTRATION";
  status: "ACTIVE" | "EXPIRED" | "EXHAUSTED";
  startsAt: string;
  endsAt: string | null;
  sessionLimit: number | null;
  hintLimit: number | null;
  used: number;
  remaining: number | null;
  order: { id: string; invoiceNumber: string | null; amount: string; paidAt: string | null } | null;
};
