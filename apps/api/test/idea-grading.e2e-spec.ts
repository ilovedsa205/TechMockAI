import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);
const password = 'Idea-Grading-Passw0rd';

const QUESTION = {
  question: `IG ${runId}: nêu đặc điểm của stack và queue?`,
  keyPoints: ['Stack là LIFO', 'Queue là FIFO'],
  keyPointTerms: [['lifo', 'vào sau ra trước'], ['fifo', 'vào trước ra trước']],
  extraPoints: [{ text: 'Stack dùng cho hoàn tác và duyệt sâu', terms: ['undo', 'hoàn tác'] }],
  referenceAnswer: 'Stack vào sau ra trước, queue vào trước ra trước.',
};

/** Answers of the model that judges ideas: what the AI server says to a GRADING prompt; any other prompt fails. */
let grading: unknown = { offTopic: false, core: [], extra: [] };

describe('Answers are graded by their ideas, not only by keywords', () => {
  let app: INestApplication;
  let db: PrismaService;
  let ai: Server;
  let userToken = '';
  const ids: Record<string, string> = {};

  const http = () => request(app.getHttpServer());
  const as = () => ({ Authorization: `Bearer ${userToken}` });

  /** A fresh session, its first question answered with the text, and the feedback the answer got. */
  async function feedbackFor(content: string, judgement: unknown) {
    grading = judgement;

    const created = await http()
      .post('/interview/sessions')
      .set(as())
      .send({ topicId: ids['topic'], positionId: ids['position'], difficulty: 'EASY', durationMinutes: 30 })
      .expect(201);
    const sessionId = created.body.id as string;
    const started = await http().post(`/interview/sessions/${sessionId}/start`).set(as()).expect(200);

    await http()
      .post(`/interview/sessions/${sessionId}/answers`)
      .set(as())
      .send({ questionId: started.body.pendingQuestionId, requestKey: randomUUID(), content })
      .expect(200);

    const advanced = await http().post(`/interview/sessions/${sessionId}/advance`).set(as()).expect(200);
    const entry = advanced.body.entries.find((row: { type: string }) => row.type === 'FEEDBACK');
    const stored = await db.interviewFeedback.findUniqueOrThrow({ where: { id: entry.id as string } });

    return { text: entry.feedback.content as string, judged: stored.judgedIdeas };
  }

  beforeAll(async () => {
    const { promise, resolve } = Promise.withResolvers<string>();

    ai = createServer((req, res) => {
      let body = '';

      req.on('data', (chunk: Buffer) => (body += chunk.toString()));
      req.on('end', () => {
        if (!body.includes('THEO Ý')) {
          res.writeHead(500).end('{}');

          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(grading) } }] }));
      });
    });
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
      data: { email: `ig-admin-${runId}@example.com`, passwordHash, role: 'ADMIN', adminProfile: { create: { fullName: 'IG admin' } } },
    });
    const user = await db.account.create({
      data: { email: `ig-user-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'IG user' } } },
    });
    const topic = await db.topic.create({ data: { name: `IG topic ${runId}`, description: 'x' } });
    const position = await db.jobPosition.create({ data: { name: `IG position ${runId}` } });
    const problem = await db.codingProblem.create({
      data: {
        topicId: topic.id,
        jobPositionId: position.id,
        title: `IG two sum ${runId}`,
        description: 'Tìm hai chỉ số có tổng bằng target.',
        difficulty: 'EASY',
        status: 'PUBLISHED',
        lastEditorId: admin.id,
        testCases: { create: [{ sequence: 1, visibility: 'SAMPLE', inputData: '2\n1 2\n3', expectedOutput: '0 1', timeLimitMs: 2000, memoryLimitKb: 262144 }] },
      },
    });
    const plan = await db.servicePlan.create({
      data: { code: `IG_${runId}`, name: 'IG plan', publishedPrice: 0, currencyCode: 'VND', benefits: 'x', adminId: admin.id },
    });

    await db.userEntitlement.create({ data: { userProfileId: user.id, servicePlanId: plan.id, startsAt: new Date(Date.now() - 1000), sessionLimit: 10, hintLimit: 1 } });
    await db.knowledgeQuestion.create({ data: { topicId: topic.id, difficulty: 'EASY', ...QUESTION } });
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

  it('freezes the further valid ideas next to the key points on the question', async () => {
    const { judged } = await feedbackFor('Chưa rõ.', { offTopic: false, ideas: [] });
    const row = await db.interviewQuestion.findFirstOrThrow({ where: { knowledgeQuestion: { topicId: ids['topic'] } } });

    expect(judged).toEqual({ core: [], extra: [], offTopic: false });
    expect(row.referenceSnapshot).toMatchObject({ extra: [{ text: 'Stack dùng cho hoàn tác và duyệt sâu', terms: ['undo', 'hoàn tác'] }] });
  });

  it('credits an idea said in other words that no keyword catches, and keeps the model verdict', async () => {
    const { text, judged } = await feedbackFor('Phần tử nào được đẩy vào sau cùng thì sẽ được lấy ra đầu tiên.', { offTopic: false, ideas: [{ id: 'C1', quote: 'đẩy vào sau cùng thì sẽ được lấy ra đầu tiên' }] });

    expect(text).toContain('Ý chính đã nêu (1/2)');
    expect(text).toContain('- Stack là LIFO');
    expect(text).toContain('Ý chính còn thiếu:\n- Queue là FIFO');
    expect(judged).toEqual({ core: [0], extra: [], offTopic: false });
  });

  it('lets another valid idea stand in for a key point that was not named', async () => {
    const { text } = await feedbackFor('Em hay dùng stack để làm chức năng undo trong trình soạn thảo.', { offTopic: false, ideas: [{ id: 'E1', quote: 'dùng stack để làm chức năng undo' }] });

    expect(text).toContain('Ý chính đã nêu (1/2)');
    expect(text).toContain('Ý hợp lệ khác bạn đã nêu');
    expect(text).toContain('- Stack dùng cho hoàn tác và duyệt sâu');
  });

  it('gives no credit to keywords when the whole answer is about something else', async () => {
    const { text } = await feedbackFor('Stack là LIFO, queue là FIFO.', { offTopic: true, ideas: [] });

    expect(text).toContain('chưa đi đúng trọng tâm');
    expect(text).toContain('Ý chính đã nêu (0/2)');
  });

  it('ignores an off-topic verdict that contradicts the ideas the model itself credited', async () => {
    const { text, judged } = await feedbackFor('Vào sau thì ra trước tiên.', { offTopic: true, ideas: [{ id: 'C1', quote: 'Vào sau thì ra trước tiên' }] });

    expect(text).not.toContain('chưa đi đúng trọng tâm');
    expect(text).toContain('Ý chính đã nêu (1/2)');
    expect(judged).toMatchObject({ offTopic: false });
  });

  it('drops ideas the model made up: unknown ids, quotes that are not in the answer', async () => {
    const { text, judged } = await feedbackFor('Chưa rõ.', {
      offTopic: false,
      ideas: [
        { id: 'C9', quote: 'Chưa rõ.' },
        { id: 'X', quote: 'Chưa rõ.' },
        { id: 'C1', quote: 'Stack vào sau ra trước, đó là LIFO' },
        { id: 'C2' },
      ],
    });

    expect(text).toContain('Ý chính đã nêu (0/2)');
    expect(judged).toEqual({ core: [], extra: [], offTopic: false });
  });

  it('does not credit an idea with a quote that is in the answer but says nothing about the idea', async () => {
    const { text, judged } = await feedbackFor('Em chưa học phần này nên chưa chắc câu trả lời.', {
      offTopic: false,
      ideas: [{ id: 'C1', quote: 'Em chưa học phần này nên chưa chắc câu trả lời' }],
    });

    expect(text).toContain('Ý chính đã nêu (0/2)');
    expect(judged).toEqual({ core: [], extra: [], offTopic: false });
  });
});
