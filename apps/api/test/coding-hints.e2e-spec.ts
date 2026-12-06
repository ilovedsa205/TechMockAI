import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);
const password = 'Coding-Hints-Passw0rd';

const LADDER = [
  `RUNG1-${runId} làm rõ đề bằng một ví dụ nhỏ`,
  `RUNG2-${runId} quan sát mảng đã sắp xếp`,
  `RUNG3-${runId} cân nhắc hai con trỏ`,
  `RUNG4-${runId} phác thảo các bước`,
  `RUNG5-${runId} độ phức tạp mục tiêu`,
  `RUNG6-${runId} chi tiết cập nhật con trỏ`,
];
const PITFALLS = [`PITFALL-A-${runId} mảng rỗng`, `PITFALL-B-${runId} phần tử trùng nhau`];

/** Distinct replies, so a hint is never a repeat of the one before it. */
const REPLIES = [
  'Bạn thử viết ra một ví dụ nhỏ và xem hai con trỏ di chuyển thế nào ở mỗi bước nhé?',
  'Điều gì xảy ra với phần tử cuối cùng khi vòng lặp kết thúc sớm?',
  'Hãy tự hỏi mảng rỗng hoặc chỉ một phần tử sẽ chạy ra sao.',
  'Thử đổi cấu trúc lưu trữ để việc tra cứu không cần duyệt lại từ đầu xem sao?',
  'Kiểm tra lại điều kiện dừng của vòng lặp ngoài so với dữ liệu mẫu.',
  'Giá trị lớn nhất có thể làm tràn kiểu số nguyên không, bạn đã cân nhắc chưa?',
];

/** The prompts the AI server received, in order. */
const prompts: string[] = [];

