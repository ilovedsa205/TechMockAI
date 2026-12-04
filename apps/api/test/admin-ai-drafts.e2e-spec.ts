import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);
const password = 'Draft-test-Passw0rd';
const prefix = `T_${runId}`;

const problemOutput = {
  title: `${prefix} Two Sum`,
  description: 'Tìm hai số có tổng bằng target.',
  constraints: '1 <= n <= 1000',
  testCases: [
    { visibility: 'SAMPLE', input: '2 7 11 15\n9', expectedOutput: '0 1' },
    { visibility: 'HIDDEN', input: '3 2 4\n6', expectedOutput: '1 2' },
    { visibility: 'HIDDEN', input: '3 3\n6', expectedOutput: '0 1' },
  ],
};
const testCasesOutput = {
  testCases: [
    { visibility: 'HIDDEN', input: '1 1\n2', expectedOutput: '0 1' },
    { visibility: 'SAMPLE', input: '5 5\n10', expectedOutput: '0 1' },
  ],
};

describe('AI drafts: idempotency, failure handling and DRAFT-only approval', () => {
  let app: INestApplication;
  let db: PrismaService;
  let server: Server;
  let adminId: string;
  let userId: string;
  let adminToken: string;
  let userToken: string;
  let topicId: string;
  let positionId: string;
  let targetProblemId: string;
  // What the fake AI endpoint answers next, and how many times it was called.
  let calls = 0;
  let reply: () => { status: number; body: unknown } = () => ({ status: 500, body: {} });

  const http = () => request(app.getHttpServer());
  const asAdmin = (req: request.Test) => req.set('Authorization', `Bearer ${adminToken}`);
  const completion = (content: unknown) => ({
    status: 200,
    body: { choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }] },
  });
  const problemsOfAdmin = () => db.codingProblem.count({ where: { lastEditorId: adminId } });
  const requestDraft = (overrides: Record<string, unknown> = {}) =>
    asAdmin(http().post('/admin/ai-drafts')).send({
      requestKey: randomUUID(), kind: 'PROBLEM', topicId, jobPositionId: positionId, difficulty: 'EASY',
      constraints: 'Chỉ dùng mảng', request: 'Bài cho người mới', ...overrides,
    });
  const approvePayload = (testCases: unknown[], extra: Record<string, unknown> = {}) => ({
    reviewed: true,
    problem: { title: `${prefix} Đã sửa`, description: 'Đề đã chỉnh', constraints: '', difficulty: 'MEDIUM' },
    testCases,
    ...extra,
  });
  const kase = (n: number, visibility = 'HIDDEN') => ({ visibility, inputData: `in ${n}`, expectedOutput: `out ${n}`, timeLimitMs: 1000, memoryLimitKb: 65536 });

  beforeAll(async () => {
    server = createServer((req, res) => {
      req.resume();
      if (req.method === 'POST' && req.url === '/chat/completions') {
        calls += 1;
        const { status, body } = reply();
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(body));
      } else {
        res.writeHead(404).end();
      }
    });
    const listening = Promise.withResolvers<void>();
    server.listen(0, '127.0.0.1', () => listening.resolve());
    await listening.promise;
    process.env.AI_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);
    const passwordHash = await hashPassword(password);
    const admin = await db.account.create({ data: {
      email: `drafts-admin-${runId}@example.com`, passwordHash, role: 'ADMIN',
      adminProfile: { create: { fullName: 'Draft test admin' } },
    } });
    const user = await db.account.create({ data: {
      email: `drafts-user-${runId}@example.com`, passwordHash, role: 'USER',
      userProfile: { create: { fullName: 'Draft test user' } },
    } });
    adminId = admin.id;
    userId = user.id;
    adminToken = (await http().post('/auth/login').send({ email: admin.email, password }).expect(200)).body.accessToken;
    userToken = (await http().post('/auth/login').send({ email: user.email, password }).expect(200)).body.accessToken;

    topicId = (await db.topic.create({ data: { name: `${prefix} topic`, description: 'Chủ đề kiểm thử' } })).id;
    positionId = (await db.jobPosition.create({ data: { name: `${prefix} position` } })).id;
    targetProblemId = (await db.codingProblem.create({ data: {
      topicId, jobPositionId: positionId, title: `${prefix} target`, description: 'Bài đích', difficulty: 'EASY',
      lastEditorId: adminId, testCases: { create: [{ sequence: 1, visibility: 'SAMPLE', inputData: 'a', expectedOutput: 'b', timeLimitMs: 1000, memoryLimitKb: 65536 }] },
    } })).id;
    // The newest active CONTENT template wins in AiService, so this one serves every call in this file.
    const config = await db.aiConfiguration.create({ data: { providerName: `test-${runId}`, modelName: 'fake', parameters: {} } });
    await db.promptTemplate.create({ data: {
      code: `${prefix}_content`, name: 'Sinh nội dung kiểm thử', purpose: 'CONTENT',
      versions: { create: {
        versionNumber: 1, adminId, aiConfigurationId: config.id,
        content: 'Sinh {{kind}} về {{topic}} cho {{position}}, độ khó {{difficulty}}. {{constraints}} {{request}} {{problem}}',
      } },
    } });
  });

  afterAll(async () => {
    if (db && adminId && userId) {
      await db.aiDraft.deleteMany({ where: { adminProfileId: adminId } });
      await db.testCase.deleteMany({ where: { problem: { lastEditorId: adminId } } });
      await db.codingProblem.deleteMany({ where: { lastEditorId: adminId } });
      await db.promptVersion.deleteMany({ where: { promptTemplate: { code: { startsWith: prefix } } } });
      await db.promptTemplate.deleteMany({ where: { code: { startsWith: prefix } } });
      await db.aiConfiguration.deleteMany({ where: { providerName: `test-${runId}` } });
      await db.topic.deleteMany({ where: { id: topicId } });
      await db.jobPosition.deleteMany({ where: { id: positionId } });
      await db.authSession.deleteMany({ where: { accountId: { in: [adminId, userId] } } });
      await db.userProfile.deleteMany({ where: { id: userId } });
      await db.adminProfile.deleteMany({ where: { id: adminId } });
      await db.account.deleteMany({ where: { id: { in: [adminId, userId] } } });
    }
    await app?.close();
    const closed = Promise.withResolvers<void>();
    server.close(() => closed.resolve());
    await closed.promise;
  });

  it('requires ADMIN and validates the request before calling the AI', async () => {
    await http().get('/admin/ai-drafts').expect(401);
    await http().post('/admin/ai-drafts').set('Authorization', `Bearer ${userToken}`).send({}).expect(403);
    const before = calls;
    await requestDraft({ topicId: undefined }).expect(400);
    await requestDraft({ difficulty: 'IMPOSSIBLE' }).expect(400);
    await requestDraft({ kind: 'TESTCASES', problemId: undefined }).expect(400);
    await requestDraft({ kind: 'TESTCASES', problemId: randomUUID() }).expect(400);
    await requestDraft({ requestKey: '   ' }).expect(400);
    await requestDraft({ adminId }).expect(400);
    expect(calls).toBe(before);
  });

  it('returns the existing draft for a repeated requestKey without calling the AI twice', async () => {
    reply = () => completion(problemOutput);
    const requestKey = randomUUID();
    const before = calls;
    const first = await requestDraft({ requestKey }).expect(201);
    expect(first.body).toMatchObject({ status: 'READY', kind: 'PROBLEM' });
    expect(first.body.proposal).toMatchObject({ kind: 'PROBLEM', title: problemOutput.title });
    const second = await requestDraft({ requestKey }).expect(201);
    expect(second.body.id).toBe(first.body.id);
    expect(calls).toBe(before + 1);

    // Concurrent submissions with one key still produce one row and one AI call.
    const raceKey = randomUUID();
    const raceBefore = calls;
    const results = await Promise.all([1, 2, 3].map(() => requestDraft({ requestKey: raceKey })));
    expect(new Set(results.map((r) => r.body.id)).size).toBe(1);
    expect(await db.aiDraft.count({ where: { adminProfileId: adminId, requestKey: raceKey } })).toBe(1);
    expect(calls).toBe(raceBefore + 1);

    // The proposal is immutable: no route exists to change it.
    for (const method of ['put', 'patch'] as const) {
      await asAdmin(http()[method](`/admin/ai-drafts/${first.body.id}`)).send({ proposal: {} }).expect(404);
    }
  });

  it('records FAILED with an error code and puts nothing into the problem bank', async () => {
    const problemsBefore = await problemsOfAdmin();
    const cases: [string, () => { status: number; body: unknown }, string][] = [
      ['HTTP error', () => ({ status: 500, body: {} }), 'AI_ERROR'],
      ['not JSON', () => completion('Đây là văn bản, không phải JSON'), 'AI_BAD_OUTPUT'],
      ['no sample test case', () => completion({ ...problemOutput, testCases: [problemOutput.testCases[1]] }), 'AI_BAD_OUTPUT'],
      ['bad visibility', () => completion({ ...problemOutput, testCases: [{ visibility: 'SECRET', input: 'a', expectedOutput: 'b' }] }), 'AI_BAD_OUTPUT'],
      ['missing title', () => completion({ ...problemOutput, title: '' }), 'AI_BAD_OUTPUT'],
    ];

    for (const [label, answer, code] of cases) {
      reply = answer;
      const response = await requestDraft().expect(201);
      expect(response.body, label).toMatchObject({ status: 'FAILED', errorCode: code, proposal: null });
      const row = await db.aiDraft.findUniqueOrThrow({ where: { id: response.body.id } });
      expect(row.proposal).toBeNull();
      expect(row.problemId).toBeNull();
      await asAdmin(http().post(`/admin/ai-drafts/${response.body.id}/approve`)).send(approvePayload([kase(1)])).expect(409);
      await asAdmin(http().post(`/admin/ai-drafts/${response.body.id}/reject`)).send({ confirmed: true }).expect(409);
    }
    expect(await problemsOfAdmin()).toBe(problemsBefore);
  });

  it('approves into a DRAFT problem with the admin edits, in one step, and only once', async () => {
    reply = () => completion(problemOutput);
    const draft = (await requestDraft().expect(201)).body;
    const before = await problemsOfAdmin();

    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/approve`)).send(approvePayload([kase(1, 'SAMPLE')], { reviewed: false })).expect(400);
    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/approve`)).send(approvePayload([{ ...kase(1), timeLimitMs: 0 }])).expect(400);
    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/approve`)).send({ reviewed: true, testCases: [kase(1)] }).expect(400);
    expect(await problemsOfAdmin()).toBe(before);
    expect((await db.aiDraft.findUniqueOrThrow({ where: { id: draft.id } })).status).toBe('READY');

    const payload = approvePayload([kase(1, 'SAMPLE'), kase(2)]);
    const [one, two] = await Promise.all([
      asAdmin(http().post(`/admin/ai-drafts/${draft.id}/approve`)).send(payload),
      asAdmin(http().post(`/admin/ai-drafts/${draft.id}/approve`)).send(payload),
    ]);
    expect([one.status, two.status].sort((x, y) => x - y)).toEqual([200, 409]);
    expect(await problemsOfAdmin()).toBe(before + 1);

    const approved = await db.aiDraft.findUniqueOrThrow({ where: { id: draft.id }, include: { problem: { include: { testCases: { orderBy: { sequence: 'asc' } } } } } });
    expect(approved.status).toBe('APPROVED');
    expect(approved.reviewedAt).not.toBeNull();
    expect(approved.problem).toMatchObject({ status: 'DRAFT', title: `${prefix} Đã sửa`, difficulty: 'MEDIUM', constraints: null, lastEditorId: adminId });
    expect(approved.problem?.testCases.map((t) => [t.sequence, t.visibility])).toEqual([[1, 'SAMPLE'], [2, 'HIDDEN']]);
    // The AI proposal itself is untouched by the admin's edits.
    expect(approved.proposal).toMatchObject({ title: problemOutput.title });
  });

  it('keeps the draft READY and writes nothing when saving fails', async () => {
    reply = () => completion(problemOutput);
    const topic = await db.topic.create({ data: { name: `${prefix} topic2`, description: 'Chủ đề tạm' } });
    const draft = (await requestDraft({ topicId: topic.id }).expect(201)).body;
    await db.topic.update({ where: { id: topic.id }, data: { isActive: false } });
    const before = await problemsOfAdmin();
    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/approve`)).send(approvePayload([kase(1, 'SAMPLE')])).expect(409);
    expect(await problemsOfAdmin()).toBe(before);
    expect((await db.aiDraft.findUniqueOrThrow({ where: { id: draft.id } })).status).toBe('READY');
    await db.aiDraft.deleteMany({ where: { id: draft.id } });
    await db.topic.delete({ where: { id: topic.id } });
  });

  it('appends reviewed test cases to the target problem without changing its status', async () => {
    reply = () => completion(testCasesOutput);
    const draft = (await requestDraft({ kind: 'TESTCASES', problemId: targetProblemId, topicId: undefined, jobPositionId: undefined, difficulty: undefined }).expect(201)).body;
    expect(draft).toMatchObject({ status: 'READY', kind: 'TESTCASES', target: { id: targetProblemId, testCaseCount: 1 } });
    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/approve`)).send({ reviewed: true, testCases: [] }).expect(400);
    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/approve`)).send(approvePayload([kase(1), kase(2, 'SAMPLE')])).expect(200);
    const problem = await db.codingProblem.findUniqueOrThrow({ where: { id: targetProblemId }, include: { testCases: { orderBy: { sequence: 'asc' } } } });
    expect(problem.status).toBe('DRAFT');
    expect(problem.title).toBe(`${prefix} target`);
    expect(problem.testCases.map((t) => t.sequence)).toEqual([1, 2, 3]);
    // The input target stays in targetProblemId; the output problem column is only set for PROBLEM drafts.
    expect(await db.aiDraft.findUniqueOrThrow({ where: { id: draft.id } })).toMatchObject({ kind: 'TEST_CASE', targetProblemId, problemId: null, status: 'APPROVED' });
  });

  it('rejects a draft without saving anything, and a rejected draft cannot be approved', async () => {
    reply = () => completion(problemOutput);
    const draft = (await requestDraft().expect(201)).body;
    const before = await problemsOfAdmin();
    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/reject`)).send({}).expect(400);
    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/reject`)).send({ confirmed: true }).expect(200);
    const row = await db.aiDraft.findUniqueOrThrow({ where: { id: draft.id } });
    expect(row).toMatchObject({ status: 'REJECTED', problemId: null });
    expect(row.reviewedAt).not.toBeNull();
    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/approve`)).send(approvePayload([kase(1, 'SAMPLE')])).expect(409);
    await asAdmin(http().post(`/admin/ai-drafts/${draft.id}/reject`)).send({ confirmed: true }).expect(409);
    expect(await problemsOfAdmin()).toBe(before);
  });

  it('lists drafts filtered by status with pagination', async () => {
    const failed = await asAdmin(http().get('/admin/ai-drafts?status=FAILED&pageSize=2')).expect(200);
    expect(failed.body.items.length).toBeLessThanOrEqual(2);
    expect(failed.body.items.every((item: { status: string }) => item.status === 'FAILED')).toBe(true);
    await asAdmin(http().get('/admin/ai-drafts?status=NOPE')).expect(400);
  });
});
