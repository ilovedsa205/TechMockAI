import { BadRequestException, ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CodeRunnerService, LANGUAGES, outputsMatch, type Language } from '../sandbox/code-runner.service.js';
import { diagnose } from '../problems/practice-diagnosis.js';
import { lockSession, MAX_SAMPLE_RUNS_PER_SESSION, type Tx } from './interview.common.js';
import type { RunCodeDto } from './interview.dto.js';

type TestStatus = 'PASS' | 'FAIL' | 'ERROR' | 'TIMEOUT' | 'MEMOUT';

export interface RunCounts {
  passed: number;
  total: number;
  samplePassed: number;
  sampleTotal: number;
  hiddenPassed: number;
  hiddenTotal: number;
  unavailable: boolean;
}

const STALE_RUN_MS = 2 * 60_000;
const runInclude = { testResults: { orderBy: { sequence: 'asc' } } } satisfies Prisma.CodeExecutionRunInclude;
type RunWithResults = Prisma.CodeExecutionRunGetPayload<{ include: typeof runInclude }>;

export interface RunResultView {
  sequence: number;
  input: string;
  expectedOutput: string;
  actualOutput: string | null;
  status: string;
  timeMs: number | null;
}

/** What the candidate sees of a run: SAMPLE cases only, never hidden ones. */
export interface RunView {
  id: string;
  status: string;
  errorMessage: string | null;
  createdAt: Date;
  results: RunResultView[];
}

