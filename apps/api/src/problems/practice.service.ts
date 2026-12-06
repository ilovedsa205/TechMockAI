import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CodeRunnerService, outputsMatch } from '../sandbox/code-runner.service.js';
import type { PracticeRunDto } from './dto/practice-run.dto.js';
import { diagnose, type TestStatus } from './practice-diagnosis.js';

export interface PracticeResult {
  sequence: number;
  visibility: 'SAMPLE' | 'HIDDEN';
  status: TestStatus;
  timeMs: number;
  /** For a hidden test: what it checks. Never its data. */
  label: string | null;
  /** Why the test failed, in words; null when it passed. */
  diagnosis: string | null;
  /** Shown only for examples; hidden tests never reveal their data. */
  input: string | null;
  expectedOutput: string | null;
  actualOutput: string | null;
}

/** Practice runs on the problem page: nothing is stored and nothing counts towards history or statistics. */
@Injectable()
export class PracticeService {
  /** One run per user at a time (a single API process serves them), so a user cannot flood the sandbox. */
  private readonly running = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly runner: CodeRunnerService,
  ) {}

  async run(userId: string, problemId: string, dto: PracticeRunDto) {
    const problem = await this.prisma.codingProblem.findFirst({
      where: { id: problemId, status: 'PUBLISHED', topic: { isActive: true }, jobPosition: { isActive: true } },
      select: {
        hints: true,
        pitfalls: true,
        testCases: {
          where: { isActive: true, ...(dto.scope === 'SAMPLE' ? { visibility: 'SAMPLE' } : {}) },
          orderBy: { sequence: 'asc' },
          select: { visibility: true, label: true, inputData: true, expectedOutput: true, timeLimitMs: true, memoryLimitKb: true },
        },
      },
    });

    if (!problem) {
      throw new NotFoundException('Bài toán không tồn tại hoặc đã bị ẩn.');
    }

    if (this.running.has(userId)) {
      throw new ConflictException('Bạn đang có một lần chạy chưa xong. Vui lòng chờ kết quả.');
    }

    this.running.add(userId);

    // Compiled languages are built once for all tests.
    const prepared = await this.runner.prepare(dto.language, dto.sourceCode).catch((error: unknown) => {
      this.running.delete(userId);

      throw error;
    });

    try {
      const results: PracticeResult[] = [];

      for (const [index, test] of problem.testCases.entries()) {
        const outcome = await prepared.run(test.inputData, test.timeLimitMs, test.memoryLimitKb);

        if (outcome.status === 'UNAVAILABLE') {
          return { scope: dto.scope, status: 'FAILED' as const, errorMessage: 'Dịch vụ thực thi mã hiện không khả dụng. Vui lòng thử lại sau.', passed: 0, total: problem.testCases.length, results: [], hints: [] as string[] };
        }

        const isSample = test.visibility === 'SAMPLE';
        const status: TestStatus =
          outcome.status === 'OK' ? (outputsMatch(outcome.stdout, test.expectedOutput) ? 'PASS' : 'FAIL') : outcome.status === 'TIMEOUT' ? 'TIMEOUT' : outcome.status === 'MEMOUT' ? 'MEMOUT' : 'ERROR';

        results.push({
          sequence: index + 1,
          visibility: isSample ? 'SAMPLE' : 'HIDDEN',
          status,
          timeMs: Math.round(outcome.timeMs),
          label: isSample ? null : test.label,
          diagnosis: diagnose({ status, isSample, label: isSample ? null : test.label, limitMs: test.timeLimitMs, expected: test.expectedOutput, stdout: outcome.stdout, stderr: outcome.stderr }),
          input: isSample ? test.inputData : null,
          expectedOutput: isSample ? test.expectedOutput : null,
          // A runtime or compile error's message is shown for examples only: it may quote the input.
          actualOutput: isSample ? (outcome.status === 'OK' ? outcome.stdout : outcome.stderr).slice(0, 4000) : null,
        });
      }

      const passed = results.filter((result) => result.status === 'PASS').length;

      return {
        scope: dto.scope,
        status: 'READY' as const,
        errorMessage: null,
        passed,
        total: results.length,
        results,
        // Progressive hints are offered only when something failed.
        hints: passed < results.length ? problem.hints : [],
        pitfalls: passed < results.length ? problem.pitfalls : [],
      };
    } finally {
      await prepared.dispose();
      this.running.delete(userId);
    }
  }

  /** The idea behind the solution and the sample solutions, shown when a learner asks for them. */
  async solutions(problemId: string) {
    const problem = await this.prisma.codingProblem.findFirst({
      where: { id: problemId, status: 'PUBLISHED', topic: { isActive: true }, jobPosition: { isActive: true } },
      select: { approach: true, solutions: { orderBy: { language: 'asc' }, select: { language: true, sourceCode: true } } },
    });

    if (!problem) {
      throw new NotFoundException('Bài toán không tồn tại hoặc đã bị ẩn.');
    }

    return { approach: problem.approach, solutions: problem.solutions };
  }
}