describe('Hints of a coding question follow the problem: its ladder, pitfalls and the latest run', () => {
  let app: INestApplication;
  let db: PrismaService;
  let ai: Server;
  let userToken = '';
  let sessionId = '';
  let codeQuestionId = '';
  const ids: Record<string, string> = {};

  const http = () => request(app.getHttpServer());
  const as = () => ({ Authorization: `Bearer ${userToken}` });
  const lastPrompt = () => prompts.at(-1) ?? '';
  const askHint = async (draft: string) => {
    const before = prompts.length;

    await http().post(`/interview/sessions/${sessionId}/hints`).set(as()).send({ questionId: codeQuestionId, requestKey: randomUUID(), draft }).expect(200);

    return prompts.slice(before).filter((text) => text.includes('MỘT gợi ý số')).at(-1) ?? '';
  };

  beforeAll(async () => {
    const { promise, resolve } = Promise.withResolvers<string>();

    ai = createServer((req, res) => {
      let body = '';

      req.on('data', (chunk: Buffer) => (body += chunk.toString()));
      req.on('end', () => {
        const system = (JSON.parse(body || '{}') as { messages?: { content: string }[] }).messages?.[0]?.content ?? '';

        prompts.push(system);

        if (system.includes('MỘT gợi ý số')) {
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content: REPLIES[prompts.length % REPLIES.length] } }] }));

          return;
        }

        res.writeHead(500).end('{}');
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
      data: { email: `ch-admin-${runId}@example.com`, passwordHash, role: 'ADMIN', adminProfile: { create: { fullName: 'CH admin' } } },
    });
    const user = await db.account.create({
      data: { email: `ch-user-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'CH user' } } },
    });
    const topic = await db.topic.create({ data: { name: `CH topic ${runId}`, description: 'x' } });
    const position = await db.jobPosition.create({ data: { name: `CH position ${runId}` } });
    const problem = await db.codingProblem.create({
      data: {
        topicId: topic.id,
        jobPositionId: position.id,
        title: `CH merge ${runId}`,
        description: 'Gộp hai mảng đã sắp xếp.',
        difficulty: 'EASY',
        status: 'PUBLISHED',
        lastEditorId: admin.id,
        hints: LADDER,
        pitfalls: PITFALLS,
        testCases: { create: [{ sequence: 1, visibility: 'SAMPLE', inputData: '2 1\n1 3\n2', expectedOutput: '1 2 3', timeLimitMs: 2000, memoryLimitKb: 262144 }] },
      },
    });
    const plan = await db.servicePlan.create({
      data: { code: `CH_${runId}`, name: 'CH plan', publishedPrice: 0, currencyCode: 'VND', benefits: 'x', adminId: admin.id },
    });

    await db.userEntitlement.create({ data: { userProfileId: user.id, servicePlanId: plan.id, startsAt: new Date(Date.now() - 1000), sessionLimit: 2, hintLimit: 8 } });
    await db.knowledgeQuestion.create({
      data: {
        topicId: topic.id,
        difficulty: 'EASY',
        question: `CH ${runId}: nêu đặc điểm của stack?`,
        keyPoints: ['Stack là LIFO'],
        keyPointTerms: [['lifo']],
        referenceAnswer: 'Stack vào sau ra trước.',
      },
    });
    Object.assign(ids, { admin: admin.id, user: user.id, topic: topic.id, position: position.id, problem: problem.id, plan: plan.id });

    const login = await http().post('/auth/login').send({ email: user.email, password }).expect(200);

    userToken = login.body.accessToken as string;

    // Session: the first (discussion) question is answered, the next one is the coding question.
    const created = await http().post('/interview/sessions').set(as()).send({ topicId: topic.id, positionId: position.id, difficulty: 'EASY', durationMinutes: 30 }).expect(201);

    sessionId = created.body.id as string;

    const started = await http().post(`/interview/sessions/${sessionId}/start`).set(as()).expect(200);

    await http()
      .post(`/interview/sessions/${sessionId}/answers`)
      .set(as())
      .send({ questionId: started.body.pendingQuestionId, requestKey: randomUUID(), content: 'Stack là LIFO.' })
      .expect(200);

    const advanced = await http().post(`/interview/sessions/${sessionId}/advance`).set(as()).expect(200);

    codeQuestionId = advanced.body.pendingQuestionId as string;
  }, 60_000);

  afterAll(async () => {
    const accounts = [ids['admin'], ids['user']].filter(Boolean) as string[];
    const sessions = await db.interviewSession.findMany({ where: { userProfileId: { in: accounts } }, select: { id: true } });
    const sessionIds = sessions.map((row) => row.id);
    const entries = await db.conversationEntry.findMany({ where: { sessionId: { in: sessionIds } }, select: { id: true } });
    const entryIds = entries.map((row) => row.id);

    await db.codeExecutionTestResult.deleteMany({ where: { executionRun: { questionId: { in: entryIds } } } });
    await db.codeExecutionRun.deleteMany({ where: { questionId: { in: entryIds } } });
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

  it('gives the model the first rung, the pitfalls and the code draft, and withholds the later rungs', async () => {
    const prompt = await askHint('function merge(a, b) { return a; }');

    expect(prompt).toContain(LADDER[0]);
    expect(prompt).toContain(PITFALLS[0]);
    expect(prompt).toContain(PITFALLS[1]);
    expect(prompt).toContain('function merge(a, b)');
    expect(prompt).toContain('Ứng viên chưa chạy thử mã.');

    for (const later of LADDER.slice(1)) {
      expect(prompt).not.toContain(later);
    }
  });

  it('moves up the ladder with each hint and names the rungs already given', async () => {
    const second = await askHint('function merge(a, b) { return a.concat(b); }');

    expect(second).toContain(LADDER[1]);
    expect(second).toContain(`- ${LADDER[0]}`);
    expect(second).not.toContain(LADDER[2]);

    const third = await askHint('function merge(a, b) { return a.concat(b).sort(); }');

    expect(third).toContain(LADDER[2]);
    expect(third).not.toContain(LADDER[3]);
    expect(lastPrompt().length).toBeGreaterThan(0);
  });
});
