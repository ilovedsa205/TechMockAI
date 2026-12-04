import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';

import { asText } from '../ai/ai-output.js';
import { AiError } from '../ai/ai.error.js';
import { AiService } from '../ai/ai.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Language } from '../sandbox/code-runner.service.js';
import { buildHistory, sessionInclude, type LoadedSession } from './interview.common.js';
import type { RequestOptimizationDto } from './interview.dto.js';
import type { StatsQueryDto } from './stats-query.dto.js';
import { InterviewRunService, type RunCounts } from './interview-run.service.js';
import { coverageRatio, evaluationReference } from './knowledge-reference.js';
import { evidenceFraction, type ScoreEvidence } from './score-evidence.js';

const STALE_PROCESSING_MS = 3 * 60_000;

/** Round to the 3 decimals the score columns store. */
const round3 = (value: number) => Math.round(value * 1000) / 1000;

@Injectable()
export class InterviewReportService {
  private readonly logger = new Logger(InterviewReportService.name);
  /** Sessions whose evaluation runs in this process, with the start time. */
  private readonly active = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly runs: InterviewRunService,
  ) {}

  /** Fire-and-forget evaluation; failures are recorded on the report row, never thrown to the caller. */
  queue(sessionId: string): void {
    void this.evaluate(sessionId).catch((error: unknown) => this.logger.error(`Evaluation crashed for ${sessionId}: ${String(error)}`));
  }

  /** UC14 - score a COMPLETED session against its rubric version. Idempotent and single-flight per report row. */
  async evaluate(sessionId: string): Promise<void> {
    this.active.set(sessionId, Date.now());

    try {
      await this.evaluateNow(sessionId);
    } finally {
      this.active.delete(sessionId);
    }
  }

  private async evaluateNow(sessionId: string): Promise<void> {
    let report = await this.prisma.evaluationReport.findUnique({ where: { sessionId } });

    if (!report) {
      try {
        const prompt = await this.ai.getPromptVersion('EVALUATION');

        report = await this.prisma.evaluationReport.create({ data: { sessionId, promptVersionId: prompt.id } });
      } catch (error) {
        this.logger.warn(`No evaluation report created for ${sessionId}: ${String(error)}`);

        return;
      }
    }

    // Re-pin to the newest evaluation prompt while the report is not yet being processed (the DB freezes it afterwards).
    const promptVersionId = await this.ai.getPromptVersion('EVALUATION').then((version) => version.id, () => report.promptVersionId);

    // Claim the row; PENDING/FAILED -> PROCESSING (the CHECK requires error fields to be cleared).
    const claimed = await this.prisma.evaluationReport.updateMany({
      where: { id: report.id, status: { in: ['PENDING', 'FAILED'] } },
      data: { status: 'PROCESSING', errorCode: null, completedAt: null, promptVersionId },
    });

    if (claimed.count !== 1) {
      return;
    }

    try {
      await this.score(sessionId, report.id, promptVersionId);
    } catch (error) {
      const errorCode = error instanceof AiError ? error.code : 'EVALUATION_ERROR';

      this.logger.warn(`Evaluation failed for ${sessionId}: ${String(error)}`);
      await this.prisma.evaluationReport.update({
        where: { id: report.id },
        data: { status: 'FAILED', errorCode, completedAt: new Date() },
      });
    }
  }

  private async score(sessionId: string, reportId: string, pinnedPromptId: string): Promise<void> {
    const session = await this.prisma.interviewSession.findUniqueOrThrow({
      where: { id: sessionId },
      include: { ...sessionInclude, rubricVersion: { include: { criteria: { orderBy: { sequence: 'asc' } } } } },
    });
    const criteria = session.rubricVersion.criteria;

    // Latest code answer per CODE question; every test (including HIDDEN) is run on the final submission.
    const testLines: string[] = [];
    const tests = { passed: 0, total: 0, unavailable: false };
    const latestByQuestion = new Map<string, LoadedSession['entries'][number]>();

    for (const entry of session.entries) {
      if (entry.type === 'ANSWER' && entry.answer?.sourceCode) {
        latestByQuestion.set(entry.answer.questionId, entry);
      }
    }

    for (const answerEntry of latestByQuestion.values()) {
      const answer = answerEntry.answer!;
      const question = session.entries.find((entry) => entry.id === answer.questionId)?.question;

      if (!question?.problemId || !answer.language) {
        continue;
      }

      const counts = await this.runs.runFinal(question.id, answerEntry.id, question.problemId, answer.language as Language, answer.sourceCode!);

      testLines.push(describeCounts(question.problem?.title ?? 'Bài lập trình', counts));
      tests.passed += counts.passed;
      tests.total += counts.total;
      tests.unavailable ||= counts.unavailable;
    }

    // What the server measured itself; the model's scores for the matching criteria are kept consistent with it.
    const hasCodeQuestion = session.entries.some((entry) => entry.type === 'QUESTION' && entry.question?.questionType === 'CODE');
    const evidence: ScoreEvidence = {
      testRatio: !hasCodeQuestion || tests.unavailable ? null : tests.total ? tests.passed / tests.total : 0,
      coverageRatio: coverageRatio(session.entries),
    };

    const { data } = await this.ai.runJson('EVALUATION', {
      position: session.jobPositionNameSnapshot,
      topic: session.topicNameSnapshot,
      difficulty: session.difficulty,
      hintsUsed: String(session.entries.filter((entry) => entry.type === 'HINT').length),
      transcript: buildHistory(session.entries, 4000),
      reference: evaluationReference(session.entries),
      // Measured by the server; used by the built-in engine, ignored by prompt templates.
      testRatio: evidence.testRatio === null ? '' : String(evidence.testRatio),
      coverageRatio: evidence.coverageRatio === null ? '' : String(evidence.coverageRatio),
      testSummary: testLines.length ? testLines.join('\n') : 'Ứng viên không nộp mã nguồn.',
      rubric: criteria.map((c) => `- ${c.code} | ${c.name} | ${c.description} | điểm tối đa ${Number(c.maxScore)}`).join('\n'),
    }, pinnedPromptId);

    const rows = Array.isArray(data['criteria']) ? (data['criteria'] as Record<string, unknown>[]) : [];
    const scores = criteria.map((criterion) => {
      const row = rows.find((candidate) => candidate['code'] === criterion.code);
      const value = Number(row?.['score']);

      if (!row || !Number.isFinite(value)) {
        throw new AiError('AI_BAD_OUTPUT', `Thiếu điểm cho tiêu chí ${criterion.code}.`);
      }

      const max = Number(criterion.maxScore);
      const modelScore = Math.min(Math.max(value, 0), max);
      const score = round3(evidenceFraction(criterion.code, modelScore / max, evidence) * max);
      const comment = asText(row['comment']) || 'Không có nhận xét.';

      return {
        criterion,
        score,
        comment: Math.abs(score - modelScore) > 0.001 ? `${comment} (Điểm được điều chỉnh theo kết quả hệ thống đo được: Test Case, ý chính đã nêu.)` : comment,
      };
    });

    // Converted score = (score / max) x weight, summed on a 100 scale.
    const total = round3(scores.reduce((sum, item) => sum + (item.score / Number(item.criterion.maxScore)) * Number(item.criterion.weight) * 100, 0));
    const text = (key: string) => asText(data[key]) || 'Không có nội dung.';

    await this.prisma.$transaction(async (tx) => {
      await tx.criterionScore.deleteMany({ where: { reportId } });
      await tx.criterionScore.createMany({
        data: scores.map((item) => ({
          reportId,
          rubricCriterionId: item.criterion.id,
          score: new Prisma.Decimal(item.score),
          comment: item.comment,
        })),
      });
      await tx.evaluationReport.update({
        where: { id: reportId },
        data: {
          status: 'READY',
          totalScore: new Prisma.Decimal(Math.min(Math.max(total, 0), 100)),
          summaryComment: text('summary'),
          strengths: text('strengths'),
          improvementAreas: text('improvements'),
          improvementRecommendations: text('recommendations'),
          errorCode: null,
          completedAt: new Date(),
        },
      });
    });
  }

  /**
   * A report that never finishes: its evaluation is tracked in memory (this process), so a PROCESSING row nobody tracks
   * (API restarted) is orphaned at once, and a tracked or still-PENDING one is stale after STALE_PROCESSING_MS.
   */
  private isStale(status: string, createdAt: Date, sessionId: string): boolean {
    if (status !== 'PENDING' && status !== 'PROCESSING') {
      return false;
    }

    const startedAt = this.active.get(sessionId);

    if (startedAt !== undefined) {
      return Date.now() - startedAt > STALE_PROCESSING_MS;
    }

    return status === 'PROCESSING' || Date.now() - createdAt.getTime() > STALE_PROCESSING_MS;
  }

  /** Retry a failed (or long-stuck) evaluation. */
  async retry(userId: string, sessionId: string) {
    const session = await this.prisma.interviewSession.findFirst({
      where: { id: sessionId, userProfileId: userId },
      include: { evaluationReport: true },
    });

    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên phỏng vấn.');
    }

    if (session.status !== 'COMPLETED') {
      throw new ConflictException('Phiên chưa kết thúc.');
    }

    const report = session.evaluationReport;
    const stuck = report ? this.isStale(report.status, report.createdAt, sessionId) : false;

    if (report && report.status !== 'FAILED' && !stuck) {
      return { status: report.status };
    }

    if (report && stuck) {
      await this.prisma.evaluationReport.update({ where: { id: report.id }, data: { status: 'FAILED', errorCode: 'EVALUATION_STALLED', completedAt: new Date() } });
    }

    this.queue(sessionId);

    return { status: 'PENDING' };
  }

  /** The report page: scores per criterion, code results as counts only, and refactoring suggestions. */
  async getReport(userId: string, sessionId: string) {
    const session = await this.prisma.interviewSession.findFirst({
      where: { id: sessionId, userProfileId: userId },
      include: {
        ...sessionInclude,
        rubricVersion: { include: { criteria: { orderBy: { sequence: 'asc' } } } },
        evaluationReport: { include: { criterionScores: true } },
      },
    });

    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên phỏng vấn.');
    }

    if (session.status !== 'COMPLETED') {
      throw new ConflictException('Báo cáo chỉ có sau khi phiên kết thúc.');
    }

    const report = session.evaluationReport;
    const scoreByCriterion = new Map((report?.criterionScores ?? []).map((row) => [row.rubricCriterionId, row]));
    const codeAnswers = session.entries.filter((entry) => entry.type === 'ANSWER' && entry.answer?.sourceCode);
    const finalRuns = await this.prisma.codeExecutionRun.findMany({
      where: { purpose: 'FINAL', answerId: { in: codeAnswers.map((entry) => entry.id) } },
      orderBy: { createdAt: 'desc' },
      include: { testResults: { include: { testCase: { select: { label: true } } } } },
    });
    const optimizations = await this.prisma.optimizationSuggestion.findMany({
      where: { answerId: { in: codeAnswers.map((entry) => entry.id) } },
      orderBy: { createdAt: 'desc' },
    });

    return {
      canRetry: report ? this.isStale(report.status, report.createdAt, sessionId) || report.status === 'FAILED' : true,
      session: {
        id: session.id,
        topic: session.topicNameSnapshot,
        position: session.jobPositionNameSnapshot,
        difficulty: session.difficulty,
        durationMinutes: session.durationMinutes,
        startedAt: session.startedAt,
        completedAt: session.completedAt,
        completionReason: session.completionReason,
        hintsUsed: session.entries.filter((entry) => entry.type === 'HINT').length,
      },
      report: report && {
        status: report.status,
        totalScore: report.totalScore === null ? null : Number(report.totalScore),
        summary: report.summaryComment,
        strengths: report.strengths,
        improvements: report.improvementAreas,
        recommendations: report.improvementRecommendations,
        errorCode: report.errorCode,
      },
      criteria: session.rubricVersion.criteria.map((criterion) => {
        const row = scoreByCriterion.get(criterion.id);
        const max = Number(criterion.maxScore);

        return {
          code: criterion.code,
          name: criterion.name,
          description: criterion.description,
          weight: Number(criterion.weight),
          maxScore: max,
          score: row ? Number(row.score) : null,
          percent: row ? round3((Number(row.score) / max) * 100) : null,
          comment: row?.comment ?? null,
        };
      }),
      codeResults: codeAnswers.map((entry) => {
        const question = session.entries.find((row) => row.id === entry.answer!.questionId)?.question;
        const run = finalRuns.find((candidate) => candidate.answerId === entry.id); // newest first: the latest attempt
        const counts = run ? this.runs.count(run) : null;

        return {
          answerId: entry.id,
          title: question?.problem?.title ?? 'Bài lập trình',
          language: entry.answer!.language,
          sourceCode: entry.answer!.sourceCode,
          counts,
          // Per-test status only: never the input or expected output (hidden tests stay opaque).
          tests: (run?.testResults ?? [])
            .toSorted((a, b) => a.sequence - b.sequence)
            .map((result) => ({
              sequence: result.sequence,
              type: result.typeSnapshot,
              // The admin's label of a hidden test says what it checks; its data is never shown.
              label: result.typeSnapshot === 'HIDDEN' ? (result.testCase.label ?? null) : null,
              status: result.status,
              timeMs: result.executionTimeMs === null ? null : Number(result.executionTimeMs),
              memoryKb: result.memoryUsedKb === null ? null : Number(result.memoryUsedKb),
            })),
        };
      }),
      optimizations: optimizations.map((row) => ({
        id: row.id,
        answerId: row.answerId,
        status: row.status,
        explanation: row.explanation,
        suggestedSourceCode: row.suggestedSourceCode,
        errorCode: row.errorCode,
        createdAt: row.createdAt,
      })),
    };
  }

  /** UC15 - ask the AI for a better version of a submitted solution. One row per requestKey. */
  async requestOptimization(userId: string, sessionId: string, dto: RequestOptimizationDto) {
    const session = await this.prisma.interviewSession.findFirst({ where: { id: sessionId, userProfileId: userId }, include: sessionInclude });

    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên phỏng vấn.');
    }

    if (session.status !== 'COMPLETED') {
      throw new ConflictException('Chỉ có thể xem đề xuất tối ưu sau khi phiên kết thúc.');
    }

    const answerEntry = session.entries.find((entry) => entry.id === dto.answerId && entry.type === 'ANSWER');

    if (!answerEntry?.answer?.sourceCode) {
      throw new NotFoundException('Không tìm thấy bài nộp có mã nguồn.');
    }

    const existing = await this.prisma.optimizationSuggestion.findUnique({
      where: { answerId_requestKey: { answerId: dto.answerId, requestKey: dto.requestKey } },
    });

    if (existing) {
      return existing;
    }

    // One suggestion per answer: a ready one is shown again, one still being produced is returned as is (no second AI call).
    const current = await this.prisma.optimizationSuggestion.findFirst({
      where: { answerId: dto.answerId, status: { in: ['READY', 'PROCESSING'] } },
      orderBy: { createdAt: 'desc' },
    });

    if (current && (current.status === 'READY' || Date.now() - current.createdAt.getTime() <= STALE_PROCESSING_MS)) {
      return current;
    }

    if (current) {
      await this.prisma.optimizationSuggestion.update({ where: { id: current.id }, data: { status: 'FAILED', errorCode: 'OPTIMIZATION_STALLED' } });
    }

    const prompt = await this.ai.getPromptVersion('REFACTOR').catch((error: unknown) => this.ai.toHttp(error));
    const row = await this.prisma.optimizationSuggestion.create({
      data: { answerId: dto.answerId, promptVersionId: prompt.id, requestKey: dto.requestKey, status: 'PROCESSING' },
    });
    const question = session.entries.find((entry) => entry.id === answerEntry.answer!.questionId)?.question;

    try {
      const { data } = await this.ai.runJson('REFACTOR', {
        question: question?.content ?? '',
        code: answerEntry.answer.sourceCode,
        language: answerEntry.answer.language ?? '',
        testSummary: question ? await this.runs.sampleSummary(question.id) : '',
      });
      const explanation = asText(data['explanation']);
      const suggested = typeof data['suggestedSourceCode'] === 'string' ? data['suggestedSourceCode'] : '';

      if (!explanation || !suggested.trim()) {
        throw new AiError('AI_BAD_OUTPUT', 'Đề xuất tối ưu thiếu nội dung.');
      }

      return await this.prisma.optimizationSuggestion.update({
        where: { id: row.id },
        data: { status: 'READY', explanation, suggestedSourceCode: suggested },
      });
    } catch (error) {
      const errorCode = error instanceof AiError ? error.code : 'AI_ERROR';

      return this.prisma.optimizationSuggestion.update({ where: { id: row.id }, data: { status: 'FAILED', errorCode } });
    }
  }

  /** UC18 - score history and per-criterion strengths across completed, successfully evaluated sessions. */
  async stats(userId: string, query: StatsQueryDto = {}) {
    // Inclusive Asia/Ho_Chi_Minh days on the session's creation time.
    const createdAt: { gte?: Date; lt?: Date } = {};

    if (query.from) {
      createdAt.gte = new Date(`${query.from}T00:00:00+07:00`);
    }

    if (query.to) {
      createdAt.lt = new Date(new Date(`${query.to}T00:00:00+07:00`).getTime() + 86_400_000);
    }

    if ([createdAt.gte, createdAt.lt].some((date) => date && Number.isNaN(date.getTime()))) {
      throw new BadRequestException('Khoảng ngày không hợp lệ.');
    }

    const reports = await this.prisma.evaluationReport.findMany({
      where: {
        status: 'READY',
        session: {
          userProfileId: userId,
          ...(query.topicId ? { topicId: query.topicId } : {}),
          ...(query.difficulty ? { difficulty: query.difficulty } : {}),
          ...(createdAt.gte || createdAt.lt ? { createdAt } : {}),
        },
      },
      orderBy: { session: { completedAt: 'asc' } },
      include: {
        session: {
          select: {
            id: true,
            completedAt: true,
            topicId: true,
            topicNameSnapshot: true,
            jobPositionNameSnapshot: true,
            rubricVersionId: true,
            rubricVersion: { select: { versionNumber: true, rubric: { select: { name: true } } } },
          },
        },
        criterionScores: { include: { rubricCriterion: true } },
      },
    });

    const sessions = reports.map((report) => ({
      sessionId: report.session.id,
      completedAt: report.session.completedAt,
      topicId: report.session.topicId,
      topic: report.session.topicNameSnapshot,
      position: report.session.jobPositionNameSnapshot,
      rubricVersionId: report.session.rubricVersionId,
      totalScore: Number(report.totalScore),
      criteria: report.criterionScores.map((row) => ({
        code: row.rubricCriterion.code,
        name: row.rubricCriterion.name,
        percent: round3((Number(row.score) / Number(row.rubricCriterion.maxScore)) * 100),
      })),
    }));

    // Scores of different rubric versions are not strictly comparable: the versions present are listed so the UI can say so.
    const versions = new Map<string, { id: string; label: string; sessions: number }>();

    for (const report of reports) {
      const id = report.session.rubricVersionId;
      const current = versions.get(id);

      versions.set(id, {
        id,
        label: `${report.session.rubricVersion.rubric.name} v${report.session.rubricVersion.versionNumber}`,
        sessions: (current?.sessions ?? 0) + 1,
      });
    }

    const byCriterion = new Map<string, { name: string; total: number; count: number }>();

    for (const session of sessions) {
      for (const criterion of session.criteria) {
        const current = byCriterion.get(criterion.code) ?? { name: criterion.name, total: 0, count: 0 };

        byCriterion.set(criterion.code, { name: current.name, total: current.total + criterion.percent, count: current.count + 1 });
      }
    }

    const averages = [...byCriterion.entries()].map(([code, value]) => ({ code, name: value.name, percent: round3(value.total / value.count) }));
    const scores = sessions.map((session) => session.totalScore);

    return {
      count: sessions.length,
      averageScore: scores.length ? round3(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      bestScore: scores.length ? Math.max(...scores) : null,
      sessions,
      criterionAverages: averages,
      rubricVersions: [...versions.values()],
    };
  }
}

function describeCounts(title: string, counts: RunCounts): string {
  if (counts.unavailable) {
    return `- ${title}: không chạy được Test Case do dịch vụ thực thi mã không khả dụng.`;
  }

  return `- ${title}: đạt ${counts.passed}/${counts.total} Test Case (mẫu ${counts.samplePassed}/${counts.sampleTotal}, ẩn ${counts.hiddenPassed}/${counts.hiddenTotal}).`;
}
