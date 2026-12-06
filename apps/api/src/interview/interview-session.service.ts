import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { AiService } from '../ai/ai.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LANGUAGES } from '../sandbox/code-runner.service.js';
import {
  answerAwaitingFeedback,
  buildHistory,
  lockSession,
  pendingQuestion,
  QUESTION_PLAN,
  sessionInclude,
  TOTAL_QUESTIONS,
  type LoadedSession,
  type Tx,
} from './interview.common.js';
import type { CreateSessionDto, ListSessionsDto, RequestHintDto, SubmitAnswerDto, SubmitSessionDto } from './interview.dto.js';
import { IdeaJudgeService } from './idea-judge.service.js';
import { discussionHint } from '../ai/builtin/coaching.js';
import { outlineHint } from './question-form.js';
import { buildSnapshot, checkCoverage, codingHintReference, feedbackReference, feedbackSections, hintGivesAway, hintReference, readSnapshot, repeatsEarlierHint, singleHint, withoutFalseClaims } from './knowledge-reference.js';
import { personalizeQuestion, type ProfileFacts } from './personalization.js';
import { InterviewReportService } from './interview-report.service.js';
import { InterviewRunService, type RunView } from './interview-run.service.js';

/** A curated question picked for a session. */
interface PickedKnowledge {
  id: string;
  question: string;
  keyPoints: string[];
  keyPointTerms: unknown;
  extraPoints: unknown;
  referenceAnswer: string;
}

const REFUSAL = /^(xin lỗi|rất tiếc|tôi (xin lỗi|không thể|không hiểu|đã nhầm))/i;

/** A short AI comment worth showing: not empty, not rambling, not an apology or refusal. */
function isSaneText(text: string): boolean {
  const trimmed = text.trim();

  return trimmed.length > 0 && trimmed.length <= 600 && !REFUSAL.test(trimmed);
}

/** A hint must steer, not solve: reject empty output, refusals, fenced code, or text that looks like a full solution. */
function isUsableHint(text: string): boolean {
  const trimmed = text.trim();

  // A small multilingual model sometimes slips into Chinese mid-sentence; such text is never shown to the candidate.
  if (!trimmed || trimmed.length > 1200 || REFUSAL.test(trimmed) || trimmed.includes('```') || /[\u3400-\u9fff]/.test(trimmed)) {
    return false;
  }

  return trimmed.split('\n').filter((line) => /^\s{2,}\S/.test(line) || /[;{}]\s*$/.test(line)).length < 3;
}

