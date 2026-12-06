import { randomUUID } from 'node:crypto';

import { Test } from '@nestjs/testing';

import { AppModule } from '../src/app.module.js';
import { Prisma } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * These tests talk to the database directly: the rules under test must hold even if application code is wrong.
 */
describe('Database integrity (phase 2 triggers and views)', () => {
  let db: PrismaService;
  let close: () => Promise<void>;
  const run = randomUUID().slice(0, 8);
  const ids: Record<string, string> = {};
  const sessions: string[] = [];

  const COMPLETE = { status: 'COMPLETED', completionReason: 'SUBMIT' } as const;

  async function newSession(): Promise<string> {
    const session = await db.interviewSession.create({
      data: {
        userProfileId: ids['user']!,
        topicId: ids['topic']!,
        jobPositionId: ids['position']!,
        topicNameSnapshot: 'Chủ đề',
        jobPositionNameSnapshot: 'Vị trí',
        difficulty: 'EASY',
        durationMinutes: 30,
        userEntitlementId: ids['entitlement']!,
        hintLimitSnapshot: 1,
        rubricVersionId: ids['rubricVersion']!,
      },
    });

    sessions.push(session.id);

    return session.id;
  }

  /** The only legal way to start: flip the status and write the usage row in one transaction. */
  async function start(sessionId: string): Promise<void> {
    await db.$transaction([
      db.interviewSession.update({ where: { id: sessionId }, data: { status: 'ACTIVE' } }),
      db.interviewUsage.create({ data: { sessionId, userEntitlementId: ids['entitlement']!, createdAt: new Date() } }),
    ]);
  }

  async function activeSession(): Promise<string> {
    const session = await db.interviewSession.create({
      data: {
        userProfileId: ids['user']!,
        topicId: ids['topic']!,
        jobPositionId: ids['position']!,
        topicNameSnapshot: 't',
        jobPositionNameSnapshot: 'p',
        difficulty: 'EASY',
        durationMinutes: 30,
        userEntitlementId: ids['entitlement']!,
        hintLimitSnapshot: 1,
        rubricVersionId: ids['rubricVersion']!,
        status: 'ACTIVE',
        startedAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 60_000),
      },
    });

    sessions.push(session.id);

    return session.id;
  }

  async function addEntry(sessionId: string, sequence: number, type: 'QUESTION' | 'ANSWER' | 'HINT' | 'FEEDBACK', detail: (id: string, tx: Prisma.TransactionClient) => Promise<unknown>) {
    return db.$transaction(async (tx) => {
      const entry = await tx.conversationEntry.create({ data: { sessionId, sequence, type, requestKey: randomUUID() } });

      await detail(entry.id, tx);

      return entry.id;
    });
  }

  const question = (sessionId: string, sequence: number) =>
    addEntry(sessionId, sequence, 'QUESTION', (id, tx) =>
      tx.interviewQuestion.create({ data: { id, questionType: 'TEXT', content: 'Câu hỏi?', promptVersionId: ids['interviewPrompt']! } }),
    );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = moduleRef.createNestApplication();

    await app.init();
    close = () => app.close();
    db = app.get(PrismaService);

    const admin = await db.account.create({
      data: { email: `ig-admin-${run}@example.com`, passwordHash: 'x', role: 'ADMIN', adminProfile: { create: { fullName: 'IG admin' } } },
    });
    const user = await db.account.create({
      data: { email: `ig-user-${run}@example.com`, passwordHash: 'x', role: 'USER', userProfile: { create: { fullName: 'IG user' } } },
    });
    const topic = await db.topic.create({ data: { name: `IG topic ${run}`, description: 'x' } });
    const position = await db.jobPosition.create({ data: { name: `IG position ${run}` } });
    const problem = await db.codingProblem.create({
      data: {
        topicId: topic.id,
        jobPositionId: position.id,
        title: `IG problem ${run}`,
        description: 'x',
        difficulty: 'EASY',
        status: 'PUBLISHED',
        lastEditorId: admin.id,
        testCases: {
          create: [
            { sequence: 1, visibility: 'SAMPLE', inputData: 'a', expectedOutput: 'b', timeLimitMs: 1000, memoryLimitKb: 65536 },
            { sequence: 2, visibility: 'HIDDEN', inputData: 'secret-in', expectedOutput: 'secret-out', timeLimitMs: 1000, memoryLimitKb: 65536 },
          ],
        },
      },
      include: { testCases: true },
    });
    const plan = await db.servicePlan.create({
      data: { code: `IG_${run}`, name: 'IG', publishedPrice: 0, currencyCode: 'VND', benefits: 'x', adminId: admin.id },
    });
    const entitlement = await db.userEntitlement.create({
      data: { userProfileId: user.id, servicePlanId: plan.id, startsAt: new Date(Date.now() - 1000), sessionLimit: 1, hintLimit: 1 },
    });
    const rubric = await db.rubric.create({ data: { code: `IG_${run}`, name: 'IG' } });
    const draft = await db.rubricVersion.create({
      data: {
        rubricId: rubric.id,
        versionNumber: 1,
        adminId: admin.id,
        criteria: {
          create: [
            { code: 'A', name: 'A', description: 'a', weight: '0.6', maxScore: '10', sequence: 1 },
            { code: 'B', name: 'B', description: 'b', weight: '0.4', maxScore: '10', sequence: 2 },
          ],
        },
      },
    });

    await db.rubricVersion.update({ where: { id: draft.id }, data: { status: 'PUBLISHED' } });

    const config = await db.aiConfiguration.create({ data: { providerName: 'ig', modelName: 'ig', parameters: {} } });
    const prompts: Record<string, string> = {};

    for (const purpose of ['INTERVIEW', 'HINT', 'EVALUATION']) {
      const template = await db.promptTemplate.create({ data: { code: `IG_${purpose}_${run}`, name: purpose, purpose } });
      const version = await db.promptVersion.create({
        data: { promptTemplateId: template.id, versionNumber: 1, aiConfigurationId: config.id, content: 'x', adminId: admin.id },
      });

      prompts[purpose] = version.id;
    }

    Object.assign(ids, {
      admin: admin.id,
      user: user.id,
      topic: topic.id,
      position: position.id,
      problem: problem.id,
      sampleTest: problem.testCases.find((test) => test.visibility === 'SAMPLE')!.id,
      hiddenTest: problem.testCases.find((test) => test.visibility === 'HIDDEN')!.id,
      plan: plan.id,
      entitlement: entitlement.id,
      rubric: rubric.id,
      rubricVersion: draft.id,
      config: config.id,
      interviewPrompt: prompts['INTERVIEW']!,
      hintPrompt: prompts['HINT']!,
      evaluationPrompt: prompts['EVALUATION']!,
    });
  }, 60_000);

  afterAll(async () => {
    if (!db) return;

    const entries = (await db.conversationEntry.findMany({ where: { sessionId: { in: sessions } }, select: { id: true } })).map((row) => row.id);

    await db.codeExecutionTestResult.deleteMany({ where: { executionRun: { questionId: { in: entries } } } });
    await db.codeExecutionRun.deleteMany({ where: { questionId: { in: entries } } });
    await db.criterionScore.deleteMany({ where: { report: { sessionId: { in: sessions } } } });
    await db.evaluationReport.deleteMany({ where: { sessionId: { in: sessions } } });
    await db.interviewHint.deleteMany({ where: { id: { in: entries } } });
    await db.interviewFeedback.deleteMany({ where: { id: { in: entries } } });
    await db.interviewAnswer.deleteMany({ where: { id: { in: entries } } });
    await db.interviewQuestion.deleteMany({ where: { id: { in: entries } } });
    await db.conversationEntry.deleteMany({ where: { id: { in: entries } } });
    await db.interviewUsage.deleteMany({ where: { sessionId: { in: sessions } } });
    await db.interviewSession.deleteMany({ where: { id: { in: sessions } } });
    await db.userEntitlement.deleteMany({ where: { id: ids['entitlement'] } });
    await db.servicePlan.deleteMany({ where: { id: ids['plan'] } });
    await db.codingProblem.updateMany({ where: { id: ids['problem'] }, data: { status: 'DRAFT' } });
    await db.testCase.deleteMany({ where: { problemId: ids['problem'] } });
    await db.codingProblem.deleteMany({ where: { id: ids['problem'] } });
    await db.topic.deleteMany({ where: { id: ids['topic'] } });
    await db.jobPosition.deleteMany({ where: { id: ids['position'] } });
    await db.rubricCriterion.deleteMany({ where: { rubricVersion: { rubricId: ids['rubric'] } } });
    await db.rubricVersion.deleteMany({ where: { rubricId: ids['rubric'] } });
    await db.rubric.deleteMany({ where: { id: ids['rubric'] } });
    await db.promptVersion.deleteMany({ where: { aiConfigurationId: ids['config'] } });
    await db.promptTemplate.deleteMany({ where: { code: { endsWith: `_${run}` } } });
    await db.aiConfiguration.deleteMany({ where: { id: ids['config'] } });
    await db.userProfile.deleteMany({ where: { id: ids['user'] } });
    await db.adminProfile.deleteMany({ where: { id: ids['admin'] } });
    await db.account.deleteMany({ where: { id: { in: [ids['user']!, ids['admin']!] } } });
    await close();
  }, 60_000);

  it('keeps roles fixed and profiles on the matching role', async () => {
    await expect(db.account.update({ where: { id: ids['user']! }, data: { role: 'ADMIN' } })).rejects.toThrow(/Vai trò/);
    await expect(db.adminProfile.create({ data: { id: ids['user']!, fullName: 'x' } })).rejects.toThrow(/Hồ sơ/);
  });

  it('freezes prompt versions, AI model settings and granted entitlements', async () => {
    await expect(db.promptVersion.update({ where: { id: ids['interviewPrompt']! }, data: { content: 'changed' } })).rejects.toThrow(/bất biến/);
    await expect(db.aiConfiguration.update({ where: { id: ids['config']! }, data: { modelName: 'other' } })).rejects.toThrow(/bất biến/);
    await expect(db.userEntitlement.update({ where: { id: ids['entitlement']! }, data: { sessionLimit: 99 } })).rejects.toThrow(/bất biến/);
    // Only the active flag of an AI configuration may change.
    await db.aiConfiguration.update({ where: { id: ids['config']! }, data: { isActive: false } });
    await expect(
      db.promptVersion.create({ data: { promptTemplateId: (await db.promptTemplate.findFirstOrThrow({ where: { code: `IG_HINT_${run}` } })).id, versionNumber: 2, aiConfigurationId: ids['config']!, content: 'y', adminId: ids['admin']! } }),
    ).rejects.toThrow(/còn hiệu lực/);
    await db.aiConfiguration.update({ where: { id: ids['config']! }, data: { isActive: true } });
  });

  it('publishes a rubric only with weights summing to exactly 1, then freezes it', async () => {
    const draft = await db.rubricVersion.create({
      data: {
        rubricId: ids['rubric']!,
        versionNumber: 2,
        adminId: ids['admin']!,
        criteria: {
          create: [
            { code: 'A', name: 'A', description: 'a', weight: '0.6', maxScore: '10', sequence: 1 },
            { code: 'B', name: 'B', description: 'b', weight: '0.5', maxScore: '10', sequence: 2 },
          ],
        },
      },
    });

    await expect(db.rubricVersion.update({ where: { id: draft.id }, data: { status: 'PUBLISHED' } })).rejects.toThrow(/tổng trọng số/);

    const second = await db.rubricCriterion.findFirstOrThrow({ where: { rubricVersionId: draft.id, code: 'B' } });

    await db.rubricCriterion.update({ where: { id: second.id }, data: { weight: '0.4' } });
    await db.rubricVersion.update({ where: { id: draft.id }, data: { status: 'PUBLISHED' } });

    await expect(db.rubricCriterion.update({ where: { id: second.id }, data: { weight: '0.1' } })).rejects.toThrow(/nháp/);
    await expect(
      db.rubricCriterion.create({ data: { rubricVersionId: draft.id, code: 'C', name: 'C', description: 'c', weight: '0.1', maxScore: '10', sequence: 3 } }),
    ).rejects.toThrow(/nháp/);
    await expect(db.rubricVersion.update({ where: { id: draft.id }, data: { status: 'DRAFT' } })).rejects.toThrow(/bất biến/);
  });

  it('enforces the session lifecycle, server clocks and the single usage row', async () => {
    const sessionId = await newSession();

    await expect(db.interviewSession.update({ where: { id: sessionId }, data: COMPLETE })).rejects.toThrow(/READY -> ACTIVE -> COMPLETED/);
    await expect(db.interviewSession.update({ where: { id: sessionId }, data: { durationMinutes: 5 } })).rejects.toThrow(/bất biến/);
    // Starting without consuming a turn is refused when the transaction commits.
    await expect(db.interviewSession.update({ where: { id: sessionId }, data: { status: 'ACTIVE' } })).rejects.toThrow(/lượt phỏng vấn/);
    expect((await db.interviewSession.findUniqueOrThrow({ where: { id: sessionId } })).status).toBe('READY');

    // A client-supplied clock is replaced by the server's.
    await db.$transaction([
      db.interviewSession.update({ where: { id: sessionId }, data: { status: 'ACTIVE', startedAt: new Date('2001-01-01'), expiresAt: new Date('2001-01-02') } }),
      db.interviewUsage.create({ data: { sessionId, userEntitlementId: ids['entitlement']!, createdAt: new Date() } }),
    ]);

    const started = await db.interviewSession.findUniqueOrThrow({ where: { id: sessionId } });

    expect(started.startedAt!.getTime()).toBeGreaterThan(Date.now() - 60_000);
    expect(started.expiresAt!.getTime() - started.startedAt!.getTime()).toBe(30 * 60_000);

    // The plan allows one turn: a second session cannot be started.
    const second = await newSession();

    await expect(start(second)).rejects.toThrow(/hết lượt/);
    expect((await db.interviewSession.findUniqueOrThrow({ where: { id: second } })).status).toBe('READY');

    await db.interviewSession.update({ where: { id: sessionId }, data: COMPLETE });

    const done = await db.interviewSession.findUniqueOrThrow({ where: { id: sessionId } });

    expect(done.completedAt!.getTime()).toBeLessThanOrEqual(done.expiresAt!.getTime());
    await expect(db.interviewSession.update({ where: { id: sessionId }, data: { status: 'ACTIVE' } })).rejects.toThrow(/đã kết thúc/);
    ids['finished'] = sessionId;
  });

  it('keeps the transcript ordered, same-session, complete and within the hint limit', async () => {
    const readySession = await newSession();

    await expect(question(readySession, 1)).rejects.toThrow(/đang hoạt động/);

    // An ACTIVE session inserted directly (a session started earlier already used the plan's only turn).
    const active = { id: await activeSession() };

    await expect(question(active.id, 2)).rejects.toThrow(/nối tiếp/);

    const firstQuestion = await question(active.id, 1);

    // A row without its detail row is refused at commit.
    await expect(db.conversationEntry.create({ data: { sessionId: active.id, sequence: 2, type: 'ANSWER', requestKey: randomUUID() } })).rejects.toThrow(/phân kiểu/);

    // An answer must point at a question of the same session.
    const foreignQuestion = await question(await activeSession(), 1);

    await expect(
      addEntry(active.id, 2, 'ANSWER', (id, tx) => tx.interviewAnswer.create({ data: { id, questionId: foreignQuestion, content: 'sai phiên' } })),
    ).rejects.toThrow(/cùng phiên/);

    const answer = await addEntry(active.id, 2, 'ANSWER', (id, tx) =>
      tx.interviewAnswer.create({ data: { id, questionId: firstQuestion, content: 'Trả lời' } }),
    );

    expect(answer).toBeTruthy();

    // A hint written with the interview prompt is refused: the prompt purpose must match.
    await expect(
      addEntry(active.id, 3, 'HINT', (id, tx) => tx.interviewHint.create({ data: { id, questionId: firstQuestion, content: 'x', promptVersionId: ids['interviewPrompt']! } })),
    ).rejects.toThrow(/mục đích/);
    await addEntry(active.id, 3, 'HINT', (id, tx) => tx.interviewHint.create({ data: { id, questionId: firstQuestion, content: 'Gợi ý', promptVersionId: ids['hintPrompt']! } }));
    // The session froze a limit of one hint.
    await expect(
      addEntry(active.id, 4, 'HINT', (id, tx) => tx.interviewHint.create({ data: { id, questionId: firstQuestion, content: 'Gợi ý 2', promptVersionId: ids['hintPrompt']! } })),
    ).rejects.toThrow(/gợi ý/);
    await expect(db.interviewQuestion.update({ where: { id: firstQuestion }, data: { content: 'sửa' } })).rejects.toThrow(/bất biến/);
    ids['activeSession'] = active.id;
    ids['firstQuestion'] = firstQuestion;
  });

  it('sandbox runs: samples only while active, finals only after completion, no queued tests when READY', async () => {
    // Re-use the active session from the previous test via a code question on the published problem.
    const sessionId = ids['activeSession']!;
    const codeQuestion = await addEntry(sessionId, 4, 'QUESTION', (id, tx) =>
      tx.interviewQuestion.create({
        data: { id, problemId: ids['problem']!, questionType: 'CODE', content: 'Bài', promptVersionId: ids['interviewPrompt']! },
      }),
    );
    const newRun = (purpose: 'SAMPLE' | 'FINAL', testId: string, extra: { answerId?: string } = {}) =>
      db.codeExecutionRun.create({
        data: {
          questionId: codeQuestion,
          requestKey: randomUUID(),
          purpose,
          sourceCodeSnapshot: 'x',
          language: 'javascript',
          runtimeVersion: 'Node.js 24',
          status: 'RUNNING',
          testResults: {
            create: [{ testCaseId: testId, sequence: 1, typeSnapshot: testId === ids['hiddenTest'] ? 'HIDDEN' : 'SAMPLE', inputSnapshot: 'i', expectedOutputSnapshot: 'o', timeLimitMsSnapshot: 1000, memoryLimitKbSnapshot: 65536 }],
          },
          ...extra,
        },
      });

    await expect(newRun('SAMPLE', ids['hiddenTest']!)).rejects.toThrow(/Test Case ẩn/);
    await expect(newRun('FINAL', ids['sampleTest']!, { answerId: ids['firstQuestion']! })).rejects.toThrow(/sau khi phiên kết thúc/);

    const run = await newRun('SAMPLE', ids['sampleTest']!);
    // READY while a test is still QUEUED is refused when the transaction commits.
    await expect(db.codeExecutionRun.update({ where: { id: run.id }, data: { status: 'READY', completedAt: new Date(Date.now() + 5000) } })).rejects.toThrow(/test/);

    const result = await db.codeExecutionTestResult.findFirstOrThrow({ where: { executionRunId: run.id } });

    await db.$transaction([
      db.codeExecutionTestResult.update({ where: { id: result.id }, data: { status: 'PASS', actualOutput: 'o' } }),
      db.codeExecutionRun.update({ where: { id: run.id }, data: { status: 'READY', completedAt: new Date(Date.now() + 5000) } }),
    ]);

    await expect(db.codeExecutionTestResult.update({ where: { id: result.id }, data: { status: 'FAIL' } })).rejects.toThrow(/đã kết thúc/);
    await expect(db.codeExecutionRun.update({ where: { id: run.id }, data: { sourceCodeSnapshot: 'y' } })).rejects.toThrow(/đã kết thúc/);
  });

  it('reports follow the state machine and READY requires every criterion with a matching total', async () => {
    await expect(db.evaluationReport.create({ data: { sessionId: ids['activeSession']!, promptVersionId: ids['evaluationPrompt']! } })).rejects.toThrow(/sau khi phiên kết thúc/);
    await expect(
      db.evaluationReport.create({ data: { sessionId: ids['finished']!, promptVersionId: ids['interviewPrompt']! } }),
    ).rejects.toThrow(/EVALUATION/);

    const report = await db.evaluationReport.create({ data: { sessionId: ids['finished']!, promptVersionId: ids['evaluationPrompt']! } });
    const readyData = {
      status: 'READY',
      totalScore: new Prisma.Decimal('80'),
      summaryComment: 'a',
      strengths: 'b',
      improvementAreas: 'c',
      improvementRecommendations: 'd',
      completedAt: new Date(Date.now() + 5000),
    } as const;

    await expect(db.evaluationReport.update({ where: { id: report.id }, data: readyData })).rejects.toThrow(/không hợp lệ/);
    await db.evaluationReport.update({ where: { id: report.id }, data: { status: 'PROCESSING' } });

    const criteria = await db.rubricCriterion.findMany({ where: { rubricVersionId: ids['rubricVersion']! }, orderBy: { sequence: 'asc' } });

    // Only one of two criteria scored: refused at commit.
    await expect(
      db.$transaction([
        db.criterionScore.create({ data: { reportId: report.id, rubricCriterionId: criteria[0]!.id, score: '8', comment: 'x' } }),
        db.evaluationReport.update({ where: { id: report.id }, data: readyData }),
      ]),
    ).rejects.toThrow(/đủ điểm/);
    // Scores above the criterion maximum are refused immediately.
    await expect(db.criterionScore.create({ data: { reportId: report.id, rubricCriterionId: criteria[0]!.id, score: '11', comment: 'x' } })).rejects.toThrow(/khoảng/);

    // 8/10*0.6 + 5/10*0.4 = 0.68 -> 68, so a stored total of 80 is wrong and 68 is right.
    const scores = [
      db.criterionScore.create({ data: { reportId: report.id, rubricCriterionId: criteria[0]!.id, score: '8', comment: 'x' } }),
      db.criterionScore.create({ data: { reportId: report.id, rubricCriterionId: criteria[1]!.id, score: '5', comment: 'x' } }),
    ];

    await expect(db.$transaction([...scores, db.evaluationReport.update({ where: { id: report.id }, data: readyData })])).rejects.toThrow(/tổng/);
    await db.$transaction([
      db.criterionScore.create({ data: { reportId: report.id, rubricCriterionId: criteria[0]!.id, score: '8', comment: 'x' } }),
      db.criterionScore.create({ data: { reportId: report.id, rubricCriterionId: criteria[1]!.id, score: '5', comment: 'x' } }),
      db.evaluationReport.update({ where: { id: report.id }, data: { ...readyData, totalScore: new Prisma.Decimal('68') } }),
    ]);

    await expect(db.evaluationReport.update({ where: { id: report.id }, data: { summaryComment: 'sửa' } })).rejects.toThrow(/bất biến/);
  });

  it('exposes SAMPLE test data only through the sample views', async () => {
    const rows = await db.$queryRaw<{ id: string }[]>`SELECT id FROM "v_test_case_mau" WHERE bai_toan_id = ${ids['problem']!}::uuid`;

    expect(rows.map((row) => row.id)).toEqual([ids['sampleTest']]);

    const results = await db.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM "v_ket_qua_test_case_mau" WHERE test_case_id = ${ids['hiddenTest']!}::uuid`;

    expect(Number(results[0]!.n)).toBe(0);
  });
});