@Injectable()
export class InterviewRunService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly runner: CodeRunnerService,
  ) {}

  /** UC12 - run the candidate's code against the SAMPLE test cases only. The session must already be verified ACTIVE. */
  async runSample(sessionId: string, dto: RunCodeDto) {
    const question = await this.codeQuestion(sessionId, dto.questionId);
    const existing = await this.prisma.codeExecutionRun.findUnique({
      where: { questionId_requestKey: { questionId: question.id, requestKey: dto.requestKey } },
      include: runInclude,
    });

    if (existing) {
      return this.present(existing);
    }

    // A run left unfinished by a crash would block every later sample run of this question (one unfinished run per question).
    await this.failStale(question.id);

    const tests = await this.prisma.testCase.findMany({
      where: { problemId: question.problemId!, visibility: 'SAMPLE', isActive: true },
      orderBy: { sequence: 'asc' },
    });

    if (tests.length === 0) {
      throw new UnprocessableEntityException('Bài toán chưa có Test Case mẫu để chạy thử.');
    }

    let run: RunWithResults;

    try {
      // The session row lock makes "count, then create" race-free, so the per-session limit cannot be exceeded.
      run = await this.prisma.$transaction(async (tx) => {
        await lockSession(tx, sessionId);

        const usedRuns = await tx.codeExecutionRun.count({
          where: { purpose: 'SAMPLE', question: { entry: { sessionId } } },
        });

        if (usedRuns >= MAX_SAMPLE_RUNS_PER_SESSION) {
          throw new ConflictException(`Mỗi phiên chỉ được chạy thử tối đa ${MAX_SAMPLE_RUNS_PER_SESSION} lần.`);
        }

        return this.createRun(tx, question.id, null, 'SAMPLE', dto.requestKey, dto.sourceCode, dto.language, tests);
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const winner = await this.prisma.codeExecutionRun.findUnique({
          where: { questionId_requestKey: { questionId: question.id, requestKey: dto.requestKey } },
          include: runInclude,
        });

        if (!winner) {
          // The unique index allows one unfinished SAMPLE run per question.
          throw new ConflictException('Đang có một lần chạy thử chưa hoàn tất. Vui lòng chờ kết quả.');
        }

        return this.present(winner);
      }

      throw error;
    }

    return this.present(await this.execute(run, dto.language, dto.sourceCode));
  }

  /** Run every test case (including HIDDEN) for a submitted code answer. A finished run is reused; a failed one is retried as a new attempt. */
  async runFinal(questionId: string, answerId: string, problemId: string, language: Language, sourceCode: string): Promise<RunCounts> {
    const attempts = await this.prisma.codeExecutionRun.findMany({
      where: { answerId, purpose: 'FINAL' },
      orderBy: { createdAt: 'desc' },
      include: runInclude,
    });
    let run: RunWithResults | undefined = attempts[0];

    if (run && run.status !== 'READY' && run.status !== 'FAILED' && Date.now() - run.createdAt.getTime() > STALE_RUN_MS) {
      await this.fail(run.id, 'Lần chạy trước bị gián đoạn.');
      run = undefined;
    } else if (run?.status === 'FAILED') {
      run = undefined;
    }

    if (!run) {
      const tests = await this.prisma.testCase.findMany({ where: { problemId, isActive: true }, orderBy: [{ visibility: 'desc' }, { sequence: 'asc' }] });

      if (tests.length === 0) {
        return { passed: 0, total: 0, samplePassed: 0, sampleTotal: 0, hiddenPassed: 0, hiddenTotal: 0, unavailable: false };
      }

      const requestKey = attempts.length === 0 ? `final:${answerId}` : `final:${answerId}:${attempts.length}`;

      run = await this.prisma.$transaction((tx) => this.createRun(tx, questionId, answerId, 'FINAL', requestKey, sourceCode, language, tests));
    }

    if (run.status !== 'READY' && run.status !== 'FAILED') {
      run = await this.execute(run, language, sourceCode);
    }

    return this.count(run);
  }

  /** Counts only: hidden test case content never leaves the server. */
  count(run: RunWithResults): RunCounts {
    const tally = (type: string) => run.testResults.filter((result) => result.typeSnapshot === type);
    const passed = (rows: typeof run.testResults) => rows.filter((result) => result.status === 'PASS').length;

    return {
      passed: passed(run.testResults),
      total: run.testResults.length,
      samplePassed: passed(tally('SAMPLE')),
      sampleTotal: tally('SAMPLE').length,
      hiddenPassed: passed(tally('HIDDEN')),
      hiddenTotal: tally('HIDDEN').length,
      unavailable: run.status === 'FAILED',
    };
  }

  /** Candidate-facing view: SAMPLE cases only. */
  present(run: RunWithResults): RunView {
    return {
      id: run.id,
      status: run.status,
      errorMessage: run.errorMessage,
      createdAt: run.createdAt,
      results: run.testResults
        .filter((result) => result.typeSnapshot === 'SAMPLE')
        .map((result) => ({
          sequence: result.sequence,
          input: result.inputSnapshot,
          expectedOutput: result.expectedOutputSnapshot,
          actualOutput: result.actualOutput,
          status: result.status,
          timeMs: result.executionTimeMs === null ? null : Number(result.executionTimeMs),
        })),
    };
  }

  /** Latest SAMPLE run of a question as a one-line summary for AI prompts. */
  async sampleSummary(questionId: string): Promise<string> {
    const run = await this.prisma.codeExecutionRun.findFirst({
      where: { questionId, purpose: 'SAMPLE', status: 'READY' },
      orderBy: { createdAt: 'desc' },
      include: runInclude,
    });

    if (!run) {
      return 'Ứng viên chưa chạy thử mã.';
    }

    const counts = this.count(run);

    return `Lần chạy thử gần nhất: đạt ${counts.passed}/${counts.total} Test Case mẫu.`;
  }

  /**
   * What the latest sample run showed, in words a hint can answer: which example failed and why. Only examples are quoted
   * (the candidate has seen them); a hidden test is never run before submitting, so none of its data can appear here.
   */
  async sampleDiagnosis(questionId: string): Promise<string> {
    const run = await this.prisma.codeExecutionRun.findFirst({
      where: { questionId, purpose: 'SAMPLE', status: 'READY' },
      orderBy: { createdAt: 'desc' },
      include: runInclude,
    });

    if (!run) {
      return 'Ứng viên chưa chạy thử mã.';
    }

    const failed = run.testResults.filter((result) => result.status !== 'PASS');

    if (failed.length === 0) {
      return `Lần chạy thử gần nhất: đạt ${run.testResults.length}/${run.testResults.length} Test Case mẫu; còn lại là Test Case ẩn (trường hợp biên và dữ liệu lớn). Mã có thể đã được sửa sau lần chạy đó.`;
    }

    const lines = failed.slice(0, 2).map((result) => {
      const actual = result.actualOutput ?? '';
      const status = result.status as TestStatus;
      const why = diagnose({
        status,
        isSample: true,
        label: null,
        limitMs: result.timeLimitMsSnapshot,
        expected: result.expectedOutputSnapshot,
        stdout: status === 'ERROR' ? '' : actual,
        stderr: status === 'ERROR' ? actual : '',
      });

      return `- Test mẫu ${result.sequence}: ${why}`;
    });

    return [`Lần chạy thử gần nhất: đạt ${run.testResults.length - failed.length}/${run.testResults.length} Test Case mẫu (mã có thể đã được sửa sau đó).`, ...lines].join('\n');
  }

  private async codeQuestion(sessionId: string, questionId: string) {
    const question = await this.prisma.interviewQuestion.findFirst({
      where: { id: questionId, entry: { sessionId } },
      select: { id: true, questionType: true, problemId: true },
    });

    if (!question) {
      throw new NotFoundException('Câu hỏi không thuộc phiên này.');
    }

    if (question.questionType !== 'CODE' || !question.problemId) {
      throw new BadRequestException('Chỉ có thể chạy thử mã cho câu hỏi lập trình.');
    }

    // Only the current coding question (the one still waiting for its answer) can be run.
    if ((await this.prisma.interviewAnswer.count({ where: { questionId: question.id } })) > 0) {
      throw new ConflictException('Câu hỏi này đã được nộp, không thể chạy thử nữa.');
    }

    return question;
  }

  /** Finish a run that did not complete (crash, restart): open tests become ERROR so the run can be closed as FAILED. */
  private async fail(runId: string, message: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.codeExecutionTestResult.updateMany({ where: { executionRunId: runId, status: 'QUEUED' }, data: { status: 'ERROR' } });
      await tx.codeExecutionRun.updateMany({
        where: { id: runId, status: { in: ['QUEUED', 'RUNNING'] } },
        data: { status: 'FAILED', errorMessage: message, completedAt: new Date() },
      });
    });
  }

  private async failStale(questionId: string): Promise<void> {
    const stale = await this.prisma.codeExecutionRun.findMany({
      where: { questionId, status: { in: ['QUEUED', 'RUNNING'] }, createdAt: { lt: new Date(Date.now() - STALE_RUN_MS) } },
      select: { id: true },
    });

    for (const row of stale) {
      await this.fail(row.id, 'Lần chạy trước bị gián đoạn.');
    }
  }

  private createRun(
    client: Tx,
    questionId: string,
    answerId: string | null,
    purpose: 'SAMPLE' | 'FINAL',
    requestKey: string,
    sourceCode: string,
    language: Language,
    tests: { id: string; sequence: number; visibility: string; inputData: string; expectedOutput: string; timeLimitMs: number; memoryLimitKb: number }[],
  ) {
    return client.codeExecutionRun.create({
      data: {
        questionId,
        answerId,
        requestKey,
        purpose,
        sourceCodeSnapshot: sourceCode,
        language,
        runtimeVersion: LANGUAGES[language].runtime,
        status: 'RUNNING',
        testResults: {
          create: tests.map((test, index) => ({
            testCaseId: test.id,
            sequence: index + 1,
            typeSnapshot: test.visibility,
            inputSnapshot: test.inputData,
            expectedOutputSnapshot: test.expectedOutput,
            timeLimitMsSnapshot: test.timeLimitMs,
            memoryLimitKbSnapshot: test.memoryLimitKb,
          })),
        },
      },
      include: runInclude,
    });
  }

  /** Run the tests of a run; whatever goes wrong, the run ends FAILED instead of staying RUNNING (which would block later runs). */
  private async execute(run: RunWithResults, language: Language, sourceCode: string): Promise<RunWithResults> {
    try {
      return await this.executeTests(run, language, sourceCode);
    } catch {
      await this.fail(run.id, 'Không thể chạy mã lúc này. Vui lòng thử lại.');

      return this.prisma.codeExecutionRun.findUniqueOrThrow({ where: { id: run.id }, include: runInclude });
    }
  }

  /** Run each test in its own container, record the outcome row by row, then close the run. */
  private async executeTests(run: RunWithResults, language: Language, sourceCode: string): Promise<RunWithResults> {
    let unavailable = false;

    // Compiled languages are built once; every test then runs the same build.
    const prepared = await this.runner.prepare(language, sourceCode);

    try {
      for (const result of run.testResults) {
        let status: TestStatus = 'ERROR';
        let actual = '';
        let timeMs = 0;

        if (!unavailable) {
          const outcome = await prepared.run(result.inputSnapshot, result.timeLimitMsSnapshot, result.memoryLimitKbSnapshot);

          if (outcome.status === 'UNAVAILABLE') {
            unavailable = true;
          } else {
            timeMs = outcome.timeMs;

            if (outcome.status === 'OK') {
              actual = outcome.stdout;
              status = outputsMatch(actual, result.expectedOutputSnapshot) ? 'PASS' : 'FAIL';
            } else if (outcome.status === 'TIMEOUT') {
              status = 'TIMEOUT';
            } else if (outcome.status === 'MEMOUT') {
              status = 'MEMOUT';
            } else {
              actual = outcome.stderr.slice(0, 4000);
            }
          }
        }

        await this.prisma.codeExecutionTestResult.update({
          where: { id: result.id },
          data: { status, actualOutput: actual.slice(0, 16000), executionTimeMs: new Prisma.Decimal(timeMs) },
        });
      }
    } finally {
      await prepared.dispose();
    }

    return this.prisma.codeExecutionRun.update({
      where: { id: run.id },
      data: {
        status: unavailable ? 'FAILED' : 'READY',
        errorMessage: unavailable ? 'Dịch vụ thực thi mã hiện không khả dụng. Vui lòng thử lại sau.' : null,
        completedAt: new Date(),
      },
      include: runInclude,
    });
  }
}
