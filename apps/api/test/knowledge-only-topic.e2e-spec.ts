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

const QUESTIONS = [0, 1, 2, 3].map((index) => ({
  question: `KO ${runId} câu ${index}: chỉ mục trong cơ sở dữ liệu dùng để làm gì?`,
  keyPoints: ['Tìm nhanh hơn quét toàn bảng'],
  keyPointTerms: [['quét toàn bảng', 'b-tree']],
  referenceAnswer: 'Chỉ mục giúp tìm nhanh, không phải quét toàn bảng.',
}));

// A discussion-only topic (no coding problem at all) must still make a complete session.
describe('A topic with curated questions and no coding problem', () => {
  let app: INestApplication;
  let db: PrismaService;
  let ai: Server;
  let token = '';
  const ids: Record<string, string> = {};

  const http = () => request(app.getHttpServer());
  const as = () => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const { promise, resolve } = Promise.withResolvers<string>();

    ai = createServer((_req, res) => res.writeHead(500).end('{}'));
    ai.listen(0, '127.0.0.1', () => {
      const address = ai.address();

      resolve(`http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`);
    });
    process.env['AI_BASE_URL'] = await promise;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);

    const passwordHash = await hashPassword(password);
    const admin = await db.account.create({
      data: { email: `kb-admin-${runId}@example.com`, passwordHash, role: 'ADMIN', adminProfile: { create: { fullName: 'KO admin' } } },
    });
    const user = await db.account.create({
      data: { email: `kb-user-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'KO user' } } },
    });
    const topic = await db.topic.create({ data: { name: `KO topic ${runId}`, description: 'x' } });
    const empty = await db.topic.create({ data: { name: `KO empty ${runId}`, description: 'x' } });
    const position = await db.jobPosition.create({ data: { name: `KO position ${runId}` } });
    const plan = await db.servicePlan.create({
      data: { code: `KO_${runId}`, name: 'KO plan', publishedPrice: 0, currencyCode: 'VND', benefits: 'x', adminId: admin.id },
    });

    await db.userEntitlement.create({ data: { userProfileId: user.id, servicePlanId: plan.id, startsAt: new Date(Date.now() - 1000), sessionLimit: 1, hintLimit: 1 } });

    for (const item of QUESTIONS) {
      await db.knowledgeQuestion.create({ data: { topicId: topic.id, difficulty: 'EASY', ...item } });
    }

    Object.assign(ids, { admin: admin.id, user: user.id, topic: topic.id, empty: empty.id, position: position.id, plan: plan.id });
    token = (await http().post('/auth/login').send({ email: user.email, password }).expect(200)).body.accessToken as string;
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
    await db.servicePlan.deleteMany({ where: { id: ids['plan'] } });
    await db.topic.deleteMany({ where: { id: { in: [ids['topic'], ids['empty']].filter(Boolean) as string[] } } });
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

  it('refuses a topic that has neither coding problems nor curated questions', async () => {
    await http()
      .post('/interview/sessions')
      .set(as())
      .send({ topicId: ids['empty'], positionId: ids['position'], difficulty: 'EASY', durationMinutes: 30 })
      .expect(422);
  });

  it('runs every turn as a discussion question taken from the bank', async () => {
    const created = await http()
      .post('/interview/sessions')
      .set(as())
      .send({ topicId: ids['topic'], positionId: ids['position'], difficulty: 'EASY', durationMinutes: 30 })
      .expect(201);
    const sessionId = created.body.id as string;

    await http().post(`/interview/sessions/${sessionId}/start`).set(as()).expect(200);

    for (let turn = 0; turn < 3; turn += 1) {
      const current = (await http().get(`/interview/sessions/${sessionId}`).set(as()).expect(200)).body;

      expect(current.pendingQuestionId).toBeTruthy();

      await http()
        .post(`/interview/sessions/${sessionId}/answers`)
        .set(as())
        .send({ questionId: current.pendingQuestionId, requestKey: randomUUID(), content: 'Chỉ mục B-tree giúp khỏi quét toàn bảng.' })
        .expect(200);

      if (turn < 2) await http().post(`/interview/sessions/${sessionId}/advance`).set(as()).expect(200);
    }

    const final = (await http().get(`/interview/sessions/${sessionId}`).set(as()).expect(200)).body;
    const questions = final.entries.filter((entry: { type: string }) => entry.type === 'QUESTION');

    expect(questions).toHaveLength(3);
    expect(questions.every((entry: { question: { type: string; content: string } }) => entry.question.type === 'TEXT')).toBe(true);
    expect(new Set(questions.map((entry: { question: { content: string } }) => entry.question.content)).size).toBe(3);
    expect(QUESTIONS.map((item) => item.question)).toEqual(expect.arrayContaining(questions.map((entry: { question: { content: string } }) => entry.question.content)));
  });
});
