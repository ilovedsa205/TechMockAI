import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);
const password = 'Knowledge-Passw0rd';

const QUESTIONS = [0, 1, 2].map((index) => ({
  question: `KB ${runId} câu ${index}: nêu đặc điểm của stack và queue?`,
  keyPoints: ['Stack là LIFO', 'Queue là FIFO'],
  keyPointTerms: [['lifo', 'vào sau ra trước'], ['fifo', 'vào trước ra trước']],
  referenceAnswer: 'Stack vào sau ra trước, queue vào trước ra trước.',
}));

// The AI is down for the whole file: what is asked and graded from the knowledge bank must not depend on it.
describe('Interview questions and feedback come from the knowledge bank', () => {
  let app: INestApplication;
  let db: PrismaService;
  let ai: Server;
  let userToken = '';
  let sessionId = '';
  const ids: Record<string, string> = {};

  const http = () => request(app.getHttpServer());
  const as = () => ({ Authorization: `Bearer ${userToken}` });
  const state = async () => (await http().get(`/interview/sessions/${sessionId}`).set(as()).expect(200)).body;

  beforeAll(async () => {
    const { promise, resolve } = Promise.withResolvers<string>();

    ai = createServer((_req, res) => res.writeHead(500).end('{}'));
    ai.listen(0, '127.0.0.1', () => {
      const address = ai.address();

      resolve(`http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`);
    });
    process.env['AI_BASE_URL'] = await promise;
    delete process.env['AI_FEEDBACK_COMMENT'];

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);

    const passwordHash = await hashPassword(password);
    const admin = await db.account.create({
      data: { email: `kb-admin-${runId}@example.com`, passwordHash, role: 'ADMIN', adminProfile: { create: { fullName: 'KB admin' } } },
    });
    const user = await db.account.create({
      data: { email: `kb-user-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'KB user' } } },
    });
    const topic = await db.topic.create({ data: { name: `KB topic ${runId}`, description: 'x' } });
    const position = await db.jobPosition.create({ data: { name: `KB position ${runId}` } });
    const problem = await db.codingProblem.create({
      data: {
        topicId: topic.id,
        jobPositionId: position.id,
        title: `KB two sum ${runId}`,
        description: 'Tìm hai chỉ số có tổng bằng target.',
        difficulty: 'EASY',
        status: 'PUBLISHED',
        lastEditorId: admin.id,
        testCases: { create: [{ sequence: 1, visibility: 'SAMPLE', inputData: '2\n1 2\n3', expectedOutput: '0 1', timeLimitMs: 2000, memoryLimitKb: 262144 }] },
      },
    });
    const plan = await db.servicePlan.create({
      data: { code: `KB_${runId}`, name: 'KB plan', publishedPrice: 0, currencyCode: 'VND', benefits: 'x', adminId: admin.id },
    });

    await db.userEntitlement.create({ data: { userProfileId: user.id, servicePlanId: plan.id, startsAt: new Date(Date.now() - 1000), sessionLimit: 1, hintLimit: 1 } });

    for (const item of QUESTIONS) {
      await db.knowledgeQuestion.create({ data: { topicId: topic.id, difficulty: 'EASY', ...item } });
    }

    Object.assign(ids, { admin: admin.id, user: user.id, topic: topic.id, position: position.id, problem: problem.id, plan: plan.id });

    const login = await http().post('/auth/login').send({ email: user.email, password }).expect(200);

    userToken = login.body.accessToken as string;
  }, 60_000);

  afterAll(async () => {
    const accounts = [ids['admin'], ids['user']].filter(Boolean) as string[];
    const sessions = await db.interviewSession.findMany({ where: { userProfileId: { in: accounts } }, select: { id: true } });
    const sessionIds = sessions.map((row) => row.id);
    const entries = await db.conversationEntry.findMany({ where: { sessionId: { in: sessionIds } }, select: { id: true } });
    const entryIds = entries.map((row) => row.id);

    await db.interviewFeedback.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewHint.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewAnswer.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewQuestion.deleteMany({ where: { id: { in: entryIds } } });
    await db.conversationEntry.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewUsage.deleteMany({ where: { sessionId: { in: sessionIds } } });
    await db.interviewSession.deleteMany({ where: { id: { in: sessionIds } } });
    await db.knowledgeQuestion.deleteMany({ where: { topicId: ids['topic'] } });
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
    await app.close();
    const closed = Promise.withResolvers<void>();

    ai.close(() => closed.resolve());
    await closed.promise;
  }, 60_000);

  it('asks a curated question as written and freezes its reference on the question', async () => {
    const created = await http()
      .post('/interview/sessions')
      .set(as())
      .send({ topicId: ids['topic'], positionId: ids['position'], difficulty: 'EASY', durationMinutes: 30 })
      .expect(201);

    sessionId = created.body.id;

    const started = await http().post(`/interview/sessions/${sessionId}/start`).set(as()).expect(200);

    expect(started.body.aiError).toBeNull();
    expect(QUESTIONS.map((item) => item.question)).toContain(started.body.entries[0].question.content);

    const row = await db.interviewQuestion.findUniqueOrThrow({ where: { id: started.body.entries[0].id } });

    expect(row.knowledgeQuestionId).not.toBeNull();
    expect(row.referenceSnapshot).toMatchObject({ points: [{ text: 'Stack là LIFO' }, { text: 'Queue là FIFO' }], answer: QUESTIONS[0]!.referenceAnswer });
  });

  it('grades the answer against the key points without calling the AI', async () => {
    const questionId = (await state()).pendingQuestionId as string;

    await http()
      .post(`/interview/sessions/${sessionId}/answers`)
      .set(as())
      .send({ questionId, requestKey: randomUUID(), content: 'Stack hoạt động kiểu LIFO.' })
      .expect(200);

    const advanced = await http().post(`/interview/sessions/${sessionId}/advance`).set(as()).expect(200);
    const feedback = advanced.body.entries.find((entry: { type: string }) => entry.type === 'FEEDBACK');

    expect(feedback.feedback.content).toContain('Ý chính đã nêu (1/2)');
    expect(feedback.feedback.content).toContain('- Stack là LIFO');
    expect(feedback.feedback.content).toContain('Ý chính còn thiếu:\n- Queue là FIFO');
    expect(feedback.feedback.content).not.toContain('Nhận xét:');
  });

  it('does not repeat a curated question within a session', async () => {
    const before = await state();
    const codeQuestion = before.entries.findLast((entry: { type: string }) => entry.type === 'QUESTION');

    expect(codeQuestion.question.type).toBe('CODE');

    await http()
      .post(`/interview/sessions/${sessionId}/answers`)
      .set(as())
      .send({ questionId: codeQuestion.id, requestKey: randomUUID(), content: 'Dùng bảng băm.', sourceCode: 'console.log("0 1");', language: 'javascript' })
      .expect(200);

    const advanced = await http().post(`/interview/sessions/${sessionId}/advance`).set(as()).expect(200);
    const texts = advanced.body.entries.filter((entry: { type: string; question?: { type: string } }) => entry.type === 'QUESTION' && entry.question?.type === 'TEXT');

    expect(texts).toHaveLength(2);
    expect(texts[0].question.content).not.toBe(texts[1].question.content);
  });
});