@Injectable()
export class InterviewSessionService {
  /** Sessions with a hint request waiting for the AI (a single API process serves them). */
  private readonly hintsInFlight = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly runs: InterviewRunService,
    private readonly reports: InterviewReportService,
    private readonly judge: IdeaJudgeService,
    private readonly config: ConfigService,
  ) {}

  // ---------------------------------------------------------------- UC07: configure

  /** Create a READY session. Nothing is consumed and no clock starts until the user begins it. */
  async create(userId: string, dto: CreateSessionDto) {
    // A session is personalised by a CV or a questionnaire, never both (database CHECK mirrors this).
    if (dto.resumeConfirmationId && dto.questionnaireConfirmationId) {
      throw new BadRequestException(['Chỉ được chọn một nguồn cá nhân hóa: CV hoặc phiếu khảo sát.']);
    }

    const [topic, position] = await Promise.all([
      this.prisma.topic.findFirst({ where: { id: dto.topicId, isActive: true } }),
      this.prisma.jobPosition.findFirst({ where: { id: dto.positionId, isActive: true } }),
    ]);

    if (!topic || !position) {
      throw new BadRequestException(['Chủ đề hoặc vị trí không còn khả dụng.']);
    }

    // The coding turn needs a published problem with an active sample test (the filter generateQuestion uses). The discussion turns
    // use curated questions of the topic; an AI that can write questions itself covers a shortage, the built-in engine cannot.
    const [problems, curated, builtin] = await Promise.all([
      this.prisma.codingProblem.count({
        where: {
          status: 'PUBLISHED',
          topicId: topic.id,
          jobPositionId: position.id,
          difficulty: dto.difficulty,
          testCases: { some: { visibility: 'SAMPLE', isActive: true } },
        },
      }),
      this.prisma.knowledgeQuestion.count({ where: { topicId: topic.id, isActive: true } }),
      this.ai.isBuiltin('INTERVIEW'),
    ]);

    if (problems === 0 && curated === 0) {
      throw new UnprocessableEntityException('Chưa có bài toán phù hợp với chủ đề, vị trí và độ khó đã chọn.');
    }

    if (builtin && curated < (problems > 0 ? 2 : 3)) {
      throw new UnprocessableEntityException('Chủ đề này chưa đủ nội dung cho cấu hình đã chọn.');
    }

    const rubricVersion = await this.prisma.rubricVersion.findFirst({
      where: { status: 'PUBLISHED', rubric: { isActive: true } },
      orderBy: { createdAt: 'desc' },
    });

    if (!rubricVersion) {
      throw new UnprocessableEntityException('Hệ thống chưa có rubric chấm điểm được công bố.');
    }

    if (dto.resumeConfirmationId) {
      const owned = await this.prisma.resumeConfirmation.findFirst({
        where: { id: dto.resumeConfirmationId, resume: { userProfileId: userId } },
        select: { id: true },
      });

      if (!owned) {
        throw new BadRequestException(['CV đã xác nhận không tồn tại hoặc không thuộc về bạn.']);
      }
    }

    if (dto.questionnaireConfirmationId) {
      const owned = await this.prisma.questionnaireConfirmation.findFirst({
        where: { id: dto.questionnaireConfirmationId, questionnaireSubmission: { userProfileId: userId } },
        select: { id: true },
      });

      if (!owned) {
        throw new BadRequestException(['Phiếu khảo sát đã xác nhận không tồn tại hoặc không thuộc về bạn.']);
      }
    }

    const entitlement = await this.usableEntitlement(this.prisma, userId);

    return this.prisma.interviewSession.create({
      data: {
        userProfileId: userId,
        topicId: topic.id,
        jobPositionId: position.id,
        topicNameSnapshot: topic.name,
        jobPositionNameSnapshot: position.name,
        difficulty: dto.difficulty,
        durationMinutes: dto.durationMinutes,
        resumeConfirmationId: dto.resumeConfirmationId ?? null,
        questionnaireConfirmationId: dto.questionnaireConfirmationId ?? null,
        userEntitlementId: entitlement.id,
        hintLimitSnapshot: entitlement.hintLimit,
        rubricVersionId: rubricVersion.id,
      },
      select: { id: true, status: true },
    });
  }

  /** UC07: plan, expiry and remaining turns shown on the configuration screen. `current` is null when the user has no usable period. */
  async entitlementSummary(userId: string) {
    const now = new Date();
    const rows = await this.prisma.userEntitlement.findMany({
      where: { userProfileId: userId, startsAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      include: { servicePlan: { select: { name: true } }, _count: { select: { interviewUsages: true } } },
      orderBy: { startsAt: 'desc' },
    });
    const usable = rows.find((row) => row.sessionLimit === null || row._count.interviewUsages < row.sessionLimit) ?? rows[0] ?? null;

    if (!usable) {
      return { current: null };
    }

    return {
      current: {
        planName: usable.servicePlan.name,
        startsAt: usable.startsAt,
        endsAt: usable.endsAt,
        sessionLimit: usable.sessionLimit,
        hintLimit: usable.hintLimit,
        used: usable._count.interviewUsages,
        remaining: usable.sessionLimit === null ? null : Math.max(0, usable.sessionLimit - usable._count.interviewUsages),
      },
    };
  }

  /** First valid entitlement that still has interview turns left. */
  private async usableEntitlement(db: Tx | PrismaService, userId: string) {
    const now = new Date();
    const candidates = await db.userEntitlement.findMany({
      where: { userProfileId: userId, startsAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      include: { _count: { select: { interviewUsages: true } } },
      orderBy: { startsAt: 'desc' },
    });
    const usable = candidates.find((row) => row.sessionLimit === null || row._count.interviewUsages < row.sessionLimit);

    if (!usable) {
      throw new ForbiddenException(
        candidates.length === 0 ? 'Tài khoản chưa có gói sử dụng còn hiệu lực.' : 'Bạn đã dùng hết lượt phỏng vấn của gói hiện tại.',
      );
    }

    return usable;
  }

  // ---------------------------------------------------------------- reads

  private async loadOwned(userId: string, sessionId: string): Promise<LoadedSession> {
    const session = await this.prisma.interviewSession.findFirst({
      where: { id: sessionId, userProfileId: userId },
      include: sessionInclude,
    });

    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên phỏng vấn.');
    }

    return session;
  }

  /** Load a session, closing it first if its deadline passed. */
  private async loadSettled(userId: string, sessionId: string): Promise<LoadedSession> {
    const session = await this.loadOwned(userId, sessionId);

    if (session.status === 'ACTIVE' && session.expiresAt && session.expiresAt <= new Date()) {
      await this.complete(sessionId, 'TIMEOUT');

      return this.loadOwned(userId, sessionId);
    }

    return session;
  }

  /** Verify the session is ACTIVE and inside its deadline (closing it on timeout). */
  async assertActive(userId: string, sessionId: string): Promise<LoadedSession> {
    const session = await this.loadSettled(userId, sessionId);

    if (session.status !== 'ACTIVE') {
      throw new ConflictException(session.status === 'READY' ? 'Phiên chưa được bắt đầu.' : 'Phiên đã kết thúc.');
    }

    return session;
  }

  async list(userId: string, query: ListSessionsDto) {

    // UC16 step 4: optional filters by status and by creation date (inclusive days, Asia/Ho_Chi_Minh).
    const createdAt: { gte?: Date; lt?: Date } = {};

    if (query.from) {
      createdAt.gte = new Date(`${query.from}T00:00:00+07:00`);
    }

    if (query.to) {
      createdAt.lt = new Date(new Date(`${query.to}T00:00:00+07:00`).getTime() + 86_400_000);
    }

    const where = {
      userProfileId: userId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.from || query.to ? { createdAt } : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.interviewSession.count({ where }),
      this.prisma.interviewSession.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        include: { evaluationReport: { select: { status: true, totalScore: true } } },
      }),
    ]);

    return {
      total,
      page: query.page,
      pageSize: query.pageSize,
      items: rows.map((row) => ({
        id: row.id,
        status: row.status,
        topic: row.topicNameSnapshot,
        position: row.jobPositionNameSnapshot,
        difficulty: row.difficulty,
        durationMinutes: row.durationMinutes,
        createdAt: row.createdAt,
        startedAt: row.startedAt,
        completedAt: row.completedAt,
        completionReason: row.completionReason,
        reportStatus: row.evaluationReport?.status ?? null,
        totalScore: row.evaluationReport?.totalScore === null || row.evaluationReport === null ? null : Number(row.evaluationReport.totalScore),
      })),
    };
  }

  /** Full state of a session for the room, the transcript view (UC17) and the READY screen. */
  async getState(userId: string, sessionId: string) {
    const session = await this.loadSettled(userId, sessionId);
    const pending = pendingQuestion(session.entries);
    const questionCount = session.entries.filter((entry) => entry.type === 'QUESTION').length;
    const hintsUsed = session.entries.filter((entry) => entry.type === 'HINT').length;
    const needsAdvance =
      session.status === 'ACTIVE' &&
      (answerAwaitingFeedback(session.entries) !== null || (pending === null && questionCount < TOTAL_QUESTIONS));

    let sampleTests: { sequence: number; inputData: string; expectedOutput: string }[] = [];
    let lastRun: RunView | null = null;

    if (pending?.question?.questionType === 'CODE' && pending.question.problemId) {
      sampleTests = await this.prisma.testCase.findMany({
        where: { problemId: pending.question.problemId, visibility: 'SAMPLE', isActive: true },
        orderBy: { sequence: 'asc' },
        select: { sequence: true, inputData: true, expectedOutput: true },
      });

      const run = await this.prisma.codeExecutionRun.findFirst({
        where: { questionId: pending.id, purpose: 'SAMPLE' },
        orderBy: { createdAt: 'desc' },
        include: { testResults: { orderBy: { sequence: 'asc' } } },
      });

      lastRun = run ? this.runs.present(run) : null;
    }

    const runs = session.status === 'COMPLETED' ? await this.runHistory(session.id) : [];

    return {
      serverNow: new Date(),
      session: {
        id: session.id,
        status: session.status,
        topic: session.topicNameSnapshot,
        position: session.jobPositionNameSnapshot,
        difficulty: session.difficulty,
        durationMinutes: session.durationMinutes,
        createdAt: session.createdAt,
        startedAt: session.startedAt,
        expiresAt: session.expiresAt,
        completedAt: session.completedAt,
        completionReason: session.completionReason,
        hintLimit: session.hintLimitSnapshot,
        hintsUsed,
        totalQuestions: TOTAL_QUESTIONS,
        questionCount,
        reportStatus: session.evaluationReport?.status ?? null,
      },
      needsAdvance,
      pendingQuestionId: pending?.id ?? null,
      sampleTests,
      lastRun,
      runs,
      languages: Object.keys(LANGUAGES),
      entries: session.entries.map((entry) => ({
        id: entry.id,
        sequence: entry.sequence,
        type: entry.type,
        createdAt: entry.createdAt,
        question: entry.question && {
          id: entry.question.id,
          type: entry.question.questionType,
          content: entry.question.content,
          problem: entry.question.problem,
        },
        answer: entry.answer && {
          questionId: entry.answer.questionId,
          content: entry.answer.content,
          sourceCode: entry.answer.sourceCode,
          language: entry.answer.language,
        },
        hint: entry.hint && { questionId: entry.hint.questionId, content: entry.hint.content },
        feedback: entry.feedback && { content: entry.feedback.content },
      })),
    };
  }


  /** UC17: the runs saved with a session, oldest first. Hidden tests expose only status, time and the admin label, never their data. */
  private async runHistory(sessionId: string) {
    const rows = await this.prisma.codeExecutionRun.findMany({
      where: { question: { entry: { sessionId } } },
      orderBy: { createdAt: 'asc' },
      include: { testResults: { orderBy: { sequence: 'asc' }, include: { testCase: { select: { label: true } } } } },
    });

    return rows.map((run) => ({
      id: run.id,
      questionId: run.questionId,
      purpose: run.purpose as 'SAMPLE' | 'FINAL',
      status: run.status,
      language: run.language,
      createdAt: run.createdAt,
      results: run.testResults.map((result) => ({
        sequence: result.sequence,
        kind: (result.typeSnapshot === 'HIDDEN' ? 'HIDDEN' : 'SAMPLE') as 'SAMPLE' | 'HIDDEN',
        status: result.status,
        timeMs: result.executionTimeMs === null ? null : Number(result.executionTimeMs),
        label: result.typeSnapshot === 'HIDDEN' ? (result.testCase.label ?? null) : null,
      })),
    }));
  }

  // ---------------------------------------------------------------- UC09: start and converse

  /** Atomically move READY -> ACTIVE, start the clock and consume one interview turn. */
  async start(userId: string, sessionId: string) {
    await this.prisma.$transaction(async (tx) => {
      await lockSession(tx, sessionId);

      const session = await tx.interviewSession.findFirst({ where: { id: sessionId, userProfileId: userId } });

      if (!session) {
        throw new NotFoundException('Không tìm thấy phiên phỏng vấn.');
      }

      if (session.status !== 'READY') {
        throw new ConflictException(session.status === 'COMPLETED' ? 'Phiên đã kết thúc.' : 'Phiên này đã được bắt đầu.');
      }

      // Lock order is always session then entitlement.
      await tx.$queryRaw`SELECT id FROM "quyen_su_dung_goi" WHERE id = ${session.userEntitlementId}::uuid FOR UPDATE`;

      const entitlement = await tx.userEntitlement.findUniqueOrThrow({
        where: { id: session.userEntitlementId },
        include: { _count: { select: { interviewUsages: true } } },
      });
      const now = new Date();

      if (entitlement.endsAt && entitlement.endsAt <= now) {
        throw new ForbiddenException('Gói sử dụng đã hết hạn.');
      }

      if (entitlement.sessionLimit !== null && entitlement._count.interviewUsages >= entitlement.sessionLimit) {
        throw new ForbiddenException('Bạn đã dùng hết lượt phỏng vấn của gói hiện tại.');
      }

      await tx.interviewSession.update({
        where: { id: sessionId },
        data: { status: 'ACTIVE', startedAt: now, expiresAt: new Date(now.getTime() + session.durationMinutes * 60_000) },
      });
      await tx.interviewUsage.create({ data: { sessionId, userEntitlementId: entitlement.id, createdAt: now } });
    });

    // A local model is loaded while the candidate reads the first question, not at the first hint.
    void this.ai.warmUp();

    // The first question is generated after commit: an AI failure must not undo the start.
    return this.advanceSafely(userId, sessionId);
  }

  /** Produce whatever AI step is missing (feedback, then the next question). Safe to call repeatedly. */
  async advance(userId: string, sessionId: string) {
    const session = await this.assertActive(userId, sessionId);
    const awaiting = answerAwaitingFeedback(session.entries);

    try {
      if (awaiting?.answer) {
        await this.generateFeedback(session, awaiting);
      }

      const fresh = await this.loadOwned(userId, sessionId);
      const count = fresh.entries.filter((entry) => entry.type === 'QUESTION').length;

      if (!pendingQuestion(fresh.entries) && count < TOTAL_QUESTIONS) {
        await this.generateQuestion(fresh);
      }
    } catch (error) {
      this.ai.toHttp(error);
    }

    return this.getState(userId, sessionId);
  }

  /** `start` variant: report an AI failure inside the state instead of failing the request. */
  private async advanceSafely(userId: string, sessionId: string) {
    try {
      return { ...(await this.advance(userId, sessionId)), aiError: null as string | null };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể tạo câu hỏi.';

      return { ...(await this.getState(userId, sessionId)), aiError: message };
    }
  }

  private async generateQuestion(session: LoadedSession) {
    const number = session.entries.filter((entry) => entry.type === 'QUESTION').length + 1;
    const requestKey = `question:${number}`;
    let type: 'TEXT' | 'CODE' = QUESTION_PLAN[number - 1] ?? 'TEXT';
    let problem: { id: string; title: string; description: string; constraints: string | null } | null = null;

    if (type === 'CODE') {
      const used = session.entries.flatMap((entry) => (entry.question?.problemId ? [entry.question.problemId] : []));
      const candidates = await this.prisma.codingProblem.findMany({
        where: {
          status: 'PUBLISHED',
          topicId: session.topicId,
          jobPositionId: session.jobPositionId,
          difficulty: session.difficulty,
          id: { notIn: used },
          testCases: { some: { visibility: 'SAMPLE', isActive: true } },
        },
        select: { id: true, title: true, description: true, constraints: true },
      });

      problem = candidates.length ? (candidates[Math.floor(Math.random() * candidates.length)] ?? null) : null;
      type = problem ? 'CODE' : 'TEXT';
    }

    let content: string;
    let promptVersionId: string;
    let knowledge: PickedKnowledge | null = null;

    if (type === 'CODE' && problem) {
      content = `Bài toán: ${problem.title}\n\n${problem.description}${problem.constraints ? `\n\nRàng buộc: ${problem.constraints}` : ''}`;
      promptVersionId = (await this.ai.getPromptVersion('INTERVIEW')).id;
    } else {
      knowledge = await this.pickKnowledge(session);

      const resume = await this.resumeSummary(session.resumeConfirmationId, session.questionnaireConfirmationId);

      if (knowledge) {
        // A curated question keeps its exact words (the key-point grading depends on them). A model rewrite gave no visible
        // personalisation and cost seconds, so the server adds the example prompt itself from the confirmed profile.
        const facts = resume ? await this.profileFacts(session.resumeConfirmationId, session.questionnaireConfirmationId) : null;

        content = facts ? personalizeQuestion(knowledge.question, facts, `${session.topicNameSnapshot} ${knowledge.question}`) : knowledge.question;
        promptVersionId = (await this.ai.getPromptVersion('INTERVIEW')).id;
      } else {
        // No curated question for the topic: the AI writes one, tailored to the profile when there is one.
        const phrased = await this.phraseQuestion(session, number, resume);

        if (!phrased) {
          throw new Error('Không có câu hỏi để đặt.');
        }

        ({ content, promptVersionId } = phrased);
      }
    }

    await this.writeEntry(session.id, 'QUESTION', requestKey, async (tx, entryId) => {
      await tx.interviewQuestion.create({
        data: {
          id: entryId,
          problemId: problem?.id ?? null,
          questionType: type,
          content,
          statementSnapshot: problem ? content : null,
          knowledgeQuestionId: knowledge?.id ?? null,
          referenceSnapshot: knowledge ? buildSnapshot(knowledge) : undefined,
          promptVersionId,
        },
      });
    });
  }

  /** A curated question for the topic and difficulty that this session has not used yet; any difficulty if that pool is empty. */
  private async pickKnowledge(session: LoadedSession): Promise<PickedKnowledge | null> {
    const used = session.entries.flatMap((entry) => (entry.question?.knowledgeQuestionId ? [entry.question.knowledgeQuestionId] : []));
    const where = { topicId: session.topicId, isActive: true, id: { notIn: used } };
    const select = { id: true, question: true, keyPoints: true, keyPointTerms: true, extraPoints: true, referenceAnswer: true } as const;
    const exact = await this.prisma.knowledgeQuestion.findMany({ where: { ...where, difficulty: session.difficulty }, select });
    const pool = exact.length ? exact : await this.prisma.knowledgeQuestion.findMany({ where, select });

    return pool[Math.floor(Math.random() * pool.length)] ?? null;
  }

  /** Ask the AI to write a discussion question when the topic has no curated one; an AI failure propagates. */
  private async phraseQuestion(session: LoadedSession, number: number, resume: string) {
    const result = await this.ai.run('INTERVIEW', {
      position: session.jobPositionNameSnapshot,
      topic: session.topicNameSnapshot,
      difficulty: session.difficulty,
      cv: resume,
      history: buildHistory(session.entries),
      questionNumber: String(number),
      totalQuestions: String(TOTAL_QUESTIONS),
      reference: 'Không có câu hỏi chuẩn; hãy tự đặt một câu hỏi phù hợp với chủ đề.',
    });

    return { content: result.content.slice(0, 4000), promptVersionId: result.promptVersionId };
  }

  /** What the confirmed CV or questionnaire says about the candidate, as short facts the server can quote. */
  private async profileFacts(resumeConfirmationId: string | null, questionnaireConfirmationId: string | null): Promise<ProfileFacts | null> {
    const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
    const list = (value: unknown) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);

    if (resumeConfirmationId) {
      const confirmation = await this.prisma.resumeConfirmation.findUnique({ where: { id: resumeConfirmationId } });
      const data = (confirmation?.confirmedData ?? {}) as Record<string, unknown>;
      const experience = Array.isArray(data['experience']) ? (data['experience'] as Record<string, unknown>[]) : [];

      return { skills: list(data['skills']), role: text(experience[0]?.['role']) || null };
    }

    if (questionnaireConfirmationId) {
      const confirmation = await this.prisma.questionnaireConfirmation.findUnique({
        where: { id: questionnaireConfirmationId },
        include: { questionnaireSubmission: { select: { answers: true } } },
      });
      const answers = (confirmation?.questionnaireSubmission.answers ?? {}) as Record<string, unknown>;

      return { skills: list(answers['languages']), role: null };
    }

    return null;
  }

  private async generateFeedback(session: LoadedSession, answerEntry: LoadedSession['entries'][number]) {
    const answer = answerEntry.answer!;
    const question = session.entries.find((entry) => entry.id === answer.questionId)?.question;

    if (!question) {
      return;
    }

    const answerText = [answer.content, answer.sourceCode ? `[Mã ${answer.language}]\n${answer.sourceCode}` : null].filter(Boolean).join('\n');
    // The answer is judged by its ideas when a model is bound to GRADING; keywords alone decide otherwise or when the model fails.
    const snapshot = readSnapshot(question.referenceSnapshot);
    const judged = snapshot ? await this.judge.judge(snapshot, { topic: session.topicNameSnapshot, question: question.content, answer: answerText }) : null;
    const sections = feedbackSections(question.referenceSnapshot, answerText, judged);
    let ai: { content: string; promptVersionId: string } | null = null;

    // A question with a reference is graded by the server; the AI only adds a comment when AI_FEEDBACK_COMMENT=true (it needs a capable model)
    // and the FEEDBACK prompt is bound to one: the built-in engine has no comment to add.
    if (!sections || (this.config.get<string>('AI_FEEDBACK_COMMENT') === 'true' && !(await this.ai.isBuiltin('FEEDBACK')))) {
      try {
        ai = await this.ai.run('FEEDBACK', {
          position: session.jobPositionNameSnapshot,
          topic: session.topicNameSnapshot,
          question: question.content,
          answer: answerText,
          history: buildHistory(session.entries.filter((entry) => entry.sequence < answerEntry.sequence)),
          testSummary: 'Không áp dụng.',
          reference: feedbackReference(question.referenceSnapshot, answerText, judged),
        });
      } catch (error) {
        // The automatic part is a complete answer on its own; without a reference the AI failure must surface.
        if (!sections) {
          throw error;
        }
      }
    }

    // Next to the automatic part a weak model's apology or refusal is dropped instead of shown to the candidate.
    const comment = ai && (!sections || isSaneText(ai.content)) ? ai.content.trim() : null;
    const content = sections ? (comment ? `${sections}\n\nNhận xét: ${comment}` : sections) : (comment ?? '');
    const promptVersionId = ai?.promptVersionId ?? (await this.ai.getPromptVersion('FEEDBACK')).id;

    await this.writeEntry(session.id, 'FEEDBACK', `feedback:${answerEntry.id}`, async (tx, entryId) => {
      await tx.interviewFeedback.create({
        data: { id: entryId, answerId: answerEntry.id, content: content.slice(0, 4000), promptVersionId, judgedIdeas: judged ?? undefined },
      });
    });
  }

  /**
   * Append one transcript row under the session lock. Silently skips if the session closed meanwhile
   * (late AI output is discarded) or the request key already exists (a concurrent retry won).
   */
  private async writeEntry(
    sessionId: string,
    type: 'QUESTION' | 'ANSWER' | 'HINT' | 'FEEDBACK',
    requestKey: string,
    writeDetail: (tx: Tx, entryId: string) => Promise<void>,
  ): Promise<string | null> {
    return this.prisma.$transaction(async (tx) => {
      await lockSession(tx, sessionId);

      const session = await tx.interviewSession.findUniqueOrThrow({ where: { id: sessionId } });

      if (session.status !== 'ACTIVE' || !session.expiresAt || session.expiresAt <= new Date()) {
        return null;
      }

      const duplicate = await tx.conversationEntry.findUnique({ where: { sessionId_requestKey: { sessionId, requestKey } } });

      if (duplicate) {
        return duplicate.id;
      }

      const last = await tx.conversationEntry.aggregate({ where: { sessionId }, _max: { sequence: true } });
      const entry = await tx.conversationEntry.create({
        data: { sessionId, sequence: (last._max.sequence ?? 0) + 1, type, requestKey },
      });

      await writeDetail(tx, entry.id);

      return entry.id;
    });
  }

  /** Bounded text for the prompt's {{cv}} variable: the confirmed CV, or the confirmed questionnaire (never both). */
  private async resumeSummary(resumeConfirmationId: string | null, questionnaireConfirmationId: string | null): Promise<string> {
    if (resumeConfirmationId) {
      const confirmation = await this.prisma.resumeConfirmation.findUnique({ where: { id: resumeConfirmationId } });

      return confirmation ? JSON.stringify(confirmation.confirmedData).slice(0, 3000) : '';
    }

    if (questionnaireConfirmationId) {
      const confirmation = await this.prisma.questionnaireConfirmation.findUnique({
        where: { id: questionnaireConfirmationId },
        include: { questionnaireSubmission: { select: { answers: true } } },
      });

      if (!confirmation) {
        return '';
      }

      const answers = confirmation.questionnaireSubmission.answers as Record<string, unknown> | null;
      const profile = {
        level: answers?.['level'],
        yearsExperience: answers?.['yearsExperience'],
        languages: answers?.['languages'],
      };

      return `Ứng viên không có CV; thông tin từ phiếu khảo sát tự đánh giá đã được xác nhận: ${JSON.stringify({ ...profile, ...(confirmation.confirmedData as Record<string, unknown>) })}`.slice(0, 3000);
    }

    return '';
  }

  /** Store the candidate's answer (text and/or code). AI feedback is produced separately by `advance`. */
  async submitAnswer(userId: string, sessionId: string, dto: SubmitAnswerDto) {
    // A replay of an already stored answer (lost response, retry after the deadline) returns the saved state.
    const owned = await this.loadOwned(userId, sessionId);

    if (owned.entries.some((row) => row.type === 'ANSWER' && row.requestKey === dto.requestKey)) {
      return this.getState(userId, sessionId);
    }

    const session = await this.assertActive(userId, sessionId);
    const entry = session.entries.find((row) => row.id === dto.questionId && row.type === 'QUESTION');

    if (!entry?.question) {
      throw new NotFoundException('Câu hỏi không thuộc phiên này.');
    }

    const existing = session.entries.find((row) => row.type === 'ANSWER' && row.requestKey === dto.requestKey);

    if (existing) {
      return this.getState(userId, sessionId);
    }

    if (pendingQuestion(session.entries)?.id !== entry.id) {
      throw new ConflictException('Câu hỏi này đã được trả lời.');
    }

    const content = dto.content?.trim() || null;
    const sourceCode = dto.sourceCode?.trim() ? dto.sourceCode : null;

    if (entry.question.questionType === 'CODE') {
      if (!sourceCode || !dto.language) {
        throw new BadRequestException(['Câu hỏi lập trình cần mã nguồn và ngôn ngữ.']);
      }
    } else if (!content) {
      throw new BadRequestException(['Câu trả lời không được để trống.']);
    }

    const written = await this.writeEntry(sessionId, 'ANSWER', dto.requestKey, async (tx, entryId) => {
      // Re-checked under the session lock: two requests with different keys cannot both answer one question.
      if ((await tx.interviewAnswer.count({ where: { questionId: entry.id } })) > 0) {
        throw new ConflictException('Câu hỏi này đã được trả lời.');
      }

      await tx.interviewAnswer.create({
        data: {
          id: entryId,
          questionId: entry.id,
          content,
          sourceCode,
          language: sourceCode ? dto.language : null,
          runtimeVersion: sourceCode && dto.language ? LANGUAGES[dto.language].runtime : null,
        },
      });
    });

    if (written === null) {
      await this.complete(sessionId, 'TIMEOUT');
      throw new ConflictException('Phiên đã hết giờ, câu trả lời không được ghi nhận.');
    }

    return this.getState(userId, sessionId);
  }

  // ---------------------------------------------------------------- UC10: hint

  async requestHint(userId: string, sessionId: string, dto: RequestHintDto) {
    // A replay of a stored hint returns it even after the session ended.
    const owned = await this.loadOwned(userId, sessionId);

    if (owned.entries.some((row) => row.type === 'HINT' && row.requestKey === dto.requestKey)) {
      return this.getState(userId, sessionId);
    }

    const session = await this.assertActive(userId, sessionId);
    const existing = session.entries.find((row) => row.type === 'HINT' && row.requestKey === dto.requestKey);

    if (existing) {
      return this.getState(userId, sessionId);
    }

    const pending = pendingQuestion(session.entries);

    if (!pending?.question || pending.id !== dto.questionId) {
      throw new ConflictException('Chỉ có thể xin gợi ý cho câu hỏi đang chờ trả lời.');
    }

    const used = session.entries.filter((entry) => entry.type === 'HINT').length;

    if (session.hintLimitSnapshot !== null && used >= session.hintLimitSnapshot) {
      throw new ForbiddenException(session.hintLimitSnapshot === 0 ? 'Gói của bạn không có gợi ý.' : 'Bạn đã dùng hết số gợi ý của phiên này.');
    }

    // One unfinished hint request per session: admission is decided here, and no transaction is held during the AI call.
    if (this.hintsInFlight.has(sessionId)) {
      throw new ConflictException('Đang có một yêu cầu gợi ý chưa hoàn tất. Vui lòng chờ kết quả.');
    }

    this.hintsInFlight.add(sessionId);

    try {
      // A coding question has no key points: its reference is the problem's own ladder, pitfalls and what the latest run showed.
      const earlier = session.entries.flatMap((entry) => (entry.type === 'HINT' && entry.hint?.questionId === pending.id ? [entry.hint.content] : []));
      const base = pending.question.problem
        ? await this.codeHintReference(pending.question.problem.id, pending.id, used + 1)
        : hintReference(pending.question.referenceSnapshot, dto.draft ?? '', used + 1, pending.question.content);
      const reference = earlier.length ? `${base}\nCác gợi ý đã đưa cho câu này (không lặp lại, hãy đi tới một ý khác):\n${earlier.map((text) => `- ${text}`).join('\n')}` : base;
      let accepted: { text: string; promptVersionId: string } | null = null;

      // A discussion question with nothing written yet has nothing to steer from: how that kind of question is answered is the hint, no model needed.
      if (!pending.question.problem && used === 0 && (dto.draft ?? '').trim() === '') {
        accepted = { text: outlineHint(pending.question.content), promptVersionId: (await this.ai.getPromptVersion('HINT')).id };
      }

      // A small model sometimes writes a hint that fails the checks below; one more try usually passes and costs the candidate no hint.
      for (let attempt = 0; attempt < 2 && !accepted; attempt += 1) {
        let result: { content: string; promptVersionId: string };

        try {
          result = await this.ai.run('HINT', {
            position: session.jobPositionNameSnapshot,
            topic: session.topicNameSnapshot,
            question: pending.question.content,
            answer: dto.draft ?? '',
            history: buildHistory(session.entries),
            hintNumber: String(used + 1),
            reference,
          });
        } catch (error) {
          this.ai.toHttp(error);
        }

        // A small model may write every level at once: only the level asked for is kept.
        const text = withoutFalseClaims(singleHint(result.content, used + 1), dto.draft ?? '', pending.question.content);

        // Output that is empty, a refusal, a full solution, or a recital of the reference is dropped: nothing is stored and no hint is used up.
        if (isUsableHint(text) && !repeatsEarlierHint(text, earlier) && !hintGivesAway(pending.question.referenceSnapshot, text, used + 1, pending.question.content)) {
          accepted = { text, promptVersionId: result.promptVersionId };
        }
      }

      // The model failed twice (or only repeated itself): a discussion question still gets the deterministic hint of its level, built from the key points not yet covered.
      const snapshot = pending.question.problem ? null : readSnapshot(pending.question.referenceSnapshot);

      if (!accepted && snapshot) {
        const missing = checkCoverage(snapshot, dto.draft ?? '').missing;

        accepted = { text: discussionHint(missing, used + 1, pending.question.content, dto.draft ?? ''), promptVersionId: (await this.ai.getPromptVersion('HINT')).id };
      }

      if (!accepted) {
        throw new UnprocessableEntityException('Gợi ý chưa hợp lệ, hãy thử lại.');
      }
      const hint = accepted;

      // The limit is re-checked under the lock, so two parallel requests cannot exceed it.
      const outcome = await this.prisma.$transaction(async (tx) => {
        await lockSession(tx, sessionId);

        const count = await tx.conversationEntry.count({ where: { sessionId, type: 'HINT' } });

        if (session.hintLimitSnapshot !== null && count >= session.hintLimitSnapshot) {
          return 'LIMIT' as const;
        }

        return 'OK' as const;
      });

      if (outcome === 'LIMIT') {
        throw new ForbiddenException('Bạn đã dùng hết số gợi ý của phiên này.');
      }

      const written = await this.writeEntry(sessionId, 'HINT', dto.requestKey, async (tx, entryId) => {
        await tx.interviewHint.create({
          data: { id: entryId, questionId: pending.id, content: hint.text.slice(0, 2000), promptVersionId: hint.promptVersionId },
        });
      });

      if (written === null) {
        await this.complete(sessionId, 'TIMEOUT');
        throw new ConflictException('Phiên đã hết giờ.');
      }
    } finally {
      this.hintsInFlight.delete(sessionId);
    }

    return this.getState(userId, sessionId);
  }

  private async codeHintReference(problemId: string, questionId: string, level: number): Promise<string> {
    const problem = await this.prisma.codingProblem.findUnique({ where: { id: problemId }, select: { hints: true, pitfalls: true } });

    return codingHintReference(problem ?? { hints: [], pitfalls: [] }, level, await this.runs.sampleDiagnosis(questionId));
  }

  // ---------------------------------------------------------------- UC13: submit

  /**
   * End the session now. Idempotent; the evaluation report is produced in the background.
   * A coding draft sent with the request is stored as the answer of the current coding question while time remains,
   * in the same transaction that closes the session.
   */
  async submit(userId: string, sessionId: string, dto: SubmitSessionDto = {}) {
    const session = await this.loadSettled(userId, sessionId);

    if (session.status === 'READY') {
      throw new ConflictException('Phiên chưa được bắt đầu nên chưa thể nộp bài.');
    }

    if (session.status === 'ACTIVE') {
      const pending = pendingQuestion(session.entries);
      const draft =
        dto.sourceCode?.trim() && dto.language && pending?.question?.questionType === 'CODE'
          ? { questionId: pending.id, sourceCode: dto.sourceCode, language: dto.language }
          : undefined;

      await this.complete(sessionId, 'SUBMIT', draft);
    }

    return this.getState(userId, sessionId);
  }

  /**
   * ACTIVE -> COMPLETED, in one transaction with the optional final code answer and the PENDING evaluation request,
   * then start the evaluation. completedAt never exceeds the deadline; a request arriving after it is a TIMEOUT.
   */
  async complete(
    sessionId: string,
    reason: 'SUBMIT' | 'TIMEOUT',
    draft?: { questionId: string; sourceCode: string; language: keyof typeof LANGUAGES },
  ): Promise<void> {
    const promptVersionId = await this.ai.getPromptVersion('EVALUATION').then(
      (version) => version.id,
      () => null,
    );

    const completed = await this.prisma.$transaction(async (tx) => {
      await lockSession(tx, sessionId);

      const session = await tx.interviewSession.findUniqueOrThrow({ where: { id: sessionId } });

      if (session.status !== 'ACTIVE' || !session.expiresAt || !session.startedAt) {
        return false;
      }

      const now = new Date();
      const expired = now >= session.expiresAt;
      const completedAt = expired ? session.expiresAt : now;

      // The draft is stored only while time remains and only for a question that has no answer yet.
      if (draft && !expired) {
        const requestKey = `submit:${draft.questionId}`;
        const known = await tx.conversationEntry.findUnique({ where: { sessionId_requestKey: { sessionId, requestKey } } });
        const answered = await tx.interviewAnswer.count({ where: { questionId: draft.questionId } });

        if (!known && answered === 0) {
          const last = await tx.conversationEntry.aggregate({ where: { sessionId }, _max: { sequence: true } });
          const entry = await tx.conversationEntry.create({
            data: { sessionId, sequence: (last._max.sequence ?? 0) + 1, type: 'ANSWER', requestKey },
          });

          await tx.interviewAnswer.create({
            data: {
              id: entry.id,
              questionId: draft.questionId,
              sourceCode: draft.sourceCode,
              language: draft.language,
              runtimeVersion: LANGUAGES[draft.language].runtime,
            },
          });
        }
      }

      await tx.interviewSession.update({
        where: { id: sessionId },
        data: { status: 'COMPLETED', completedAt, completionReason: expired ? 'TIMEOUT' : reason },
      });

      if (promptVersionId && !(await tx.evaluationReport.findUnique({ where: { sessionId }, select: { id: true } }))) {
        await tx.evaluationReport.create({ data: { sessionId, promptVersionId } });
      }

      return true;
    });

    if (completed) {
      this.reports.queue(sessionId);
    }
  }
}
