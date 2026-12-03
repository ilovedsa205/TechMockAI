import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { useAiProvider } from './ai-fixtures.js';

const runId = randomUUID().slice(0, 8);
const password = 'Interview-Passw0rd';

const TWO_SUM_JS = `
const lines = require('fs').readFileSync(0, 'utf8').trim().split('\\n');
const nums = lines[1].split(' ').map(Number);
const target = Number(lines[2]);
for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) if (nums[i] + nums[j] === target) { console.log(i + ' ' + j); process.exit(0); }
`;

describe('Interview flow: configure, converse, run code, submit, evaluate', () => {
  let app: INestApplication;
  let db: PrismaService;
  let restoreAi: () => Promise<void>;
  let ai: Server;
  const ids: Record<string, string> = {};
  let failAi = false;
  let userToken = '';
  let otherToken = '';
  let sessionId = '';

  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  // Fake OpenAI-compatible endpoint: answers by recognising which default prompt it was given.
  function startFakeAi(): Promise<string> {
    ai = createServer((req, res) => {
      let body = '';
      req.on('data', (chunk: Buffer) => (body += chunk.toString()));
      req.on('end', () => {
        if (failAi) {
          res.writeHead(500).end('{}');

          return;
        }

        const request: { messages: { content: string }[] } = JSON.parse(body);
        const system = request.messages[0]!.content;
        let content: string;

        if (system.includes('Phải có đủ mọi mã tiêu chí')) {
          const codes = [...system.matchAll(/^- ([A-Z_]+) \|/gm)].map((match) => match[1]);

          content = JSON.stringify({
            criteria: codes.map((code) => ({ code, score: 10, comment: `Tốt: ${code}` })),
            summary: 'Tổng quan tốt.',
            strengths: 'Giải đúng.',
            improvements: 'Thêm kiểm thử.',
            recommendations: 'Luyện thêm đồ thị.',
          });
        } else if (system.includes('"suggestedSourceCode"')) {
          content = JSON.stringify({ explanation: 'Dùng bảng băm để O(n).', suggestedSourceCode: 'console.log("0 1");' });
        } else if (system.includes('Đưa ra MỘT gợi ý')) {
          content = 'Gợi ý số 1: Hãy nghĩ tới bảng băm. Gợi ý số 2: Dùng Map để tra cứu theo khóa trong O(1).';
        } else if (system.includes('Viết MỘT đến HAI câu nhận xét')) {
          content = 'Câu trả lời ổn, cần nêu thêm độ phức tạp.';
        } else {
          content = 'Hãy giải thích sự khác nhau giữa mảng và danh sách liên kết?';
        }

        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content } }] }));
      });
    });

    const { promise, resolve } = Promise.withResolvers<string>();

    ai.listen(0, '127.0.0.1', () => {
      const address = ai.address();

      resolve(`http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`);
    });

    return promise;
  }

  async function login(email: string): Promise<string> {
    const res = await http().post('/auth/login').send({ email, password }).expect(200);

    return res.body.accessToken as string;
  }

  function answerText(content: string, questionId: string) {
    return http().post(`/interview/sessions/${sessionId}/answers`).set(as(userToken)).send({ questionId, requestKey: randomUUID(), content });
  }

  beforeAll(async () => {
    process.env['AI_BASE_URL'] = await startFakeAi();

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);
    restoreAi = await useAiProvider(db, 'openai-compatible');

    const passwordHash = await hashPassword(password);
    const admin = await db.account.create({
      data: { email: `iv-admin-${runId}@example.com`, passwordHash, role: 'ADMIN', adminProfile: { create: { fullName: 'IV admin' } } },
    });
    const user = await db.account.create({
      data: { email: `iv-user-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'IV user' } } },
    });
    const other = await db.account.create({
      data: { email: `iv-other-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'IV other' } } },
    });

    Object.assign(ids, { admin: admin.id, user: user.id, other: other.id, adminEmail: admin.email, userEmail: user.email, otherEmail: other.email });

    const topic = await db.topic.create({ data: { name: `IV topic ${runId}`, description: 'x' } });
    const position = await db.jobPosition.create({ data: { name: `IV position ${runId}` } });
    const problem = await db.codingProblem.create({
      data: {
        topicId: topic.id,
        jobPositionId: position.id,
        title: `IV two sum ${runId}`,
        description: 'Tìm hai chỉ số có tổng bằng target.',
        difficulty: 'EASY',
        status: 'PUBLISHED',
        lastEditorId: admin.id,
        testCases: {
          create: [
            { sequence: 1, visibility: 'SAMPLE', inputData: '4\n2 7 11 15\n9', expectedOutput: '0 1', timeLimitMs: 2000, memoryLimitKb: 262144 },
            { sequence: 2, visibility: 'HIDDEN', inputData: '3\n3 2 4\n6', expectedOutput: '1 2', timeLimitMs: 2000, memoryLimitKb: 262144 },
            { sequence: 3, visibility: 'HIDDEN', inputData: '2\n3 3\n6', expectedOutput: '0 1', timeLimitMs: 2000, memoryLimitKb: 262144 },
          ],
        },
      },
    });
    const plan = await db.servicePlan.create({
      data: { code: `IV_${runId}`, name: 'IV plan', publishedPrice: 0, currencyCode: 'VND', benefits: 'x', adminId: admin.id },
    });

    Object.assign(ids, { topic: topic.id, position: position.id, problem: problem.id, plan: plan.id });

    // One interview turn and one hint per session for the main user; the other user has no plan at all.
    await db.userEntitlement.create({ data: { userProfileId: user.id, servicePlanId: plan.id, startsAt: new Date(Date.now() - 1000), sessionLimit: 1, hintLimit: 1 } });

    userToken = await login(user.email);
    otherToken = await login(other.email);
  }, 60_000);

  afterAll(async () => {
    const accounts = [ids['admin'], ids['user'], ids['other']].filter(Boolean) as string[];
    const sessions = await db.interviewSession.findMany({ where: { userProfileId: { in: accounts } }, select: { id: true } });
    const sessionIds = sessions.map((row) => row.id);
    const entries = await db.conversationEntry.findMany({ where: { sessionId: { in: sessionIds } }, select: { id: true } });
    const entryIds = entries.map((row) => row.id);

    // Children first: every foreign key is RESTRICT.
    await db.codeExecutionTestResult.deleteMany({ where: { executionRun: { questionId: { in: entryIds } } } });
    await db.codeExecutionRun.deleteMany({ where: { questionId: { in: entryIds } } });
    await db.optimizationSuggestion.deleteMany({ where: { answerId: { in: entryIds } } });
    await db.criterionScore.deleteMany({ where: { report: { sessionId: { in: sessionIds } } } });
    await db.evaluationReport.deleteMany({ where: { sessionId: { in: sessionIds } } });
    await db.interviewFeedback.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewHint.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewAnswer.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewQuestion.deleteMany({ where: { id: { in: entryIds } } });
    await db.conversationEntry.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewUsage.deleteMany({ where: { sessionId: { in: sessionIds } } });
    await db.interviewSession.deleteMany({ where: { id: { in: sessionIds } } });
    await db.userEntitlement.deleteMany({ where: { userProfileId: { in: accounts } } });
    await db.codingProblem.updateMany({ where: { id: ids['problem'] }, data: { status: 'DRAFT' } });
    await db.testCase.deleteMany({ where: { problemId: ids['problem'] } });
    await db.codingProblem.deleteMany({ where: { id: ids['problem'] } });
    await db.servicePlan.deleteMany({ where: { id: ids['plan'] } });
    await db.topic.deleteMany({ where: { id: ids['topic'] } });
    await db.jobPosition.deleteMany({ where: { id: ids['position'] } });
    await db.authSession.deleteMany({ where: { accountId: { in: accounts } } });
    await db.userProfile.deleteMany({ where: { id: { in: accounts } } });
    await db.adminProfile.deleteMany({ where: { id: { in: accounts } } });
    await db.account.deleteMany({ where: { id: { in: accounts } } });
    await restoreAi();
    await app.close();
    await new Promise((resolve) => ai.close(resolve));
  }, 60_000);

  it('rejects configuration with no matching content and users without a plan', async () => {
    await http()
      .post('/interview/sessions')
      .set(as(userToken))
      .send({ topicId: ids['topic'], positionId: ids['position'], difficulty: 'HARD', durationMinutes: 30 })
      .expect(422);
    await http()
      .post('/interview/sessions')
      .set(as(otherToken))
      .send({ topicId: ids['topic'], positionId: ids['position'], difficulty: 'EASY', durationMinutes: 30 })
      .expect(403);
    await http()
      .post('/interview/sessions')
      .set(as(userToken))
      .send({ topicId: ids['topic'], positionId: ids['position'], difficulty: 'EASY', durationMinutes: 5 })
      .expect(400);
  });

  it('creates a READY session without consuming a turn or starting the clock', async () => {
    const created = await http()
      .post('/interview/sessions')
      .set(as(userToken))
      .send({ topicId: ids['topic'], positionId: ids['position'], difficulty: 'EASY', durationMinutes: 30 })
      .expect(201);

    sessionId = created.body.id;

    const state = await http().get(`/interview/sessions/${sessionId}`).set(as(userToken)).expect(200);

    expect(state.body.session).toMatchObject({ status: 'READY', startedAt: null, expiresAt: null });
    expect(state.body.entries).toHaveLength(0);
    expect(await db.interviewUsage.count({ where: { sessionId } })).toBe(0);
    await http().get(`/interview/sessions/${sessionId}`).set(as(otherToken)).expect(404);
  });

  it('start survives an AI failure and the question can be retried without a second turn', async () => {
    failAi = true;

    const started = await http().post(`/interview/sessions/${sessionId}/start`).set(as(userToken)).expect(200);

    expect(started.body.session.status).toBe('ACTIVE');
    expect(started.body.aiError).toBeTruthy();
    expect(started.body.entries).toHaveLength(0);
    expect(await db.interviewUsage.count({ where: { sessionId } })).toBe(1);

    await http().post(`/interview/sessions/${sessionId}/start`).set(as(userToken)).expect(409);
    await http().post(`/interview/sessions/${sessionId}/advance`).set(as(userToken)).expect(503);
    expect(await db.conversationEntry.count({ where: { sessionId } })).toBe(0);

    failAi = false;

    const retried = await http().post(`/interview/sessions/${sessionId}/advance`).set(as(userToken)).expect(200);
    const again = await http().post(`/interview/sessions/${sessionId}/advance`).set(as(userToken)).expect(200);

    expect(retried.body.entries).toHaveLength(1);
    expect(again.body.entries).toHaveLength(1);
    expect(retried.body.entries[0].question.type).toBe('TEXT');
    expect(await db.interviewUsage.count({ where: { sessionId } })).toBe(1);
  });

  it('is limited by the plan: the single turn is used up', async () => {
    await http()
      .post('/interview/sessions')
      .set(as(userToken))
      .send({ topicId: ids['topic'], positionId: ids['position'], difficulty: 'EASY', durationMinutes: 30 })
      .expect(403);
  });

  it('stores answers once, adds AI feedback, then serves the coding question with sample tests only', async () => {
    const state = await http().get(`/interview/sessions/${sessionId}`).set(as(userToken)).expect(200);
    const questionId = state.body.pendingQuestionId as string;
    const key = randomUUID();
    const payload = { questionId, requestKey: key, content: 'Mảng liên tục, danh sách liên kết thì không.' };

    await http().post(`/interview/sessions/${sessionId}/answers`).set(as(userToken)).send({ questionId, requestKey: randomUUID(), content: '' }).expect(400);
    await http().post(`/interview/sessions/${sessionId}/answers`).set(as(userToken)).send(payload).expect(200);
    await http().post(`/interview/sessions/${sessionId}/answers`).set(as(userToken)).send(payload).expect(200);
    await http().post(`/interview/sessions/${sessionId}/answers`).set(as(userToken)).send({ ...payload, requestKey: randomUUID() }).expect(409);

    expect(await db.interviewAnswer.count({ where: { questionId } })).toBe(1);

    const advanced = await http().post(`/interview/sessions/${sessionId}/advance`).set(as(userToken)).expect(200);
    const types = advanced.body.entries.map((entry: { type: string }) => entry.type);

    expect(types).toEqual(['QUESTION', 'ANSWER', 'FEEDBACK', 'QUESTION']);
    expect(advanced.body.entries[3].question).toMatchObject({ type: 'CODE', problem: { id: ids['problem'] } });
    expect(advanced.body.sampleTests).toHaveLength(1);
    expect(JSON.stringify(advanced.body)).not.toContain('3 2 4');
  });

  it('limits hints, and does not count a failed AI call as a used hint', async () => {
    const state = await http().get(`/interview/sessions/${sessionId}`).set(as(userToken)).expect(200);
    const questionId = state.body.pendingQuestionId as string;

    failAi = true;
    await http().post(`/interview/sessions/${sessionId}/hints`).set(as(userToken)).send({ questionId, requestKey: randomUUID() }).expect(503);
    failAi = false;
    expect(await db.conversationEntry.count({ where: { sessionId, type: 'HINT' } })).toBe(0);

    const key = randomUUID();

    await http().post(`/interview/sessions/${sessionId}/hints`).set(as(userToken)).send({ questionId, requestKey: key }).expect(200);
    // The model wrote levels 1 and 2 in one reply: only the first level (the one asked for) is stored and shown.
    const stored = await db.interviewHint.findFirstOrThrow({ where: { question: { entry: { sessionId } } } });

    expect(stored.content).toBe('Hãy nghĩ tới bảng băm.');
    await http().post(`/interview/sessions/${sessionId}/hints`).set(as(userToken)).send({ questionId, requestKey: key }).expect(200);
    await http().post(`/interview/sessions/${sessionId}/hints`).set(as(userToken)).send({ questionId, requestKey: randomUUID() }).expect(403);
    expect(await db.conversationEntry.count({ where: { sessionId, type: 'HINT' } })).toBe(1);
  });

  it('runs code in the sandbox against SAMPLE tests only', async () => {
    const state = await http().get(`/interview/sessions/${sessionId}`).set(as(userToken)).expect(200);
    const questionId = state.body.pendingQuestionId as string;
    const run = (sourceCode: string, requestKey = randomUUID()) =>
      http().post(`/interview/sessions/${sessionId}/runs`).set(as(userToken)).send({ questionId, requestKey, language: 'javascript', sourceCode });

    const good = await run(TWO_SUM_JS).expect(200);

    expect(good.body.status).toBe('READY');
    expect(good.body.results).toHaveLength(1);
    expect(good.body.results[0]).toMatchObject({ status: 'PASS', actualOutput: expect.stringContaining('0 1') });

    const bad = await run('console.log("wrong")').expect(200);

    expect(bad.body.results[0].status).toBe('FAIL');

    const loop = await run('while(true){}').expect(200);

    expect(loop.body.results[0].status).toBe('TIMEOUT');

    const key = randomUUID();
    const first = await run(TWO_SUM_JS, key).expect(200);
    const second = await run('console.log("ignored")', key).expect(200);

    expect(second.body.id).toBe(first.body.id);
  }, 120_000);

  it('accepts the code answer, finishes the plan, and ends the session on submit', async () => {
    const state = await http().get(`/interview/sessions/${sessionId}`).set(as(userToken)).expect(200);
    const codeQuestion = state.body.pendingQuestionId as string;

    await http()
      .post(`/interview/sessions/${sessionId}/answers`)
      .set(as(userToken))
      .send({ questionId: codeQuestion, requestKey: randomUUID(), language: 'javascript', sourceCode: TWO_SUM_JS })
      .expect(200);

    const advanced = await http().post(`/interview/sessions/${sessionId}/advance`).set(as(userToken)).expect(200);
    const followUp = advanced.body.pendingQuestionId as string;

    expect(advanced.body.session.questionCount).toBe(3);
    // Coding answers get no immediate AI feedback (they are judged at the end); only the first discussion answer was reviewed.
    expect((advanced.body.entries as { type: string }[]).filter((entry) => entry.type === 'FEEDBACK')).toHaveLength(1);

    await answerText('Có thể dùng bảng băm để giảm độ phức tạp.', followUp).expect(200);

    const last = await http().post(`/interview/sessions/${sessionId}/advance`).set(as(userToken)).expect(200);

    expect(last.body.needsAdvance).toBe(false);

    const submitted = await http().post(`/interview/sessions/${sessionId}/submit`).set(as(userToken)).expect(200);

    expect(submitted.body.session).toMatchObject({ status: 'COMPLETED', completionReason: 'SUBMIT' });

    await http().post(`/interview/sessions/${sessionId}/answers`).set(as(userToken)).send({ questionId: followUp, requestKey: randomUUID(), content: 'muộn' }).expect(409);
    await http().post(`/interview/sessions/${sessionId}/submit`).set(as(userToken)).expect(200);
  }, 120_000);

  it('produces the evaluation report: weighted score, hidden tests as counts only, refactoring on request', async () => {
    let report: { body: { report: { status: string; totalScore: number } | null } } | undefined;

    for (let attempt = 0; attempt < 60; attempt += 1) {
      report = await http().get(`/interview/sessions/${sessionId}/report`).set(as(userToken)).expect(200);

      if (report.body.report && ['READY', 'FAILED'].includes(report.body.report.status)) break;

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    const body = report!.body as unknown as {
      report: { status: string; totalScore: number };
      criteria: { score: number; maxScore: number }[];
      codeResults: { answerId: string; counts: { passed: number; total: number; hiddenPassed: number; hiddenTotal: number } }[];
    };

    expect(body.report.status).toBe('READY');
    // Every criterion scored its maximum, so the weighted total is exactly 100.
    expect(body.report.totalScore).toBe(100);
    expect(body.criteria.every((criterion) => criterion.score === criterion.maxScore)).toBe(true);
    expect(body.codeResults[0]?.counts).toMatchObject({ passed: 3, total: 3, hiddenPassed: 2, hiddenTotal: 2 });
    expect(JSON.stringify(body)).not.toContain('3 2 4');

    await http().get(`/interview/sessions/${sessionId}/report`).set(as(otherToken)).expect(404);

    const optimization = await http()
      .post(`/interview/sessions/${sessionId}/optimizations`)
      .set(as(userToken))
      .send({ answerId: body.codeResults[0]!.answerId, requestKey: randomUUID() })
      .expect(200);

    expect(optimization.body).toMatchObject({ status: 'READY', explanation: expect.any(String) });

    const stats = await http().get('/interview/stats').set(as(userToken)).expect(200);

    expect(stats.body.count).toBe(1);
    expect(stats.body.averageScore).toBe(100);
  }, 120_000);

  it('closes an expired session as TIMEOUT with completedAt inside the deadline', async () => {
    const session = await db.interviewSession.findUniqueOrThrow({ where: { id: sessionId } });
    const created = await db.interviewSession.create({
      data: {
        userProfileId: ids['user']!,
        topicId: ids['topic']!,
        jobPositionId: ids['position']!,
        topicNameSnapshot: 't',
        jobPositionNameSnapshot: 'p',
        difficulty: 'EASY',
        durationMinutes: 10,
        userEntitlementId: session.userEntitlementId,
        rubricVersionId: session.rubricVersionId,
        status: 'ACTIVE',
        startedAt: new Date(Date.now() - 20 * 60_000),
        expiresAt: new Date(Date.now() - 10 * 60_000),
      },
    });

    const state = await http().get(`/interview/sessions/${created.id}`).set(as(userToken)).expect(200);

    expect(state.body.session).toMatchObject({ status: 'COMPLETED', completionReason: 'TIMEOUT' });

    const closed = await db.interviewSession.findUniqueOrThrow({ where: { id: created.id } });

    expect(closed.completedAt!.getTime()).toBeLessThanOrEqual(closed.expiresAt!.getTime());

    // The timeout also queues an evaluation in the background; let it settle before cleanup removes its rows.
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const report = await db.evaluationReport.findUnique({ where: { sessionId: created.id } });

      if (report && ['READY', 'FAILED'].includes(report.status)) break;

      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  });
});
