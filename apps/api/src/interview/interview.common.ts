import type { Prisma } from '../generated/prisma/client.js';

/** Fixed shape of a session: a discussion question, a coding problem from the bank, a discussion follow-up. */
export const QUESTION_PLAN = ['TEXT', 'CODE', 'TEXT'] as const;
export const TOTAL_QUESTIONS = QUESTION_PLAN.length;
export const MAX_SAMPLE_RUNS_PER_SESSION = 40;

export type Tx = Prisma.TransactionClient;

/** Serialise every writer of a session (state changes, transcript rows) behind one row lock. */
export async function lockSession(tx: Tx, sessionId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "phien_phong_van" WHERE id = ${sessionId}::uuid FOR UPDATE`;
}

export const sessionInclude = {
  entries: {
    orderBy: { sequence: 'asc' },
    include: {
      question: { include: { problem: { select: { id: true, title: true } } } },
      answer: true,
      hint: true,
      feedback: true,
    },
  },
  evaluationReport: { select: { status: true, totalScore: true } },
} satisfies Prisma.InterviewSessionInclude;

export type LoadedSession = Prisma.InterviewSessionGetPayload<{ include: typeof sessionInclude }>;
export type LoadedEntry = LoadedSession['entries'][number];

/** The latest question that has no answer yet, if any. */
export function pendingQuestion(entries: LoadedEntry[]): LoadedEntry | null {
  const answered = new Set(entries.flatMap((entry) => (entry.answer ? [entry.answer.questionId] : [])));
  const questions = entries.filter((entry) => entry.type === 'QUESTION');
  const last = questions.at(-1);

  return last && !answered.has(last.id) ? last : null;
}

/** A discussion answer whose AI feedback has not been written yet (the AI step failed or is in flight). Coding answers get no immediate feedback. */
export function answerAwaitingFeedback(entries: LoadedEntry[]): LoadedEntry | null {
  const reviewed = new Set(entries.flatMap((entry) => (entry.feedback ? [entry.feedback.answerId] : [])));
  const codeQuestions = new Set(entries.flatMap((entry) => (entry.question?.questionType === 'CODE' ? [entry.id] : [])));

  return entries.findLast((entry) => entry.type === 'ANSWER' && !reviewed.has(entry.id) && !(entry.answer && codeQuestions.has(entry.answer.questionId))) ?? null;
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

/** Plain-text transcript for prompts; answers are clipped so a long paste cannot flood the context. */
export function buildHistory(entries: LoadedEntry[], answerLimit = 1500): string {
  const lines: string[] = [];

  for (const entry of entries) {
    if (entry.type === 'QUESTION' && entry.question) {
      lines.push(`Người phỏng vấn hỏi: ${clip(entry.question.content, 1500)}`);
    } else if (entry.type === 'ANSWER' && entry.answer) {
      const parts = [entry.answer.content, entry.answer.sourceCode ? `[Mã ${entry.answer.language}]\n${entry.answer.sourceCode}` : null];
      lines.push(`Ứng viên trả lời: ${clip(parts.filter(Boolean).join('\n'), answerLimit)}`);
    } else if (entry.type === 'HINT' && entry.hint) {
      lines.push(`Gợi ý đã đưa: ${clip(entry.hint.content, 400)}`);
    } else if (entry.type === 'FEEDBACK' && entry.feedback) {
      lines.push(`Phản hồi đã đưa: ${clip(entry.feedback.content, 600)}`);
    }
  }

  return lines.join('\n');
}
