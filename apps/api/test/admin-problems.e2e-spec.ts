import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

type Problem = { id: string; status: string; updatedAt: string; testCases: { id: string; sequence: number; visibility: string }[] };

describe('Admin problems and test cases (database-backed)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;
  let adminId: string;
  let userId: string;
  let topicId: string;
  let positionId: string;
  const run = randomUUID();
  const accounts: string[] = [];
  const problems: string[] = [];
  const password = 'Problems-Passw0rd!';
  const http = () => request(app.getHttpServer());

  const admin = <T extends request.Test>(req: T) => req.auth(adminToken, { type: 'bearer' });
  const user = <T extends request.Test>(req: T) => req.auth(userToken, { type: 'bearer' });

  async function createProblem(title = `Problem ${run} ${randomUUID().slice(0, 8)}`, extra: Record<string, unknown> = {}): Promise<Problem> {
    const response = await admin(http().post('/admin/problems')).send({
      title, description: 'Find the answer.', constraints: 'n <= 10', difficulty: 'EASY', topicId, jobPositionId: positionId, status: 'DRAFT', ...extra,
    }).expect(201);
    problems.push(response.body.id);
    return response.body;
  }

  const testBody = (problem: Problem, sequence: number, visibility: 'SAMPLE' | 'HIDDEN', extra: Record<string, unknown> = {}) => ({
    sequence, visibility, inputData: `input-${sequence}-${run}`, expectedOutput: `output-${sequence}-${run}`, timeLimitMs: 1000, memoryLimitKb: 65536,
    expectedUpdatedAt: problem.updatedAt, ...extra,
  });

  async function addTest(problem: Problem, sequence: number, visibility: 'SAMPLE' | 'HIDDEN'): Promise<Problem> {
    return (await admin(http().post(`/admin/problems/${problem.id}/tests`)).send(testBody(problem, sequence, visibility)).expect(201)).body;
  }

  const fields = (problem: Problem, extra: Record<string, unknown> = {}) => ({
    title: `Edited ${run} ${randomUUID().slice(0, 8)}`, description: 'Edited statement.', constraints: '', difficulty: 'MEDIUM', topicId, jobPositionId: positionId,
    status: 'PUBLISHED', expectedUpdatedAt: problem.updatedAt, ...extra,
  });

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
    for (const role of ['ADMIN', 'USER'] as const) {
      const email = `problems-${role.toLowerCase()}-${run}@example.com`;
      const account = await prisma.account.create({ data: { email, passwordHash: await hashPassword(password), role, ...(role === 'ADMIN' ? { adminProfile: { create: { fullName: 'Problems test admin' } } } : { userProfile: { create: { fullName: 'Problems test user' } } }) } });
      accounts.push(account.id);
      const login = await http().post('/auth/login').send({ email, password }).expect(200);
      if (role === 'ADMIN') { adminToken = login.body.accessToken; adminId = account.id; } else { userToken = login.body.accessToken; userId = account.id; }
    }
    topicId = (await prisma.topic.create({ data: { name: `Problems topic ${run}`, description: 'Test topic' } })).id;
    positionId = (await prisma.jobPosition.create({ data: { name: `Problems position ${run}` } })).id;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.favoriteProblem.deleteMany({ where: { codingProblemId: { in: problems } } });
      await prisma.codingProblem.updateMany({ where: { id: { in: problems } }, data: { status: 'DRAFT' } });
      await prisma.testCase.deleteMany({ where: { problemId: { in: problems } } });
      await prisma.codingProblem.deleteMany({ where: { id: { in: problems } } });
      await prisma.topic.deleteMany({ where: { id: topicId } });
      await prisma.jobPosition.deleteMany({ where: { id: positionId } });
      await prisma.authSession.deleteMany({ where: { accountId: { in: accounts } } });
      await prisma.userProfile.deleteMany({ where: { id: userId } });
      await prisma.adminProfile.deleteMany({ where: { id: adminId } });
      await prisma.account.deleteMany({ where: { id: { in: accounts } } });
    }
    await app?.close();
  });

  it('rejects guests and non-admins on every operation', async () => {
    const id = randomUUID();
    const calls = [
      () => http().get('/admin/problems'), () => http().get(`/admin/problems/${id}`), () => http().post('/admin/problems'),
      () => http().put(`/admin/problems/${id}`), () => http().patch(`/admin/problems/${id}/status`), () => http().delete(`/admin/problems/${id}`),
      () => http().post(`/admin/problems/${id}/tests`), () => http().put(`/admin/problems/${id}/tests/${randomUUID()}`),
      () => http().delete(`/admin/problems/${id}/tests/${randomUUID()}`), () => http().put(`/admin/problems/${id}/test-order`),
    ];
    for (const call of calls) {
      await call().expect(401);
      await user(call()).expect(403);
    }
  });

  it('refuses to publish without a sample test and never lets the last sample go while published', async () => {
    await admin(http().post('/admin/problems')).send({ title: `Direct publish ${run}`, description: 'x', difficulty: 'EASY', topicId, jobPositionId: positionId, status: 'PUBLISHED' }).expect(400);

    let problem = await createProblem();
    expect(problem.status).toBe('DRAFT');
    problem = await addTest(problem, 1, 'HIDDEN');
    await admin(http().put(`/admin/problems/${problem.id}`)).send(fields(problem)).expect(400);
    expect((await prisma.codingProblem.findUniqueOrThrow({ where: { id: problem.id } })).status).toBe('DRAFT');

    problem = await addTest(problem, 2, 'SAMPLE');
    problem = (await admin(http().put(`/admin/problems/${problem.id}`)).send(fields(problem)).expect(200)).body;
    expect(problem.status).toBe('PUBLISHED');
    const sample = problem.testCases.find((test) => test.visibility === 'SAMPLE')!;

    // The only sample can neither be deleted nor turned hidden.
    await admin(http().delete(`/admin/problems/${problem.id}/tests/${sample.id}`)).send({ expectedUpdatedAt: problem.updatedAt, confirmed: true }).expect(409);
    await admin(http().put(`/admin/problems/${problem.id}/tests/${sample.id}`)).send(testBody(problem, sample.sequence, 'HIDDEN')).expect(409);
    expect((await prisma.testCase.findUniqueOrThrow({ where: { id: sample.id } })).visibility).toBe('SAMPLE');

    // Promoting a hidden case to sample needs explicit confirmation, then the first sample may go.
    const hidden = problem.testCases.find((test) => test.visibility === 'HIDDEN')!;
    await admin(http().put(`/admin/problems/${problem.id}/tests/${hidden.id}`)).send(testBody(problem, hidden.sequence, 'SAMPLE')).expect(400);
    problem = (await admin(http().put(`/admin/problems/${problem.id}/tests/${hidden.id}`)).send(testBody(problem, hidden.sequence, 'SAMPLE', { confirmExposure: true })).expect(200)).body;
    await admin(http().delete(`/admin/problems/${problem.id}/tests/${sample.id}`)).send({ expectedUpdatedAt: problem.updatedAt, confirmed: true }).expect(200);
  });

  it('never exposes hidden test cases through the user API and hides hidden problems', async () => {
    let problem = await createProblem(`Visible ${run}`);
    problem = await addTest(problem, 1, 'SAMPLE');
    problem = await addTest(problem, 2, 'HIDDEN');
    await user(http().get(`/problems/${problem.id}`)).expect(404);
    problem = (await admin(http().put(`/admin/problems/${problem.id}`)).send(fields(problem, { title: `Visible ${run}` })).expect(200)).body;

    const detail = await user(http().get(`/problems/${problem.id}`)).expect(200);
    expect(detail.body.testCases).toHaveLength(1);
    expect(JSON.stringify(detail.body)).not.toContain(`input-2-${run}`);
    expect(JSON.stringify(detail.body)).not.toContain(`output-2-${run}`);
    const listed = await user(http().get(`/problems?q=${encodeURIComponent(`Visible ${run}`)}`)).expect(200);
    expect(listed.body.items.map((item: { id: string }) => item.id)).toContain(problem.id);
    expect(JSON.stringify(listed.body)).not.toContain(`input-`);

    // Hide: gone for users, still listed for admins; restore returns it to PUBLISHED because a sample remains.
    problem = (await admin(http().patch(`/admin/problems/${problem.id}/status`)).send({ action: 'hide', confirmed: true, expectedUpdatedAt: problem.updatedAt }).expect(200)).body;
    expect(problem.status).toBe('HIDDEN');
    await user(http().get(`/problems/${problem.id}`)).expect(404);
    const adminList = await admin(http().get(`/admin/problems?status=HIDDEN&q=${encodeURIComponent(`Visible ${run}`)}`)).expect(200);
    expect(adminList.body.items).toHaveLength(1);
    expect(adminList.body.items[0]).toMatchObject({ testCaseCount: 2, sampleCount: 1 });
    await admin(http().put(`/admin/problems/${problem.id}`)).send(fields(problem)).expect(409);
    problem = (await admin(http().patch(`/admin/problems/${problem.id}/status`)).send({ action: 'restore', confirmed: true, expectedUpdatedAt: problem.updatedAt }).expect(200)).body;
    expect(problem.status).toBe('PUBLISHED');
    await user(http().get(`/problems/${problem.id}`)).expect(200);

    // A hidden problem without any sample is restored to DRAFT, never PUBLISHED.
    const noSample = await addTest(await createProblem(), 1, 'HIDDEN');
    const hiddenDraft = (await admin(http().patch(`/admin/problems/${noSample.id}/status`)).send({ action: 'hide', confirmed: true, expectedUpdatedAt: noSample.updatedAt }).expect(200)).body;
    const restored = await admin(http().patch(`/admin/problems/${noSample.id}/status`)).send({ action: 'restore', confirmed: true, expectedUpdatedAt: hiddenDraft.updatedAt }).expect(200);
    expect(restored.body.status).toBe('DRAFT');
    await admin(http().patch(`/admin/problems/${noSample.id}/status`)).send({ action: 'hide', expectedUpdatedAt: restored.body.updatedAt }).expect(400);
  });

  it('answers 409 for a referenced problem without cascading, and deletes unreferenced ones with their tests', async () => {
    let problem = await createProblem();
    problem = await addTest(problem, 1, 'SAMPLE');
    problem = (await admin(http().put(`/admin/problems/${problem.id}`)).send(fields(problem)).expect(200)).body;
    await user(http().put(`/problems/${problem.id}/favorite`)).expect(200);

    await admin(http().delete(`/admin/problems/${problem.id}`)).send({ expectedUpdatedAt: problem.updatedAt, confirmed: false }).expect(400);
    await admin(http().delete(`/admin/problems/${problem.id}`)).send({ expectedUpdatedAt: problem.updatedAt, confirmed: true }).expect(409);
    expect(await prisma.codingProblem.count({ where: { id: problem.id } })).toBe(1);
    expect(await prisma.testCase.count({ where: { problemId: problem.id } })).toBe(1);
    expect(await prisma.favoriteProblem.count({ where: { codingProblemId: problem.id } })).toBe(1);
    const detail = await admin(http().get(`/admin/problems/${problem.id}`)).expect(200);
    expect(detail.body.references.favorites).toBe(1);

    const lone = await addTest(await createProblem(), 1, 'HIDDEN');
    await admin(http().delete(`/admin/problems/${lone.id}`)).send({ expectedUpdatedAt: new Date(0).toISOString(), confirmed: true }).expect(409);
    await admin(http().delete(`/admin/problems/${lone.id}`)).send({ expectedUpdatedAt: lone.updatedAt, confirmed: true }).expect(204);
    expect(await prisma.codingProblem.count({ where: { id: lone.id } })).toBe(0);
    expect(await prisma.testCase.count({ where: { problemId: lone.id } })).toBe(0);
    await admin(http().get(`/admin/problems/${lone.id}`)).expect(404);
  });

  it('validates fields, warns about duplicate titles and rejects stale or inactive references', async () => {
    const title = `Duplicate ${run}`;
    const first = await createProblem(title);
    await admin(http().post('/admin/problems')).send({ title: title.toUpperCase(), description: 'x', difficulty: 'EASY', topicId, jobPositionId: positionId, status: 'DRAFT' }).expect(409);
    const second = await admin(http().post('/admin/problems')).send({ title: title.toUpperCase(), description: 'x', difficulty: 'EASY', topicId, jobPositionId: positionId, status: 'DRAFT', acknowledgeDuplicate: true }).expect(201);
    problems.push(second.body.id);

    const valid = { title: `Valid ${run}`, description: 'x', difficulty: 'EASY', topicId, jobPositionId: positionId, status: 'DRAFT' };
    for (const invalid of [{ title: '   ' }, { description: ' ' }, { difficulty: 'IMPOSSIBLE' }, { topicId: randomUUID() }, { jobPositionId: randomUUID() }, { status: 'HIDDEN' }, { unknown: 1 }]) {
      await admin(http().post('/admin/problems')).send({ ...valid, ...invalid }).expect(400);
    }

    const stale = first.updatedAt;
    const edited = (await admin(http().put(`/admin/problems/${first.id}`)).send(fields(first, { status: 'DRAFT', constraints: '' })).expect(200)).body;
    expect(edited.constraints).toBeNull();
    expect(edited.lastEditorId).toBe(adminId);
    await admin(http().put(`/admin/problems/${first.id}`)).send(fields(first, { status: 'DRAFT', expectedUpdatedAt: stale })).expect(409);

    await prisma.topic.update({ where: { id: topicId }, data: { isActive: false } });
    try {
      await admin(http().put(`/admin/problems/${first.id}`)).send(fields(edited, { status: 'DRAFT' })).expect(400);
      await admin(http().post('/admin/problems')).send(valid).expect(400);
    } finally {
      await prisma.topic.update({ where: { id: topicId }, data: { isActive: true } });
    }
  });

  it('keeps test-case sequence unique, validates limits, reorders atomically and serialises concurrent edits', async () => {
    let problem = await createProblem();
    problem = await addTest(problem, 1, 'SAMPLE');
    problem = await addTest(problem, 2, 'HIDDEN');
    problem = await addTest(problem, 3, 'HIDDEN');
    await admin(http().post(`/admin/problems/${problem.id}/tests`)).send(testBody(problem, 2, 'HIDDEN')).expect(409);
    for (const invalid of [{ sequence: 0 }, { timeLimitMs: 0 }, { memoryLimitKb: -1 }, { timeLimitMs: 300001 }, { inputData: ' ' }, { expectedOutput: '' }, { visibility: 'PRIVATE' }]) {
      await admin(http().post(`/admin/problems/${problem.id}/tests`)).send(testBody(problem, 9, 'HIDDEN', invalid)).expect(400);
    }

    const ids = problem.testCases.map((test) => test.id);
    const reordered = (await admin(http().put(`/admin/problems/${problem.id}/test-order`)).send({ expectedUpdatedAt: problem.updatedAt, testIds: [ids[2], ids[0], ids[1]] }).expect(200)).body as Problem;
    expect(reordered.testCases.map((test) => test.id)).toEqual([ids[2], ids[0], ids[1]]);
    expect(reordered.testCases.map((test) => test.sequence)).toEqual([1, 2, 3]);
    await admin(http().put(`/admin/problems/${problem.id}/test-order`)).send({ expectedUpdatedAt: reordered.updatedAt, testIds: [ids[0], ids[1]] }).expect(409);
    await admin(http().put(`/admin/problems/${problem.id}/test-order`)).send({ expectedUpdatedAt: reordered.updatedAt, testIds: [ids[0], ids[0], ids[1]] }).expect(400);
    await admin(http().put(`/admin/problems/${problem.id}/test-order`)).send({ expectedUpdatedAt: problem.updatedAt, testIds: ids }).expect(409);

    // Two admins holding the same version: exactly one write lands.
    const racing = await Promise.all([4, 5].map((sequence) => admin(http().post(`/admin/problems/${problem.id}/tests`)).send(testBody(reordered, sequence, 'HIDDEN'))));
    expect(racing.map((response) => response.status).sort((x, y) => x - y)).toEqual([201, 409]);
    expect(await prisma.testCase.count({ where: { problemId: problem.id } })).toBe(4);
  });

  it('retires Test Cases (hoat_dong) while keeping one active sample on a published problem', async () => {
    let problem = await createProblem();
    problem = await addTest(problem, 1, 'SAMPLE');
    problem = await addTest(problem, 2, 'SAMPLE');
    problem = (await admin(http().put(`/admin/problems/${problem.id}`)).send(fields(problem)).expect(200)).body;
    const [first, second] = problem.testCases;
    const setActive = (target: Problem, testId: string, active: boolean) =>
      admin(http().patch(`/admin/problems/${target.id}/tests/${testId}/active`)).send({ active, confirmed: true, expectedUpdatedAt: target.updatedAt });

    problem = (await setActive(problem, first!.id, false).expect(200)).body;
    expect(await prisma.testCase.findUniqueOrThrow({ where: { id: first!.id } })).toMatchObject({ isActive: false });

    // The last active sample of a published problem can neither be retired nor deleted.
    await setActive(problem, second!.id, false).expect(409);
    await admin(http().delete(`/admin/problems/${problem.id}/tests/${second!.id}`)).send({ confirmed: true, expectedUpdatedAt: problem.updatedAt }).expect(409);

    // A retired test no longer blocks its sequence number and cannot be edited until it is brought back.
    problem = await addTest(problem, 1, 'HIDDEN');
    await admin(http().put(`/admin/problems/${problem.id}/tests/${first!.id}`)).send(testBody(problem, 7, 'SAMPLE')).expect(409);

    // Bringing it back renumbers it when its old position is taken, and the public view only shows active tests.
    problem = (await setActive(problem, first!.id, true).expect(200)).body;
    const restored = await prisma.testCase.findUniqueOrThrow({ where: { id: first!.id } });
    expect(restored.isActive).toBe(true);
    expect(restored.sequence).toBeGreaterThan(2);

    const detail = (await admin(http().get(`/admin/problems/${problem.id}`)).expect(200)).body as { inActiveSessions: number };
    expect(detail.inActiveSessions).toBe(0);
  });
});
